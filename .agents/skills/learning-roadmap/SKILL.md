---
name: learning-roadmap
description: Build or check a personalized study plan with sequenced practice and progress tracking. Use for time-boxed learning plans or progress checks against a roadmap. Use research-topic for a sourced explanation alone and task-management for edits to individual tasks.
---

# Plan learning

Input is a topic or goal with optional level, duration, start date and daily capacity. Output is `knowledge/<topic>-roadmap.md` and linked tasks for a saved plan.

1. Read relevant goals, level, preferences, matching notes and any existing plan. Respect stated limits. If missing, label assumptions such as beginner level, seven days starting today and 20 minutes per day. For a repeat, retain the existing start and scope unless changed.
2. Use `templates/roadmap.md`. Sequence small exercises toward a demonstrable outcome. Give each day a date, action and observable check. Recommend relevant local material or verified primary resources. If offline, mark gaps and use local exercises.
3. For a saved plan, follow `.agents/skills/task-management/SKILL.md` to create or reuse one task per step. Use scheduled dates, a `plan` field with the roadmap filename, and a goal ID only when relevant. Match existing step IDs before creating tasks. Preserve completed work when revising. For a proposal only, omit IDs and writes.
4. Compute progress from linked completed IDs over unique planned IDs. For a status question, report the current fraction and missing records without editing. On a saved update date the snapshot. Verify day count, dates, links and one matching task per saved step. Flag scheduling conflicts.
