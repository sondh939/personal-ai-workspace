import asyncio
import json
import logging
from pathlib import Path
from typing import Literal

import mcp.types as t
from mcp.server.lowlevel import Server
from mcp.server.stdio import stdio_server
from mcp.shared.exceptions import McpError
from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, ValidationError

from audit import record
from policy import Principal, local_identity


class Issue(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)
    id: str = Field(pattern=r"^ISS-[1-9][0-9]*$")
    title: str = Field(min_length=1)
    state: Literal["open", "closed"]


class Search(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True, str_strip_whitespace=True)
    query: str = Field(min_length=1, max_length=100)
    limit: int = Field(default=5, ge=1, le=10)


class Results(BaseModel):
    issues: list[Issue]


fixtures = Path(__file__).parent / "fixtures/issues.json"
ISSUES = tuple(sorted(TypeAdapter(list[Issue]).validate_json(fixtures.read_bytes()), key=lambda x: x.id))
if [issue.id for issue in ISSUES] != ["ISS-1", "ISS-2"]:
    raise ValueError("Unexpected demo fixture")

URI = "issue://demo/ISS-1"
RESOURCE = t.Resource(uri=URI, name="Login issue", mimeType="application/json")
TOOL = t.Tool(name="search_issues", description="Search synthetic issue titles by substring.",
              inputSchema=Search.model_json_schema(), outputSchema=Results.model_json_schema())
PROMPT = t.Prompt(name="triage_issue", description="Request a summary of ISS-1.")


def build_server(identity: Principal, downstream=None):
    app = Server("issue-search")

    @app.list_tools()
    async def tools():
        return [TOOL] if identity.permits(TOOL.name) else []

    @app.list_resources()
    async def resources():
        return [RESOURCE] if identity.permits("read_issue") else []

    @app.list_prompts()
    async def prompts():
        return [PROMPT] if identity.permits(PROMPT.name) else []

    async def dispatch(request):
        params = request.params
        operation = "unknown"
        if isinstance(request, t.CallToolRequest) and params.name in (TOOL.name, "delete_issue"):
            operation = params.name
        elif isinstance(request, t.ReadResourceRequest) and str(params.uri) == URI:
            operation = "read_issue"
        elif isinstance(request, t.GetPromptRequest) and params.name == PROMPT.name:
            operation = PROMPT.name

        def audit(ok, reason):
            record("server", identity.actor, operation, ok, reason, app.request_context.request_id)

        if not identity.permits(operation):
            audit(False, "forbidden")
            raise McpError(t.ErrorData(code=-32003, message="Forbidden"))
        try:
            if operation == TOOL.name:
                search = Search.model_validate(params.arguments or {})
            elif getattr(params, "arguments", None):
                raise ValueError()
        except (ValidationError, ValueError):
            audit(False, "invalid_arguments")
            raise McpError(t.ErrorData(code=-32602, message="Invalid arguments")) from None

        audit(True, "authorized")
        if operation == TOOL.name:
            if downstream is not None and not downstream():
                raise McpError(t.ErrorData(code=-32003, message="Downstream denied"))
            rows = [i for i in ISSUES if search.query.casefold() in i.title.casefold()]
            result = Results(issues=rows[:search.limit])
            return t.ServerResult(t.CallToolResult(
                structuredContent=result.model_dump(),
                content=[t.TextContent(type="text", text=result.model_dump_json())]))
        if operation == "read_issue":
            return t.ServerResult(t.ReadResourceResult(contents=[t.TextResourceContents(
                uri=URI, mimeType="application/json", text=ISSUES[0].model_dump_json())]))
        return t.ServerResult(t.GetPromptResult(messages=[t.PromptMessage(
            role="user", content=t.TextContent(type="text", text=f"Summarize ISS-1 using {URI}."))]))

    # Gate every operation before SDK tool lookup, even unadvertised deletion.
    for kind in (t.CallToolRequest, t.ReadResourceRequest, t.GetPromptRequest):
        app.request_handlers[kind] = dispatch
    return app


async def main():
    logging.disable(logging.CRITICAL)
    app = build_server(local_identity())
    async with stdio_server() as (reader, writer):
        await app.run(reader, writer, app.create_initialization_options())


if __name__ == "__main__":
    asyncio.run(main())
