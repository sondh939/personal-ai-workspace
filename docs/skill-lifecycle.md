# Repository skill lifecycle

The repository owner acts as `workspace-maintainer` until ownership is reassigned. The owner reviews scope, test evidence, compatibility and migration notes. Keep draft work outside active discovery until ready for local use. Each installed skill declares a nonempty owner, a quoted numeric version and an active or deprecated status in its YAML metadata. Active means available locally. Publication is a separate decision.

## Change checklist

- [ ] Review the [prompt checklist](prompt-engineering.md) for changed instructions and machine-readable outputs. Run `npm --prefix prompts test` when changing the prompt contracts or their consumers.

- [ ] Define the intended request and one similar request that should take another route. Preserve bilingual matching and English instructions.
- [ ] Document inputs, procedure, output checks, necessary tools, read and write targets, and network use. The host controls permissions. Check scripts and dependencies before use. Use synthetic data for testing.
- [ ] Check the initial result. Correct only reversible issues and recheck each correction, up to three rounds per operation. Reconcile partial writes before continuing. A denied operation, conflicting data or uncertain side effect ends the affected operation.
- [ ] Update affected skill versions and the [changelog](../CHANGELOG.md). Use PATCH for compatible fixes, MINOR for compatible capabilities and MAJOR for incompatible changes to inputs, outputs or required permissions. Reset lower components on a bump.
- [ ] Run the local validator specified in AGENTS.md for each changed skill and the commands below. Check discovery in the target client. For routing changes, record [trigger observations](skill-triggers.md) with the same model and cases across versions.

```sh
.venv/bin/python -B tests/skill_routes.py &&
.venv/bin/python -B -m unittest discover -s tests &&
.venv/bin/python -B -m unittest discover -s .agents/skills/skill-baseline/tests
```

## Review and distribution

Use a pull request for shared releases. The [CI job](../.github/workflows/validate-skills.yml) runs the repository checks with development dependencies. Local Codex discovery and behavioral trials require separate evidence. Include changed versions, evaluation results, sample sizes, limitations and rollback target in the review. Record missing evidence explicitly. Keep personal records, raw sessions and credentials out of the release.

After review and explicit publication approval, tag each released skill at the reviewed commit using `skill/<name>/v<version>`. Distribute the repository revision including templates, workflows and linked skills. Verify discovery and a disposable smoke test in the receiving workspace. Keep credentials and host settings local.

## Deprecation and rollback

1. Mark a superseded skill deprecated. Name its replacement, migration steps and intended removal milestone in the changelog. Direct new requests to the replacement while preserving existing supported callers. Metadata alone cannot disable discovery.
2. Before retirement check references in workflows, instructions, tests and templates. Migrate callers, verify the replacement and obtain approval before removing the old directory from discovery. Preserve the last supported tag and migration history.
3. For a regression, locate the last verified revision and inspect intervening changes. Prepare a focused revert on a review branch including related contracts. Preserve user edits and personal records. Run the checklist again and release the correction under a fresh version. Never move an existing release tag.
