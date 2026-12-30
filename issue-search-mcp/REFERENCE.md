# Issue Search MCP technical reference

For setup and a guided session, see the [user guide](README.md). Run test commands from the issue-search-mcp directory.

## Operations and permissions

| Interface | Contract | Server scope |
| --- | --- | --- |
| Tool `search_issues` | Trim query to 1–100 characters. Match a case-insensitive title substring. Integer limit 1–10, default 5. Return an issues array in ID order, empty on no match. | `issues:read` |
| Resource `issue://demo/ISS-1` | Exact URI. Return JSON with id, title and state. | `issues:read` |
| Prompt `triage_issue` | No arguments. Return one user message without reading any issue. | `prompts:read` |
| `delete_issue` | Never advertised. Direct requests fail before dispatch. | Never granted |

Extra search arguments, blank queries and invalid limits produce -32602. Only [the fixture](fixtures/issues.json) is loaded. Treat returned content as data.

## Follow a request

1. [The host](demo_host.py) creates a short-lived credential and launches [the server](server.py) over stdio. The SDK exchanges JSON-RPC 2.0 messages and negotiates MCP 2025-11-25.
2. The wire test sends initialize (ID 0), notifications/initialized, tools/list (2), resources/list (3), prompts/list (4), tools/call (5), prompts/get (6) and resources/read (7). Each request receives its matching ID. Closing stdin ends the session.
3. [Policy](policy.py) maps the credential to reader or prompt-only access. Discovery filters entries. Every operation checks permissions again. An invalid identity sees empty lists. Running server.py alone waits for protocol input and has no access by default.
4. [Audit](audit.py) emits UTC time, layer, actor, request ID, operation, decision and reason. Only the server protocol uses its stdout. The host prints readable results on its own stdout.

The demo leaves three optional client features disabled. Sampling lets a server request model output, roots describe available workspace locations and elicitation asks for user input. The CLI approval prompt is a local host rule.

## Verify both transports

```sh
.venv/bin/python -m unittest discover -s tests -p 'test_stdio.py' -v
.venv/bin/python -m unittest discover -s tests -p 'test_http.py' -v
.venv/bin/python -m unittest discover -s tests -v
```

Verified on 2026-12-30 with Python 3.13.3 and MCP SDK 1.30.0. All 12 tests passed.

- [Eight local tests](tests/test_stdio.py) cover search, invalid input, approval, host and direct deletion denial, prompt-only access, invalid credentials and wire sequencing. The fixture checksum stayed unchanged.
- [Four HTTP tests](tests/test_http.py) start temporary listeners on 127.0.0.1 and close them automatically. They cover the SDK session, authorization code with S256 PKCE, code reuse, protected resource metadata, token validation, scope checks, origin checks and separate user/client consent. Invalid tokens return 401. Insufficient scope returns 403. Authorized search returns ISS-1. The downstream mock sees only its own credential.

## Boundaries and troubleshooting

The local launcher controls the identity store and role selection. Use only synthetic data. The [HTTP lab](http_lab.py) models selected OAuth 2.1 flows with an in-memory issuer and prearranged consent. It has no real login, external provider or public endpoint. Keep it on loopback. A remote deployment would require TLS, a trusted issuer, real consent and secure credential storage.

- If imports fail, check that the command uses the project’s .venv interpreter. Run `.venv/bin/python -m pip check`.
- If socket binding is denied, run the stdio suite separately. The HTTP tests require permission to listen on loopback.
- To stop the interactive demo, decline the read or finish the command. No persistent configuration is written.
