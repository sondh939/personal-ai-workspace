import asyncio
import secrets
import socket
import unittest
from urllib.parse import parse_qs, urlsplit

import httpx
import uvicorn
from mcp import ClientSession
from mcp.client.streamable_http import streamable_http_client

from http_lab import CALLBACK, METADATA, Lab, challenge


class HTTP(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        sock = socket.socket()
        self.addCleanup(sock.close)
        sock.bind(("127.0.0.1", 0))
        self.lab = Lab(sock.getsockname()[1])
        config = uvicorn.Config(self.lab, lifespan="off", access_log=False, log_config=None,
                                ws="none", log_level="error")
        self.server = uvicorn.Server(config)
        task = asyncio.create_task(self.server.serve(sockets=[sock]))
        async def stop():
            self.server.should_exit = True
            await asyncio.wait_for(task, 5)
        self.addAsyncCleanup(stop)
        async with asyncio.timeout(5):
            while not self.server.started:
                await asyncio.sleep(.01)
        self.client = httpx.AsyncClient(base_url=self.lab.issuer, trust_env=False)
        self.addAsyncCleanup(self.client.aclose)
        self.lab.grants.add(("demo", "a", frozenset({"issues:read"})))

    async def code(self, client="a", scope="issues:read"):
        state, verifier = secrets.token_urlsafe(24), secrets.token_urlsafe(48)
        params = dict(client_id=client, scope=scope, response_type="code", redirect_uri=CALLBACK,
                      code_challenge=challenge(verifier), code_challenge_method="S256",
                      resource=self.lab.resource, state=state)
        response = await self.client.get("/authorize", params=params)
        if response.status_code == 403:
            return None
        self.assertEqual(response.status_code, 302)
        location = response.headers["location"]
        self.assertEqual(location.split("?")[0], CALLBACK)
        values = parse_qs(urlsplit(location).query)
        self.assertEqual(values["state"], [state])
        return dict(code=values["code"][0], code_verifier=verifier, client_id=client,
                    redirect_uri=CALLBACK, resource=self.lab.resource, grant_type="authorization_code")

    async def search(self, token=None, origin=None):
        headers = {"Accept": "application/json, text/event-stream",
                   "MCP-Protocol-Version": "2025-11-25", "Origin": origin or self.lab.issuer}
        if token:
            headers["Authorization"] = "Bearer " + token
        return await self.client.post("/mcp", headers=headers, json=dict(
            jsonrpc="2.0", id=9, method="tools/call",
            params=dict(name="search_issues", arguments={"query": "login"})))

    async def test_token_checks(self):
        missing = await self.search()
        self.assertEqual(missing.status_code, 401)
        self.assertIn(self.lab.issuer + METADATA, missing.headers["www-authenticate"])
        self.assertEqual((await self.client.get(METADATA)).json()["resource"], self.lab.resource)
        for change in [dict(aud="other"), dict(exp=1), dict(iss="other")]:
            token = self.lab.mint("a", "issues:read", **change)
            self.assertEqual((await self.search(token)).status_code, 401)
        valid = self.lab.mint("a", "issues:read")
        self.assertEqual((await self.search(valid.rsplit(".", 1)[0]+".AAAA")).status_code, 401)
        self.assertEqual((await self.search(valid, "https://invalid.example")).status_code, 403)
        self.lab.grants.add(("demo", "a", frozenset({"prompts:read"})))
        limited = self.lab.mint("a", "prompts:read")
        self.assertEqual((await self.search(limited)).json()["error"], "insufficient_scope")
        self.assertEqual((await self.search(limited)).status_code, 403)
        self.assertEqual(self.lab.downstream_calls, [])

    async def test_sdk_session(self):
        data = await self.code()
        token = (await self.client.post("/token", data=data)).json()["access_token"]
        headers = {"Authorization": "Bearer " + token, "Origin": self.lab.issuer}
        async with httpx.AsyncClient(headers=headers, trust_env=False) as http:
            async with streamable_http_client(self.lab.resource, http_client=http) as streams:
                async with ClientSession(*streams[:2]) as session:
                    info = await session.initialize()
                    self.assertEqual(info.protocolVersion, "2025-11-25")
                    self.assertEqual([t.name for t in (await session.list_tools()).tools], ["search_issues"])
                    self.assertEqual((await session.list_prompts()).prompts, [])
                    result = await session.call_tool("search_issues", {"query": "LOGIN"})
                    self.assertEqual(result.structuredContent["issues"][0]["id"], "ISS-1")

    async def test_pkce(self):
        data = await self.code()
        invalid = dict(data, code_verifier=secrets.token_urlsafe(48))
        self.assertEqual((await self.client.post("/token", data=invalid)).status_code, 400)
        self.assertEqual((await self.client.post("/token", data=data)).status_code, 400)

    async def test_consent_and_proxy(self):
        data = await self.code()
        token = (await self.client.post("/token", data=data)).json()["access_token"]
        self.assertEqual((await self.client.post("/token", data=data)).status_code, 400)
        result = await self.search(token)
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(result.json()["result"]["structuredContent"]["issues"][0]["id"], "ISS-1")
        self.assertIsNone(await self.code("b"))
        for other in [self.lab.mint("b", "issues:read"), self.lab.mint("a", "issues:read", sub="other")]:
            self.assertEqual((await self.search(other)).status_code, 403)
        self.assertEqual(self.lab.downstream_calls, [self.lab.downstream_key])
        self.assertNotIn(token, self.lab.downstream_calls)
