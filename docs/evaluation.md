# MVP evaluation

Run on 2026-12-26. Fixtures use explicit simulation dates. See [practice prompts](../examples/README.md) to replay. Each writer used a separate temporary copy. No sample task or preference was added to live data.

| Check | Observed result |
| --- | --- |
| Structure | The bundled `skill-creator` validator accepted all seven skills. Its PyYAML dependency was installed only in a temporary directory. |
| Discovery | Local Codex CLI `0.180.0-alpha.5.1` with a temporary `CODEX_HOME` returned seven enabled repository skills and zero errors via app-server `skills/list` with `forceReload`. |
| Activation | Independent Codex agents used the project instructions to route English and Vietnamese prompts and read the local skills. All seven procedures were exercised. The test includes routing guidance, so it does not isolate model selection from descriptions alone. |
| Morning | On Dec 24 both solo and delegated runs selected T002 and T005 in 35 minutes. T003 was blocked, T004 scheduled later. The Dec 23 plan and its note survived rollover. |
| Day close | Explicit completion moved T002 once. One completion and the reported build-log lesson appeared in the Dec 24 review. No second row on repeat. |
| Week close | The partial 2026-W52 report counted T001 and T002 once each. T006 on Dec 20 fell outside the week. Repeating the workflow reused one report. |
| Personal edits | After adding notes to the plan and the weekly report, replanning with 10 minutes left selected T005 alone. Both notes survived regeneration. |
| Research and learn | An agent checked two official MCP pages and wrote a brief, linked note, two-day plan and two 15-minute tasks. The repeated request kept the same IDs and content. See [sample](../examples/learning/knowledge/model-context-protocol-roadmap.md). |
| Recall | An independent agent with no prior conversation read the evening preference saved by the learning agent from the same temporary files. |
| Empty data and year boundary | A focus preview left the empty copy unchanged. A week with no activity files reported zero recorded completions in 2026-W53. On Dec 31, “tomorrow” scheduled T001 for 2027-01-01. Its Vietnamese equivalent reused the ID. The task stayed outside today's focus. |
| MCP | `codex mcp list` reported no configured servers. [Six candidates](decisions.md) were reviewed. No external server was connected or tested. |

## What the comparison showed

The solo and delegated runs agreed on the important IDs and date boundaries. Independent agents could test learning and planning concurrently without sharing writable records. Comparing their files required extra coordination. Keep one agent for routine use. Request parallel reviewers when an independent check is worth that cost. This trial did not measure speed or cost savings.

## Limits and next checks

These are observed runs of natural-language procedures. Wording, resource selection and skill activation can vary by client and session. Recheck discovery in the target client after moving the project. Local Markdown has no lock or transactional writes. If a move is interrupted, inspect both task lists before continuing.

Before expanding, test an interrupted move with conflicting records, revisions to a half-completed learning plan and an offline research request. Expected behavior is to flag conflicting IDs, preserve completed steps and state any verification gaps. Keep external connectivity and scheduling as separate experiments.
