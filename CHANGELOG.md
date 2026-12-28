# Skill changelog

## Unreleased — 2026-12-28

- Task-management 1.1.0 resolves checker and template paths from the toolkit while keeping task data in the selected project. Existing local calls remain valid. Restore the skill and checker together from `aea9d2b` for rollback. Routing is unchanged.
- Task-management 1.0.0 validates proposed task batches before writing. Existing Markdown stays in place. Set up the [Node.js checker](docs/prompt-engineering.md) before mutations.
- Research-topic 0.2.0 marks unsupported conclusions. Skill-baseline 0.2.0 can score supplied prompt runs offline. Routing descriptions are unchanged.
- Roll back the instruction, checker and CI changes together to the 0.1.0 skill contracts at `a431069` if needed. Retain all personal records and later task history.

Initial internal version 0.1.0 for daily-planning, knowledge-management, learning-roadmap, memory-management, project-summary, research-topic, skill-baseline, task-management and weekly-review.

- Defined runtime scope, validation and bounded recovery for each skill. Aligned weekly reporting with the local observation cutoff.
- Added project summary regression tests, versioned routing comparisons and CI checks.
- Established [ownership, review and rollback](docs/skill-lifecycle.md). See [local evaluation](docs/evaluation.md#skill-lifecycle-checks). No published release or retired skill.
