import asyncio
import hashlib
import io
import json
import os
import sys
import tempfile
import unittest
from contextlib import asynccontextmanager, redirect_stderr
from unittest.mock import AsyncMock, patch

from mcp.shared.exceptions import McpError
from pydantic import AnyUrl

from demo_host import URI, connect, discover, invoke
from policy import credentials
from server import fixtures


def checksum():
    return hashlib.sha256(fixtures.read_bytes()).digest()


class Stdio(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls):
        original = checksum()
        cls.addClassCleanup(lambda: unittest.TestCase().assertEqual(original, checksum()))

    @asynccontextmanager
    async def session(self, role="reader", override=None):
        with credentials(role) as env, tempfile.TemporaryFile(mode="w+") as logs:
            if override is not None:
                env["ISSUE_TOKEN"] = override
            async with connect(env, logs) as client:
                yield client
            logs.seek(0)
            text = logs.read()
            for secret in [env["ISSUE_TOKEN"], "Login timeout", "private-query", "ISSUE_STORE"]:
                if secret:
                    self.assertNotIn(secret, text)
            self.events = [json.loads(line) for line in text.splitlines()]

    async def test_search(self):
        async with self.session() as client:
            self.assertEqual(await discover(client), dict(tools=["search_issues"], resources=[URI],
                                                          prompts=["triage_issue"]))
            self.assertEqual((await invoke(client, "search_issues", " LOGIN "))["issues"],
                             [dict(id="ISS-1", title="Login timeout", state="open")])
            self.assertEqual(await invoke(client, "search_issues", "private-query"), {"issues": []})
            self.assertEqual((await invoke(client, "search_issues", "e", 1))["issues"][0]["id"], "ISS-1")

    async def test_invalid(self):
        async with self.session() as client:
            for args in [{"query": " "}, {"query": "a"*101}, {"query": "a", "limit": 11},
                         {"query": "a", "scope": "all"}, {"query": "a", "limit": True}]:
                with self.assertRaises(McpError) as error:
                    await client.call_tool("search_issues", args)
                self.assertEqual(error.exception.error.code, -32602)
            with self.assertRaises(McpError):
                await client.read_resource(AnyUrl("issue://demo/ISS-2"))

    async def test_prompt_and_approval(self):
        async with self.session() as client:
            self.assertIn(URI, await invoke(client, "triage_issue"))
            with redirect_stderr(io.StringIO()), patch.object(client, "read_resource", wraps=client.read_resource) as read:
                for answer in ["no", ""]:
                    await invoke(client, "read_issue", ask=lambda _: answer)
                read.assert_not_awaited()
                self.assertEqual((await invoke(client, "read_issue", ask=lambda _: "y"))["id"], "ISS-1")
                read.assert_awaited_once()
        self.assertEqual([e["operation"] for e in self.events], ["triage_issue", "read_issue"])

    async def test_host_denies(self):
        client = AsyncMock()
        with redirect_stderr(io.StringIO()) as logs:
            await invoke(client, "delete_issue")
        self.assertEqual(client.mock_calls, [])
        self.assertEqual(json.loads(logs.getvalue())["decision"], "deny")

    async def test_server_denies(self):
        async with self.session() as client:
            with self.assertRaises(McpError) as error:
                await client.call_tool("delete_issue", {"id": "ISS-1"})
            self.assertEqual(error.exception.error.code, -32003)
        self.assertEqual([(e["layer"], e["operation"], e["decision"]) for e in self.events],
                         [("server", "delete_issue", "deny")])

    async def test_prompt_only(self):
        async with self.session("prompt") as client:
            self.assertEqual(await discover(client), dict(tools=[], resources=[], prompts=["triage_issue"]))
            self.assertIn(URI, await invoke(client, "triage_issue"))
            with self.assertRaises(McpError):
                await invoke(client, "search_issues")
            with self.assertRaises(McpError):
                await client.read_resource(AnyUrl(URI))

    async def test_invalid_identity(self):
        for token in ["", "bad-credential"]:
            async with self.session(override=token) as client:
                self.assertEqual(await discover(client), dict(tools=[], resources=[], prompts=[]))
                with self.assertRaises(McpError):
                    await invoke(client, "search_issues")

    async def test_wire(self):
        with credentials("reader") as env:
            child = await asyncio.create_subprocess_exec(
                sys.executable, "server.py", env={**os.environ, **env},
                stdin=-1, stdout=-1, stderr=-1)
            try:
                messages = [("initialize", dict(protocolVersion="2025-11-25", capabilities={},
                                               clientInfo=dict(name="test", version="1"))),
                            ("notifications/initialized", {}), ("tools/list", {}),
                            ("resources/list", {}), ("prompts/list", {}),
                            ("tools/call", dict(name="search_issues", arguments={"query": "LOGIN"})),
                            ("prompts/get", dict(name="triage_issue")), ("resources/read", dict(uri=URI))]
                for index, (method, params) in enumerate(messages):
                    msg = dict(jsonrpc="2.0", method=method, params=params)
                    if index != 1:
                        msg["id"] = index
                    child.stdin.write((json.dumps(msg)+"\n").encode())
                    await child.stdin.drain()
                    if index != 1:
                        reply = json.loads(await asyncio.wait_for(child.stdout.readline(), 8))
                        self.assertEqual(reply["id"], index)
                        self.assertIn("result", reply)
                        self.assertNotIn("method", reply)
                child.stdin.close()
                self.assertEqual(await asyncio.wait_for(child.wait(), 8), 0)
                self.assertEqual(await child.stdout.read(), b"")
            finally:
                if child.returncode is None:
                    child.kill()
                    await child.wait()
