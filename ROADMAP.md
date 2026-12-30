# Implementation roadmap

Work in small, observable steps. Keep personal learning plans under `knowledge/`.

| Phase | Deliverable | Exit check | State |
| --- | --- | --- | --- |
| 1. Discovery | [Design and tool review](docs/decisions.md) | Inspect the empty repo, compare five skill sources and six MCP servers | Reviewed |
| 2. Foundation | Agent instructions, private files, templates and samples | Open a clean workspace and check Git exclusions | Done |
| 3. Skills | Seven targeted local skills | Validate metadata, ask Codex to enumerate skills, exercise triggers | Passed |
| 4. Workflows | Morning, research, day close and week close | Replay each with isolated sample data | Passed |
| 5. MCP | Decide whether a server earns its permissions | Inventory existing servers and document a read-only trial | [Local AIW task reads verified](docs/aiw-task-mcp.md), external connections deferred |
| 6. Optional delegation | Compare a solo run with independent agents | Inspect their outputs for agreement and side effects | Trial complete |
| 7. Evaluation | [Test notes](docs/evaluation.md) and [user guide](README.md) | Review duplicates, dates, empty inputs, privacy and links | MVP verified 2026-12-26 |

## After the MVP

- 2026-12-28 — Added [skill lifecycle and rollback](docs/skill-lifecycle.md), explicit runtime scopes, bounded recovery, regression tests and versioned routing comparisons. [Local checks](docs/evaluation.md#skill-lifecycle-checks) passed. Hosted CI and live activation comparisons remain unverified.

- 2026-12-28 — Refined six skill descriptions and aligned intent routing. Codex discovered all nine local skills with matching metadata. [Trigger cases](docs/skill-triggers.md) track behavioral checks separately.

- 2026-12-26 — Added [skill-baseline](.agents/skills/skill-baseline/SKILL.md) for on-demand usage, effort and verified pass rates. Codex discovered eight skills. [Synthetic checks](docs/evaluation.md#skill-baseline) passed. Live observations are still needed for a representative comparison.

## AI Engineering Workspace

Approved scope on 2026-12-26. Follow phases in order. Task IDs refer to the local backlog and completed records. Keep the personal MVP available throughout the migration.

Track progress against the 36 parent tasks. Run T037–T065 with their linked parents in the relevant phase. Check both task files for child records before closing a parent. A completed subtask alone does not establish that the parent meets its exit criteria.

Scan user and project skill directories and local AI clients read-only before testing. Treat discovery and successful invocation as separate results. Start with one usable client. Add another only for a specific comparison. Record deferred checks and their reasons, keep deferred tasks open and revisit after a rescan. Missing clients do not block independent work or count as passes or failures. Never install a missing client as part of discovery.

PostgreSQL stores opt-in analytics in a dedicated AIW schema. Keep connection secrets outside project files. Core workflows must work without a database connection. Report missing connections explicitly when tracking is requested.

| Phase | Task IDs | Exit check |
| --- | --- | --- |
| 0. Cross-tool feasibility | T001–T004 | Record the inventory and selection. Check skill discovery, script execution, sample context and opt-in logging on the selected client when available. |
| 1. Core extraction | T005–T008 | Run the same skill from two unrelated project roots and replay existing personal workflows against isolated fixtures. |
| 2. CLI foundation | T009–T012 | Repeat setup and init without duplicates. Verify doctor detects broken configuration and setup supports an empty client inventory. |
| 3. Tool adapters | T013–T016 | Verify selected adapters without overwriting existing instructions. Test the manual fallback with no clients and check duplicate skills when multiple adapters are selected. |
| 4. [Project context](docs/aiw-memory.md) | T017–T020 | Reload saved context in a fresh session. Check cross-client handoff only with two selected clients. Verify isolation, stale context detection and a clean Git tree in external mode. |
| 5. [Research and planning](docs/aiw-planning.md) | T021–T024, T047–T048, T060–T065 | Produce a cited brief, decision, plan and linked tasks. Repeat without duplicates or source edits and verify a read-only preview. |
| 6. AI analytics | T025–T028 | Apply migrations in an isolated PostgreSQL test database and reconcile fixture totals by tool, project and skill. Verify no writes with tracking off, unknown values for missing data and core operation offline. |
| 7. Evaluation | T029–T032 | Evaluate three projects with one selected client when available. Document sample sizes, deferred checks and limitations. Separate synthetic and live observations. |
| 8. Distribution | T033–T036 | Install from a local npm tarball in a clean environment, upgrade and uninstall without losing user data. External publication needs separate approval. |

2026-12-26 — [Phase 0 completed](docs/aiw-phase-0.md) on Codex with two synthetic examples. Tracking was off. Enabled logging remains unverified.

2026-12-28 — [Phase 1 completed](docs/aiw-phase-1.md). Verified isolated task writes in two projects and scripted replays of all four personal workflows. Phase 2 starts with T009.

2026-12-28 — [Phase 2 completed](docs/aiw-phase-2.md). Verified the linked CLI outside the checkout, repeat setup and init, empty discovery, project identity, prompt assets and doctor failures. T012 now checks VS Code extensions, bundled Codex and macOS applications. Verified Codex selection and doctor with an empty PATH. Phase 3 starts with adapter selection after a fresh scan.

2026-12-29 — [T013 Codex adapter](docs/aiw-codex.md) verified with a local simulated response and real Codex CLI. Phase 3 remains open for T014–T016.

2026-12-29 — [T045 manual trial](docs/aiw-manual.md) passed with no available clients. The sample task was created once. T016 remains open.

2026-12-29 — Phase 3 checks passed for the single selected trial adapter. [T013](docs/aiw-codex.md) used a real CLI and a simulated response. [T016](docs/aiw-manual.md#run-by-hand) passed the documented shell walkthrough and offline tests. No persistent selection was created. T014 is deferred because Claude Code was available but unselected. T015 is deferred because only a desktop installation was detected. Neither Copilot CLI nor the VS Code extension was tested. Recheck skill resolution and file preservation when a second adapter is selected.

### Prompt engineering acceptance criteria

On 2026-12-28 the owner prioritized T055–T059 ahead of the remaining phases. These subtasks count toward their linked parents. Retain the phase order for all other work and apply the checks below alongside the original exit checks. Use the [backlog](tasks/backlog.md) and [completed records](tasks/completed.md) for status.

The [local prompt checks](docs/prompt-engineering.md) cover task validation and offline scoring. The [eight evaluation cases](evaluations/cases.json) support testing two routes. A simulated sweep verifies the comparison procedure. A live sweep needs a client with selectable effort levels on the same model. Defer provider-specific claims about caching, strict generation and reasoning until measured.

| Phase | Related tasks | Additional exit check |
| --- | --- | --- |
| 1. Core extraction | T005 → T055, T006, T007 → T056, T008 | Review a sample skill against a checklist covering reader, purpose, length, reasons for constraints, plain language without emphatic capitals, and explicit missing values. Define versioned prompt files and shared JSON Schemas for machine-readable results. Test valid, invalid and `cannot_extract` examples against the contracts. |
| 2. CLI foundation | T009, T012 | Have the TypeScript CLI detect missing templates, versions and schema references. For prompts AIW renders, reject missing variables and escape user values for the destination format. Test that user text containing template syntax stays literal. |
| 3. Tool adapters | T013–T016 | Record support for strict structured outputs or tool schemas, reasoning effort and cache metrics per selected client. Use strict schemas where available. Require local validation before consuming machine-readable results on every path, including manual imports. |
| 4. Project context | T018, T020 | Compare two rendered prompts with different inputs. Keep the shared prefix stable across role, instructions, shared context and examples. Put variable input and output requirements afterward. For long documents, place the document before the final question. Mark missing facts as unknown and verify project isolation. |
| 5. Research and planning | T021, T023 → T057, T024 | Cite evidence for material claims and return `insufficient_evidence` for unsupported conclusions. Before downstream use, check schema, ranges and business rules in code. Verify invalid or incomplete extractions cannot trigger writes. Test the task validator on isolated copies of existing records, preserving optional fields, IDs, links and history. |
| 6. AI analytics | T025, T026, T027 → T058, T028 | With tracking enabled, record template ID, version and template hash for each AIW-rendered model call. Exclude prompt contents and user input. Report schema validity, unsupported claims, abstention and accuracy with denominators and coverage. Show unavailable measurements as unknown and verify tracking off produces no events. |
| 7. Evaluation | T029 → T059, T030–T032 | Compare prompt versions on fixed cases including missing and conflicting evidence. Separately sweep supported reasoning levels per route with the same model and inputs. Justify choices using accuracy, abstention, latency and tokens. Report cache reuse only when measured. Use concise evidence and decision summaries for audits. |
| 8. Distribution | T033–T036 | Verify a clean local install resolves packaged templates and schemas from another project root. Check upgrades preserve user overrides and the package excludes personal inputs and logs. |

### Task tool calling

2026-12-30 — [Read-only task MCP](docs/aiw-task-mcp.md) extends the Phase 5 executor. A local Codex app-server session discovered and called all three tools and read a task resource. Automatic tool selection from a natural-language prompt remains unverified. This extension leaves the Phase 6 analytics work separate.

[Implementation and trial results](docs/aiw-task-tools.md) for Phase 5, T023, 2026-12-30. Keep existing phase priorities and the [Codex proposal routes](docs/aiw-codex.md) unchanged. Track status in the [backlog](tasks/backlog.md) and [completed records](tasks/completed.md).

The first demo asks for the status of T013 in an isolated fixture. Change only its status and repeat the question. The answer must follow the tool result in both runs. Verify that neither run changes the fixture.

| Task | Requires | Implementation and acceptance |
| --- | --- | --- |
| T060 | T056 | Define a versioned argument schema under `prompts/tools/schemas/` for `get_task_status` with only a valid task ID. Register the description, result schema, read permission and handler in `prompts/tools/registry.mts`. Reject duplicate names. Check which selected client exposes function calls and accepts results by call ID. Record strict schema and choice support separately. |
| T061 | T060, T057 | Extract a shared read-only index from [tasks.mts](prompts/tasks.mts). In `prompts/tools/executor.mts`, bind the project root in the host, allow only registered tools, and validate arguments and results with Ajv. Return only ID and state on success. Test open, doing, blocked, done, missing, duplicate, malformed, extra fields, denied access and project isolation. Invalid calls must never reach the handler. |
| T062 | T061 | Build `prompts/agent/loop.mts` with a scripted client. Pass the allowed definitions to the model, dispatch calls, return each result or sanitized error with its call ID, and stop on a final answer, timeout or call limit. Reject repeated IDs. Run the demo and test a direct answer, an unknown tool and a looping client. |
| T063 | T062 | Add an opt-in CLI route with a compatible client. Map provider stop signals, errors and supported choices (auto, required, named, none). Reject unsupported options explicitly. With authorized synthetic data, verify an actual model call, correlated result and grounded final answer. If no client supports the exchange, keep live verification open and report the gap. |
| T064 | T062 | Add `list_tasks` with a bounded page size and state filter. Allow concurrent independent reads only. Test reversed completion order and one failed call. Verify each ID receives exactly one result. Repeat with a live client when supported. |
| T065 | T062, T057 | Let `create_task` produce a preview through the existing task validator. Keep apply outside the model loop and require an explicit user request for the reviewed change. Test stale input, replay, rejection and one authorized write in an isolated fixture. Recheck both task files. |

Run `npm --prefix prompts test` with offline fixtures and `node prompts/cli.mts check` after each increment. Keep live tests separate from CI. Record simulated and live evidence separately. Disable the new route to roll back while preserving manual task commands and existing records.

### Task title matching

- **Level 1 implemented.** [Normalized active titles](docs/aiw-task-tools.md#active-title-matching-level-1) are checked during creation and rechecked before writing. Keep duplicate detection local to the existing tool call.
- **Level 2 candidate — fuzzy matching.** Test spelling mistakes and small word changes on labeled Vietnamese and English pairs. Include distinct tasks with similar titles and recurring tasks. Measure false alerts and missed duplicates before choosing a threshold. Warn and ask for confirmation on near matches.
- **Level 3 candidate — semantic matching.** If paraphrases still slip through Level 2, compare local embeddings with the same baseline. Measure precision, recall, latency and cost on synthetic pairs. Keep task text private and let the user decide whether to reuse a suggested match.

## Later, only with evidence

- Try an external tool when a real workflow exposes a gap. Record auth, tool discovery and one result before adoption.
- Consider scheduling after repeated manual runs produce useful, stable results.
- Revisit the file model if concurrent writers or repeated lookup failures become a problem.
