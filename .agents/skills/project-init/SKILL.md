---
name: project-init
description: Register an existing local project with AIW or preview registration in English or Vietnamese. Use project-summary for read-only architecture questions and project-context for saving project facts.
metadata:
  owner: workspace-maintainer
  version: "0.1.0"
  status: active
---

# Register a project

## Runtime and permissions

Use Node.js 22.18+ and the toolkit dependencies. Run `aiw` or `node /absolute/toolkit/prompts/aiw.mts` from the requested directory. Read local paths, AIW configuration and registry only. Registration writes the external registry and its temporary files under AIW_HOME (default ~/.aiw). No network or project edits.

## Procedure

1. Resolve the user's target and check the root shown by `aiw init --preview`. Git subdirectories share the nearest Git root. Stop if the target is ambiguous. If setup is missing, explain the prerequisite. Never run setup in a preview.
2. For a preview, report the proposed action, root and existing ID if available. Stop without writing. For an explicit registration, run `aiw init` after checking the preview. A move requires confirming the intended identity from the request. For an explicitly identified relocation, append `--relocate ID` to both commands.
3. Match the returned ID and root with `aiw status` and require registered status. Report the ID, root and whether the registration was new, reused or moved.

## Validation and recovery

Stop on conflicting paths, locks, denied access or uncertain writes. Inspect status before retrying. Correct reversible errors for at most three rounds and recheck after each correction.
