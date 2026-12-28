# Validate skills

[Validate skills](validate-skills.yml) runs on every push and pull request. Its single
`validate` job runs on `ubuntu-latest` with a five-minute timeout and read-only
access to repository contents.

GitHub runs the three v6 actions on Node.js 24. The `node-version` input to
`actions/setup-node` selects Node.js 22.22.0 for the project's npm and CLI
commands. If GitHub warns about a deprecated action runtime, check the
`uses` versions of the actions named in the warning.

## What the job checks

| Step | What it verifies |
| --- | --- |
| `npm --prefix prompts test` | TypeScript type checking and Node.js tests for the prompt tooling |
| `node prompts/cli.mts check` | Task records in the backlog and completed files, including duplicate IDs |
| `python -B tests/skill_routes.py` | Skill metadata, required sections, references, routing rules and coverage of [trigger cases](../../docs/skill-triggers.md) |
| `python -B -m unittest discover -s tests` | Project summary and skill routing tests |
| `python -B -m unittest discover -s .agents/skills/skill-baseline/tests` | Skill baseline, metrics and recording tests |

The routing check is static. A passing run leaves actual Codex skill selection
unverified. See the [skill lifecycle](../../docs/skill-lifecycle.md) for behavioral trials.

## Run locally

Start at the repository root with Node.js 22.22.0, npm and Python 3.13.
If you already have a Python 3.13 virtual environment in `.venv`, skip its
creation. The npm install step replaces `prompts/node_modules`.

```sh
python3.13 -m venv .venv
```

Run the same steps in CI order. The chain stops at the first failure.

```sh
npm --prefix prompts ci --ignore-scripts --no-audit --no-fund &&
npm --prefix prompts test &&
node prompts/cli.mts check &&
.venv/bin/python -m pip install -r requirements-dev.txt &&
.venv/bin/python -B tests/skill_routes.py &&
.venv/bin/python -B -m unittest discover -s tests &&
.venv/bin/python -B -m unittest discover -s .agents/skills/skill-baseline/tests
```

## Diagnose a failure

Open the failed run under **Actions → Validate skills → validate** and expand
the first failed step. Reproduce it locally with the matching command above.

- For a duplicate task ID, search both `tasks/backlog.md` and `tasks/completed.md`.
  Each ID should have one authoritative row across the two files.
- For `Check skill inventory`, compare the skill directories containing
  `SKILL.md` with `BOUNDARIES` in [skill_routes.py](../../tests/skill_routes.py).
- If Python cannot import `yaml`, run the pip step with the same virtual
  environment used for the tests.
