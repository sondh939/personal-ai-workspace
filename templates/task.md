# Task format

Use one Markdown list item per record. Omit empty optional fields.

`- [ ] T001 | Write a Dockerfile | P2 | open | created 2026-12-21 | scheduled 2026-12-22 | due 2026-12-24 | goal G001 | estimate 30m`

- Required fields, in order, are checkbox, permanent ID, title, priority, state and creation date. Replace pipes inside titles with a dash.
- Use P1 (urgent), P2 (normal default), P3 (low). Active states are `open`, `doing` and `blocked`. Add a reason for a blocker when known.
- `scheduled` is the intended work date. `due` is a deadline. Optional `goal`, `estimate` and `plan` fields connect tasks to context. Keep any user notes with the row.
- For a technical breakdown add `plan reports/plans/runner-check/plan.md#t002` and `acceptance A fresh checkout passes the smoke test`. Use `depends T001,T003` for prerequisite IDs without spaces. Omit depends for independent tasks. Dependencies must exist and be acyclic. Keep parent for hierarchy. Existing plan-only rows remain valid.
- On completion move the record to `tasks/completed.md` with `[x]`, `done` and `completed YYYY-MM-DD`. Keep original metadata.
- Give each subtask its own permanent ID and add `parent T001` using the actual parent ID. Keep the link when either record moves.

`- [x] T001 | Write a Dockerfile | P2 | done | created 2026-12-21 | scheduled 2026-12-22 | due 2026-12-24 | goal G001 | estimate 30m | completed 2026-12-22`
