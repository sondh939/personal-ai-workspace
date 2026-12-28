---
name: weekly-review
description: Review a calendar week of tasks, goals and learning, identify carry-over and write a weekly report. Use for weekly progress reports or end-of-week reviews. Daily reviews use the day-close workflow.
metadata:
  owner: workspace-maintainer
  version: "0.1.0"
  status: active
---

# Review one week

Input is an optional ISO week or explicit range. Use the local ISO week from Monday through Sunday by default. Count observed activity only through the earlier of today and the period end. Mark a period ending after today as partial. Keep future plans separate from observed activity. For a standard weekly report follow `workflows/weekly-review.md`.

## Runtime and permissions

Read task records, goals, learning plans, daily evidence and the week template. Write only the requested report under `reports/weekly/`. No network.

## Procedure

1. Resolve inclusive boundaries and the last observed date. Label an incomplete week. Read relevant completed rows, open tasks, goals and daily reviews for the period. Use dated plan archives only as evidence of intent.
2. Count unique IDs by completion date within the observed interval. Repeated mentions in daily reviews never add completions. Flag conflicting dates or missing IDs. Identify unfinished work planned or due in the period separately from older overdue and future work. For historical weeks label current status and avoid guessing past state.
3. Connect completed IDs to goals and learning plans. Distinguish observed outputs from claimed mastery. Include available lessons, one evidence-based improvement and up to three proposed priorities. With sparse records say what is unknown. Avoid unsupported percentages and productivity scores.
4. Use `templates/week.md` and `reports/weekly/YYYY-Www.md` (ISO week-year), or `reports/weekly/start-date_to_end-date.md` for custom ranges. Update the same report, keeping user notes. Validate dates, counts, evidence and proposed next actions. Leave tasks unchanged.

## Validation and recovery

Recount distinct completed IDs through the cutoff. Preserve notes and report conflicting dates without changing task records.

Inspect current state before retrying. Revalidate after each safe, reversible correction (at most three rounds). Stop on denied access, uncertain side effects or unresolved conflicts. Report remaining gaps.
