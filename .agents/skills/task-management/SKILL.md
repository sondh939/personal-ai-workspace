---
name: task-management
description: Create, list, reschedule, reprioritize, block, estimate or complete personal backlog tasks, including learning tasks. Use for task status, adding work, changing a task priority or marking a task complete. Use daily-planning to choose today's focus and learning-roadmap to design a study plan.
metadata:
  owner: workspace-maintainer
  version: "1.2.0"
  status: active
---

# Manage tasks

Input is an action with an ID or a title, plus optional dates, priority, goal and effort. Work from the selected project root. Resolve TOOLKIT to the absolute checkout containing this skill (three levels above its directory). Read templates and prompts from TOOLKIT and task records from the project. In the personal workspace both roots coincide. Keep the same working directory for preview, apply and check to avoid targeting a different project.

## Runtime and permissions

Read the task template and relevant task records. For mutations use the local Node.js task checker in `prompts/` and its schema when available. It reads the two task lists and only writes them on explicit apply. Write only `tasks/backlog.md`, `tasks/completed.md` and affected references in `tasks/today.md`. No network.

## Procedure

1. Read `$TOOLKIT/templates/task.md` and the relevant rows in both task files. For new work, find the highest numeric T ID across both, increment it and pad to at least three digits. For batches allocate sequentially. Never renumber.
2. Match by ID first, otherwise by unambiguous title and context. Ask about multiple plausible matches before writing. Repeated creation of the same task for the same occurrence reuses its ID. A clearly separate occurrence gets a new ID.
3. In either language, use scheduled for a planned work date (e.g. "tomorrow") and due for a deadline (e.g. "by tomorrow"). If no date was given, leave it unscheduled. Add or update just the matching row in `tasks/backlog.md`. For a query, return matching rows without editing.
4. On explicit completion move the row to `tasks/completed.md`, using the reported completion date or today. An already completed ID stays unchanged on a repeat. If present in today's focus, annotate its reference as finished. For rescheduled or blocked focus items update the plan reference accordingly.
5. If the same ID occurs in both files, compare the records and flag any conflict before mutation. Verify each affected ID occurs once across the two lists, with consistent state, checkbox and dates. Return ID, outcome and changed paths.

## Technical tasks

For a requested breakdown, link each row to the reviewed plan section with plan, add measurable acceptance and list prerequisite IDs in depends when needed. Verify each target and dependency before writing. Keep parent for hierarchy. Reuse exact plan links and IDs when resuming the [combined workflow](../../../workflows/research-and-plan.md). Its plan helper calls the same task validator for the full preview and each authorized addition. Preserve existing optional fields during unrelated edits.

Treat tool proposals as previews. Apply only the exact reviewed change on explicit user authorization outside the model loop. Reject stale IDs and replay.

## Validation and recovery

Prepare related edits together and check unique IDs before writing. Review the requested change against the exact source rows. For each authorized batch, pass one JSON object on stdin to `node "$TOOLKIT/prompts/cli.mts" preview` from the project root. Use the [task contract](../../../prompts/task.v1.json) with status `ok` and changes containing exact `before` and `after` Markdown rows. Use null for a new row's prior value. For missing required facts use `cannot_extract` with no changes and clarify. Omit unknown optional values.

After successful preview, apply the same reviewed input with `node "$TOOLKIT/prompts/cli.mts" apply` only on an explicit mutation request. Check the affected rows and `node "$TOOLKIT/prompts/cli.mts" check` afterwards. Handle today's references separately under step 4. Never bypass a failed check. If the checker is unavailable, keep read-only queries available and report the [local setup](../../../docs/prompt-engineering.md) needed for validated writes. Do not install dependencies during task management.

After a partial move compare both lists and the plan with the original rows. Complete only verified missing edits. Stop on conflicting user changes.

Inspect current state before retrying. Revalidate after each safe, reversible correction (at most three rounds). Stop on denied access, uncertain side effects or unresolved conflicts. Report remaining gaps.
