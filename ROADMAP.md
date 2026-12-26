# Implementation roadmap

Work in small, observable steps. Keep personal learning plans under `knowledge/`.

| Phase | Deliverable | Exit check | State |
| --- | --- | --- | --- |
| 1. Discovery | [Design and tool review](docs/decisions.md) | Inspect the empty repo, compare five skill sources and six MCP servers | Reviewed |
| 2. Foundation | Agent instructions, private files, templates and samples | Open a clean workspace and check Git exclusions | Done |
| 3. Skills | Seven targeted local skills | Validate metadata, ask Codex to enumerate skills, exercise triggers | Passed |
| 4. Workflows | Morning, research, day close and week close | Replay each with isolated sample data | Passed |
| 5. MCP | Decide whether a server earns its permissions | Inventory existing servers and document a read-only trial | Reviewed, connections deferred |
| 6. Optional delegation | Compare a solo run with independent agents | Inspect their outputs for agreement and side effects | Trial complete |
| 7. Evaluation | [Test notes](docs/evaluation.md) and [user guide](README.md) | Review duplicates, dates, empty inputs, privacy and links | MVP verified 2026-12-26 |

## After the MVP

- 2026-12-26 — Added [skill-baseline](.agents/skills/skill-baseline/SKILL.md) for on-demand usage, effort and verified pass rates. Codex discovered eight skills. [Synthetic checks](docs/evaluation.md#skill-baseline) passed. Live observations are still needed for a representative comparison.

## Later, only with evidence

- Try an external tool when a real workflow exposes a gap. Record auth, tool discovery and one result before adoption.
- Consider scheduling after repeated manual runs produce useful, stable results.
- Revisit the file model if concurrent writers or repeated lookup failures become a problem.
