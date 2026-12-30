# Codex adapter

2026-12-29 · Phase 3 · T013

Use a trusted Codex executable and a registered project. Follow [CLI setup](aiw-phase-2.md) first. Select Codex with `aiw setup --tools codex` on first setup. Existing settings are preserved. Check `aiw status` after `aiw init`.

Only run this example if sending the supplied text to your Codex provider is authorized. It may use account quota.

```sh
aiw run codex evidence <<'JSON'
{"context":"The color is blue.","request":"Which color?"}
JSON
```

Both routes use the input format of `aiw render`. The [adapter](../prompts/aiw/codex.mts) sends the rendered input over stdin. It does not append task files. It runs Codex in a temporary directory outside the project with a read-only sandbox. It disables user config loading, memory reads, subagents and web search. Codex still uses its own authentication. Custom providers configured in config.toml may be unavailable. A temporary working directory prevents automatic loading of project instructions in this test. It does not guarantee isolation from user skills or access to other readable files.

- Evidence requires an exact substring of the supplied document. Review relevance and contradictions separately.
- `aiw run codex task` checks the proposal against local task records using preview. It never applies changes. Review the proposal before a separate authorized apply.
- Both routes request structured output and enforce the full v1 schema locally. Invalid output, abstention and client failures exit nonzero.

## Verification

Codex CLI 0.180.0-alpha.5.1 was available on PATH and through VS Code. Temporary AIW state selected only Codex with tracking off. In a sample Git project, `codex debug prompt-input` exposed a conflicting AGENTS.md instruction and the task-management skill path. A test wrapper directed the real CLI to a loopback Responses API fixture with dummy credentials and a temporary CODEX_HOME. The HTTP POST contained the question and a strict schema. The project instruction marker and sample skill path were absent. The adapter returned the fixture answer `blue`. The fixture supported HTTP streaming only, so WebSocket probes failed before HTTP fallback.

Run `npm --prefix prompts test` for offline regression tests with a stand-in executable. These cover both routes, unchanged project files, selection, missing executables, malformed output, unsupported answers, abstention and invalid task IDs. Live provider authentication and model quality remain unverified. The installed CLI exposes `--effort`. No reasoning effort is forced. Cache metrics are unknown.
