---
name: implementation-planning
description: Turn verified project findings into a technical decision and staged implementation plan in English or Vietnamese. Route new investigations to project-research and task changes to task-management.
metadata:
  owner: workspace-maintainer
  version: "0.1.0"
  status: active
---

# Plan a technical change

## Runtime and permissions

Read the requested evidence, relevant local sources, prior decision and plan. No network. Write only requested decision.md and plan.md under reports/plans/<slug>/. Questions and previews are read-only. In the [combined workflow](../../../workflows/research-and-plan.md), return the proposal in memory. Leave writes to the workflow.

## Procedure

1. Confirm the decision owner, outcome and constraints. Verify the supplied brief against local evidence. Separate unknowns and assumptions. Stop if a material conclusion has insufficient_evidence.
2. Use the [decision template](../../../templates/technical-decision.md). Compare viable options against the same criteria. State trade-offs, the proposed selection, impact, tests, rollback trigger and recovery action. Preserve existing accepted decisions unless a change was requested.
3. Order bounded steps by prerequisite. Give each a testable outcome, affected area and validation method. Link to the decision and reuse assigned task IDs. Use step numbers before assignment. Keep task creation separate unless requested.
4. Report the chosen approach, risks and next verification. Stop before editing source, running migrations or deploying.

## Validation and recovery

Check links, dependency order, acceptance criteria, scope and rollback feasibility. Re-read saved files. Preserve user edits and resolve partial writes before retrying. Retry reversible corrections for at most three rounds. Stop on conflicts, denied access or uncertain effects.
