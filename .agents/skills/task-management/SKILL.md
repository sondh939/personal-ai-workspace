---
name: task-management
description: Create, list, reschedule, reprioritize, block, estimate or complete personal backlog tasks, including learning tasks. Use for task status, adding work, changing a task priority or marking a task complete. Use daily-planning to choose today's focus and learning-roadmap to design a study plan.
metadata:
  owner: workspace-maintainer
  version: "0.1.0"
  status: active
---

# Manage tasks

Input is an action with an ID or a title, plus optional dates, priority, goal and effort. Work from the workspace root.

## Runtime and permissions

Read the task template and relevant task records. Write only `tasks/backlog.md`, `tasks/completed.md` and affected references in `tasks/today.md`. No network.

## Procedure

1. Read `templates/task.md` and the relevant rows in both task files. For new work, find the highest numeric T ID across both, increment it and pad to at least three digits. For batches allocate sequentially. Never renumber.
2. Match by ID first, otherwise by unambiguous title and context. Ask about multiple plausible matches before writing. Repeated creation of the same task for the same occurrence reuses its ID. A clearly separate occurrence gets a new ID.
3. In either language, use scheduled for a planned work date (e.g. "tomorrow") and due for a deadline (e.g. "by tomorrow"). If no date was given, leave it unscheduled. Add or update just the matching row in `tasks/backlog.md`. For a query, return matching rows without editing.
4. On explicit completion move the row to `tasks/completed.md`, using the reported completion date or today. An already completed ID stays unchanged on a repeat. If present in today's focus, annotate its reference as finished. For rescheduled or blocked focus items update the plan reference accordingly.
5. If the same ID occurs in both files, compare the records and flag any conflict before mutation. Verify each affected ID occurs once across the two lists, with consistent state, checkbox and dates. Return ID, outcome and changed paths.

## Validation and recovery

Prepare related edits together and check unique IDs before writing. After a partial move compare both lists and the plan with the original rows. Complete only verified missing edits. Stop on conflicting user changes.

Inspect current state before retrying. Revalidate after each safe, reversible correction (at most three rounds). Stop on denied access, uncertain side effects or unresolved conflicts. Report remaining gaps.
