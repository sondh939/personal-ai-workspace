# Skill changelog

## Unreleased — 2026-12-30

- Project-research and implementation-planning 0.1.0 add [research and planning](docs/aiw-planning.md). Task-management 1.2.0 adds optional prerequisites and acceptance criteria to linked technical tasks. No migration required. Disable the opt-in tool demo and revert these skills, routes and validator additions to 87fa2d1 to roll back. Preserve existing tasks, plans and unrelated Phase 4 changes.
- Daily-planning 0.2.0 reads the optional [AIW verification register](docs/aiw-verification.md) and surfaces relevant checks during planning. No migration or routing change. Restore 0.1.0 from d6b7a89 to disable reminders while preserving the register.

- Project-init and project-context 0.1.0 add registration previews and [scoped memory](docs/aiw-memory.md). Existing registries need no migration. To roll back, revert these routes, skills and CLI changes together to the implementation at d6b7a89. Preserve user records and snapshots.

## Unreleased — 2026-12-28

- Task-management 1.1.0 resolves checker and template paths from the toolkit while keeping task data in the selected project. Existing local calls remain valid. Restore the skill and checker together from `aea9d2b` for rollback. Routing is unchanged.
- Task-management 1.0.0 validates proposed task batches before writing. Existing Markdown stays in place. Set up the [Node.js checker](docs/prompt-engineering.md) before mutations.
- Research-topic 0.2.0 marks unsupported conclusions. Skill-baseline 0.2.0 can score supplied prompt runs offline. Routing descriptions are unchanged.
- Roll back the instruction, checker and CI changes together to the 0.1.0 skill contracts at `a431069` if needed. Retain all personal records and later task history.

Initial internal version 0.1.0 for daily-planning, knowledge-management, learning-roadmap, memory-management, project-summary, research-topic, skill-baseline, task-management and weekly-review.

- Defined runtime scope, validation and bounded recovery for each skill. Aligned weekly reporting with the local observation cutoff.
- Added project summary regression tests, versioned routing comparisons and CI checks.
- Established [ownership, review and rollback](docs/skill-lifecycle.md). See [local evaluation](docs/evaluation.md#skill-lifecycle-checks). No published release or retired skill.
