# Task format

Use one Markdown list item per record. Omit empty optional fields.

`- [ ] T001 | Write a Dockerfile | P2 | open | created 2026-12-21 | scheduled 2026-12-22 | due 2026-12-24 | goal G001 | estimate 30m`

- Required fields, in order, are checkbox, permanent ID, title, priority, state and creation date. Replace pipes inside titles with a dash.
- Use P1 (urgent), P2 (normal default), P3 (low). Active states are `open`, `doing` and `blocked`. Add a reason for a blocker when known.
- `scheduled` is the intended work date. `due` is a deadline. Optional `goal`, `estimate` and `plan` fields connect tasks to context. Keep any user notes with the row.
- On completion move the record to `tasks/completed.md` with `[x]`, `done` and `completed YYYY-MM-DD`. Keep original metadata.
- Give each subtask its own permanent ID and add `parent T001` using the actual parent ID. Keep the link when either record moves.

`- [x] T001 | Write a Dockerfile | P2 | done | created 2026-12-21 | scheduled 2026-12-22 | due 2026-12-24 | goal G001 | estimate 30m | completed 2026-12-22`
