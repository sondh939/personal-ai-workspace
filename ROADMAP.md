# Implementation roadmap

Work in small, observable steps. Keep personal learning plans under `knowledge/`.

| Phase | Deliverable | Exit check | State |
| --- | --- | --- | --- |
| 1. Discovery | [Design and tool review](docs/decisions.md) | Inspect the empty repo, compare five skill sources and six MCP servers | Reviewed |
| 2. Foundation | Agent instructions, private files, templates and samples | Open a clean workspace and check Git exclusions | Done |
| 3. Skills | Seven targeted local skills | Validate metadata, ask Codex to enumerate skills, exercise triggers | Passed |
| 4. Workflows | Morning, research, day close and week close | Replay each with isolated sample data | Passed |
| 5. MCP | Decide whether a server earns its permissions | Inventory existing servers and document a read-only trial | Reviewed, connections deferred |
| 6. Optional delegation | Compare a solo run with independent agents | Inspect their outputs for agreement and side effects | Trial complete |
| 7. Evaluation | [Test notes](docs/evaluation.md) and [user guide](README.md) | Review duplicates, dates, empty inputs, privacy and links | MVP verified 2026-12-26 |

## After the MVP

- 2026-12-28 — Added [skill lifecycle and rollback](docs/skill-lifecycle.md), explicit runtime scopes, bounded recovery, regression tests and versioned routing comparisons. [Local checks](docs/evaluation.md#skill-lifecycle-checks) passed. Hosted CI and live activation comparisons remain unverified.

- 2026-12-28 — Refined six skill descriptions and aligned intent routing. Codex discovered all nine local skills with matching metadata. [Trigger cases](docs/skill-triggers.md) track behavioral checks separately.

- 2026-12-26 — Added [skill-baseline](.agents/skills/skill-baseline/SKILL.md) for on-demand usage, effort and verified pass rates. Codex discovered eight skills. [Synthetic checks](docs/evaluation.md#skill-baseline) passed. Live observations are still needed for a representative comparison.

## AI Engineering Workspace

Approved scope on 2026-12-26. Follow phases in order. Task IDs refer to the local backlog and completed records. Keep the personal MVP available throughout the migration.

Track progress against the 36 parent tasks. Run T037–T059 with their linked parents in the relevant phase. Check both task files for child records before closing a parent. A completed subtask alone does not establish that the parent meets its exit criteria.

Scan user and project skill directories and local AI clients read-only before testing. Treat discovery and successful invocation as separate results. Start with one usable client. Add another only for a specific comparison. Record deferred checks and their reasons, keep deferred tasks open and revisit after a rescan. Missing clients do not block independent work or count as passes or failures. Never install a missing client as part of discovery.

PostgreSQL stores opt-in analytics in a dedicated AIW schema. Keep connection secrets outside project files. Core workflows must work without a database connection. Report missing connections explicitly when tracking is requested.

| Phase | Task IDs | Exit check |
| --- | --- | --- |
| 0. Cross-tool feasibility | T001–T004 | Record the inventory and selection. Check skill discovery, script execution, sample context and opt-in logging on the selected client when available. |
| 1. Core extraction | T005–T008 | Run the same skill from two unrelated project roots and replay existing personal workflows against isolated fixtures. |
| 2. CLI foundation | T009–T012 | Repeat setup and init without duplicates. Verify doctor detects broken configuration and setup supports an empty client inventory. |
| 3. Tool adapters | T013–T016 | Verify selected adapters without overwriting existing instructions. Test the manual fallback with no clients and check duplicate skills when multiple adapters are selected. |
| 4. Project context | T017–T020 | Reload saved context in a fresh session. Check cross-client handoff only with two selected clients. Verify isolation, stale context detection and a clean Git tree in external mode. |
| 5. Research and planning | T021–T024 | Produce a cited brief, decision, plan and linked tasks. Repeat without duplicates or source edits and verify a read-only preview. |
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

## Later, only with evidence

- Try an external tool when a real workflow exposes a gap. Record auth, tool discovery and one result before adoption.
- Consider scheduling after repeated manual runs produce useful, stable results.
- Revisit the file model if concurrent writers or repeated lookup failures become a problem.
