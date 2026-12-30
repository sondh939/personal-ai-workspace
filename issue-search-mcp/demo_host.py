import argparse
import asyncio
import json
import sys
from contextlib import asynccontextmanager
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client
from mcp.shared.exceptions import McpError
from pydantic import AnyUrl

from audit import record
from policy import credentials

URI = "issue://demo/ISS-1"


@asynccontextmanager
async def connect(env, errlog=sys.stderr):
    params = StdioServerParameters(command=sys.executable,
                                   args=[str(Path(__file__).with_name("server.py"))], env=env)
    async with stdio_client(params, errlog=errlog) as streams, ClientSession(*streams) as client:
        info = await client.initialize()
        if info.protocolVersion != "2025-11-25" or any(
            getattr(info.capabilities, name) is None for name in ("tools", "resources", "prompts")
        ):
            raise RuntimeError("Incompatible MCP server")
        yield client


async def discover(client):
    return {"tools": [x.name for x in (await client.list_tools()).tools],
            "resources": [str(x.uri) for x in (await client.list_resources()).resources],
            "prompts": [x.name for x in (await client.list_prompts()).prompts]}


async def invoke(client, operation, query="login", limit=5, ask=input):
    if operation == "search_issues":
        result = await client.call_tool(operation, {"query": query, "limit": limit})
        return result.structuredContent
    if operation == "triage_issue":
        return (await client.get_prompt(operation)).messages[0].content.text
    if operation == "read_issue":
        try:
            approved = ask(f"Read {URI}? [y/N] ").strip().lower() in ("y", "yes")
        except (EOFError, KeyboardInterrupt):
            approved = False
        record("host", "local", operation, approved, "approved" if approved else "declined")
        if approved:
            result = await client.read_resource(AnyUrl(URI))
            return json.loads(result.contents[0].text)
    else:
        record("host", "local", "delete_issue" if operation == "delete_issue" else "unknown",
               False, "forbidden")
    return "Denied by host"


async def run(args):
    with credentials(args.role) as env:
        async with connect(env) as client:
            print(json.dumps(await discover(client)))
            actions = ["search_issues", "triage_issue", "read_issue", "delete_issue"]
            for action in actions if args.action == "demo" else [args.action]:
                try:
                    print(action, json.dumps(await invoke(client, action, args.query, args.limit)))
                except McpError as error:
                    print(action, error.error.code, error.error.message)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", nargs="?", default="demo",
                        choices=["demo", "search_issues", "triage_issue", "read_issue", "delete_issue"])
    parser.add_argument("--query", default="login")
    parser.add_argument("--limit", type=int, default=5)
    parser.add_argument("--role", choices=["reader", "prompt"], default="reader")
    asyncio.run(run(parser.parse_args()))
