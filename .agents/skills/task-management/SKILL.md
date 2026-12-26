---
name: task-management
description: Create, prioritize, reschedule, list, block or complete personal backlog tasks. Use for thêm việc, đổi ưu tiên, đánh dấu xong or task status, including tasks from a learning plan.
---

# Manage tasks

Input is an action with an ID or a title, plus optional dates, priority, goal and effort. Work from the workspace root.

1. Read `templates/task.md` and the relevant rows in both task files. For new work, find the highest numeric T ID across both, increment it and pad to at least three digits. For batches allocate sequentially. Never renumber.
2. Match by ID first, otherwise by unambiguous title and context. Ask about multiple plausible matches before writing. Repeated creation of the same task for the same occurrence reuses its ID. A clearly separate occurrence gets a new ID.
3. For "tomorrow" or "ngày mai" set scheduled. For "by" or "hạn" set due. If no date was given, leave it unscheduled. Add or update just the matching row in `tasks/backlog.md`. For a query, return matching rows without editing.
4. On explicit completion move the row to `tasks/completed.md`, using the reported completion date or today. An already completed ID stays unchanged on a repeat. If present in today's focus, annotate its reference as finished. For rescheduled or blocked focus items update the plan reference accordingly.
5. If the same ID occurs in both files, compare the records and flag any conflict before mutation. Verify each affected ID occurs once across the two lists, with consistent state, checkbox and dates. Return ID, outcome and changed paths.
