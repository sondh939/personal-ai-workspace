# AIW phase 0 feasibility

2026-12-26 · T001–T004, T037–T040 · macOS

## Inventory and selection

Read-only snapshot before adding the skill. PATH checks used command lookup. App and extension checks used directory names. No credentials, account state or configuration contents were inspected.

| Candidate | Evidence | Trial and limits |
| --- | --- | --- |
| Codex | Active session, VS Code openai.chatgpt extension, bundled codex-cli 0.180.0-alpha.5.1 on PATH | Selected because the session already had local file and shell access. Checked discovery, manual invocation, helper and context below. |
| Claude | claude on PATH, Claude.app and URL handler | Detected only. No second comparison needed. Authentication and skill support unknown. |
| GitHub Copilot | GitHub Copilot.app, no copilot or gh on PATH | Bundle only. No CLI trial or compatibility claim. |
| VS Code | Visual Studio Code.app, no code on PATH | Host only. Editor interaction untested. |
| Cursor, Gemini, OpenCode, Aider, Windsurf, Antigravity | No matching CLI on PATH (including cursor-agent) | No accessible command found in this scan. Other installation paths remain possible. |

Checked both home and repository for skills under .agents, .codex, .claude, .cursor, .gemini, .copilot, .github, .config/opencode and .windsurf. Only these two roots were present.

- User `~/.codex/skills/.system` had seven definitions including skill-creator. Filesystem presence does not establish session availability.
- Project `.agents/skills` had daily-planning, knowledge-management, learning-roadmap, memory-management, research-topic, skill-baseline, task-management and weekly-review. The new [project-summary](../.agents/skills/project-summary/SKILL.md) is the ninth. Plugin caches were outside this scan.

## Two synthetic summaries

Used the [same prompt and rubric](../examples/aiw/README.md) for both roots. From each root, Codex CLI `debug prompt-input` with a temporary CODEX_HOME included the skill path and prompt. This checks visibility only. In the active Codex session I followed the skill explicitly, ran its [helper](../.agents/skills/project-summary/scripts/summary.py) with Python 3.13 and checked each README against its local entry point. The session had seen the rubric. No independent model runs or automatic routing claims.

| Field | greet | wordcount |
| --- | --- | --- |
| Name | greet (package.json) | wordcount (README.md) |
| Stack | JavaScript on Node.js (greet.js, package.json) | Python 3 (count.py, Makefile) |
| Architecture | CLI passes an argument or default to an exported greeting function (greet.js, README.md) | CLI splits stdin on whitespace and prints the count (count.py, README.md) |
| Build | npm run build checks syntax (package.json) | make build compiles bytecode (Makefile) |
| Test | npm test uses the Node test runner (package.json, greet.test.js) | unknown (Makefile, README.md, count.py, root listing) |
| Manual score | 5/5 | 5/5 |

Commands are declarations. No fixture code ran. Before and after checksums matched. No evidence crossed roots. Separate temporary probes confirmed unknown names for empty roots, warnings for malformed JSON, skipped README symlinks and no execution of a declared test script. Ruby parsed the YAML metadata. The bundled quick_validate.py lacked PyYAML.

### Validation follow-up

On 2026-12-26, the bundled quick_validate.py accepted all nine project skills, including project-summary, using Python 3.13.3 and PyYAML 6.0.3 in the workspace virtual environment. See [development dependencies](../requirements-dev.txt) and [setup instructions](../AGENTS.md#command-execution). This check covers skill structure only.

## Decisions and limits

- Keep the skill project-local. Existing checkout plus Python 3.8+ suffices for the helper. Refresh the client context for discovery or open SKILL.md explicitly. No global install, client configuration changes or injected AGENTS.md rules.
- Keep instructions in the skill and treat project files as evidence. Read only the selected root for project data. The helper checks selected root files up to 256 KiB each. Nested packages, custom targets and non-npm managers need manual review.
- Tracking was off. No AIW event emitted or database contacted. An enabled PostgreSQL write remains unverified. Recheck with opt-in and an isolated database in phase 6. Scores describe synthetic examples only. Token usage, cost, latency and real-world accuracy remain unknown.
