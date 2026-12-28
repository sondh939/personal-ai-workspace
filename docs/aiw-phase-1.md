# AIW phase 1 core extraction

2026-12-28 · T005–T008, T041, T055, T056

## Ownership

| Layer | Skills | Workflows | Templates |
| --- | --- | --- | --- |
| Personal | daily-planning, memory-management, learning-roadmap, weekly-review | morning-routine, end-of-day-review, research-and-learn, weekly-review | day, daily-review, roadmap, week |
| Shared | task-management, knowledge-management, research-topic, project-summary | Shared operations include validating tasks, linking notes and citing evidence. The four compositions stay personal. | task, note |
| Tool integration | skill-baseline session metrics use Codex. The ledger and offline scoring are portable. Research lookup needs a provider for fresh evidence. | Client discovery, model calls, web access and usage collection belong at the boundary. | No client-specific Markdown templates. Prompt versions and response schemas are shared. |

Skill instructions and immutable assets belong to the toolkit. Goals, schedules, reports and user notes stay in their selected data root. A reusable procedure grants no access to personal data. Personal workflows retain their existing layout. The project-summary helper takes a source root and has no output directory.

## Using a separate project

After [local setup](prompt-engineering.md#local-setup), set TOOLKIT to the absolute checkout path. From the intended project root run the following read-only checks.

```sh
node "$TOOLKIT/prompts/cli.mts" check
node "$TOOLKIT/prompts/cli.mts" render <<'JSON'
{"date":"2026-12-28","context":"","request":"Create a task titled Review notes."}
JSON
```

The [path module](../prompts/core/paths.mts) derives the toolkit from the loaded module. The checker uses its working directory for task records. Keep that directory fixed for preview and apply. In the original workspace the two roots coincide. Explicit file components reject traversal and redirected files. Use trusted roots and one writer. These checks do not provide OS isolation against concurrent filesystem changes.

## Version 1

The [contracts](../prompts/core/contracts.mts) use strict Ajv validation. Reject unknown fields and versions before use. Introduce a new decoder and explicit migration for incompatible changes. The [task prompt review](prompt-engineering.md#worked-review-of-task-management) covers missing values and the existing response schema.

- Config selects adapter IDs and storage policy. Defaults select no clients, external storage and tracking off. Setup and storage provisioning belong to phase 2.
- Project carries an opaque stable ID, an absolute source root and explicit tracking consent. The registry owns ID assignment. Source paths stay out of events.
- AIEvent carries event and request IDs, project ID, adapter, skill, UTC instant and outcome. Supply opaque identifiers only. The sink requires both opt-ins, a matching project and a selected adapter. No database or transport is configured here.
- Adapter separates discovery from invocation. An available executable can still fail a request. Validate unknown responses against the route schema and business rules before acting.

## Verification

Run `npm --prefix prompts test`. The [core tests](../prompts/core.test.mts) invoke the same task-management checker from two temporary roots with decoy templates. Each preview left the root unchanged. Each apply created only its own backlog with a distinct T001 title. A redirected file was rejected. An in-memory sink received zero disabled events and one valid enabled event.

The [workflow replay](../prompts/workflows.test.mts) uses scripted decisions for Markdown instructions. It exercises real templates, file operations and the task checker. Repeat each scenario in the same disposable root.

| Workflow | Input and observed checks |
| --- | --- |
| Morning | Dec 24, 35 minutes. T002 and T005 fit. Archived Dec 23, retained same-day notes. |
| Day close | T002 completed once. T005 stayed open. One completion on Dec 24. |
| Week close | Partial 2026-W52 through Dec 24. T001 and T002 counted. T006 excluded. Report note preserved. |
| Research and learn | Supplied task format as offline evidence. Brief, linked note and two evening exercises on Dec 26–27, 15 minutes each. Two unique tasks, 0/2 complete. |

Read-only discovery found nine project skills, user system skills and Codex and Claude executables. Codex prompt input resolved task-management to this checkout. Only Codex was selected. This run did not evaluate automatic routing, live web research, independent model decisions, another client or PostgreSQL.
