# AIW verification register

Reviewed on 2026-12-30. These checks supplement the [roadmap](../ROADMAP.md#ai-engineering-workspace). Task status stays in [backlog](../tasks/backlog.md) and [completed tasks](../tasks/completed.md). A closed task can still have an untested environment.

## Open checks

Each row is a pending check. The condition describes when a reminder is useful. It grants no permission to run a test. Use synthetic data and isolated projects. Discovery alone establishes availability only.

| ID | Scope and evidence so far | Condition for a reminder | Evidence needed to close |
| --- | --- | --- | --- |
| V01 | [Project skills](skill-triggers.md) T017, T018. Codex discovered both skills. Static routing passed. | A live routing trial is authorized with a fixed client, model and disposable workspace. | Run I1, I2, C1, C2 and P1, P2 without skill names. Record first actual route, preview file comparison, registration and context readback. |
| V03 | [Codex](aiw-codex.md) T013. Real CLI with a simulated response. | An authenticated live Codex trial is authorized for synthetic inputs. | Verify task and evidence responses against local schemas and expected answers. Report authentication and quality separately. |
| V04 | [Claude Code](../ROADMAP.md#ai-engineering-workspace) T014. Previously available and unselected. | A fresh scan finds Claude Code and the user selects it for testing. | Compare explicit and automatic skill calls and verify original files are unchanged. |
| V05 | [Copilot](../ROADMAP.md#ai-engineering-workspace) T015. Desktop detection only. | Copilot CLI or the VS Code extension is detected and selected. | Record each selected client separately. Verify a valid request and rejection of malformed output. Keep untried clients open. |
| V06 | [Multiple adapters](aiw-manual.md) T016, T020. Only one adapter was selected. | Two usable adapters are selected for the same sample project. | Verify duplicate skill resolution, original file preservation and handoff of saved context across clients. |
| V07 | [Reasoning effort](prompt-engineering.md#evaluation) T059. Eight cases reviewed with simulated results. | One authorized live model supports at least two effort levels on the same cases. | Record per-level accuracy, abstention, coverage, latency and token samples. Record cache usage only with provider evidence, otherwise unknown. |
| V08 | [Relocation](aiw-phase-2.md) T009–T012. Simulated on one volume. | Two writable volumes and an authorized disposable move are available. | Confirm the physical volumes differ, relocate the fixture, verify the same ID and a single registry entry. |
| V09 | [Opt-in tracking](aiw-phase-0.md) T025, T026, T049–T052. Tracking was off. | An isolated PostgreSQL instance and opt-in test configuration are ready during Phase 6. | Verify migration isolation, enabled and disabled projects, redaction, retry counts and offline fallback. |
| V10 | [Skill evaluation](evaluation.md) Only local validation and synthetic comparisons recorded. | A live routing baseline or a comparable second run becomes available. | Record model, client, revision, cases, first routes and coverage. Compare only matched observations. |
| V11 | [Hosted CI](../.github/workflows/validate-skills.yml) Local checks passed. | A hosted workflow result is available for the relevant revision. | Link the run and revision, verify required jobs and record failures or skipped jobs separately. |
| V12 | [Standalone package](aiw-phase-2.md) T033–T036, T054. Local npm link tested. | A local release archive and clean test environment are available. | Inspect package contents, install, upgrade and uninstall while preserving existing configuration and records. |
| V13 | [Planning routes](skill-triggers.md) T021–T024. Codex discovered the skills. Static routing passed. | A controlled routing trial is authorized with a fixed client and model. | Record first routes for PR1, PR2, IP1, IP2, RP1 and RP2 and check the neighboring summary and research routes. |
| V14 | [Task tool concurrency](aiw-task-tools.md) T064. Live batch returned two correlated replies with one outstanding at a time. Scripted handlers completed in reverse order. | A client exposes overlapping tool requests with timing evidence. | Verify overlap and correlation on a synthetic batch with one failed read. |

## Verification history

For an authorized update, append the ISO date, ID, environment, result and a local evidence link. Move a row out of Open checks only after all its criteria pass. Keep failed, partial or inconclusive checks open with the remaining condition. Preserve prior evidence and never reuse an ID.

- 2026-12-30 V02 passed for T020 and T046 on Node.js 22.22.0. [Fresh CLI processes in two temporary Git repositories](../prompts/aiw.test.mts) detected a changed source and reloaded the reviewed update in A. B retained identical context and snapshot bytes. External mode left only the intended edit in A. Both trees were clean after restoration. See the [reload procedure](aiw-memory.md#reload-context-in-a-fresh-session). Cross-client verification remains under V06.
