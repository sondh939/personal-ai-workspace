# Manual trial without an AI client

2026-12-29 · T045 · Parent T016

The [phase 2 CLI](aiw-phase-2.md) and [task example](prompt-engineering.md#worked-review-of-task-management) work together. The task checker uses the current directory for records. Keep the script path absolute and stay in the sample directory for every operation.

## Run by hand

Start at the toolkit root with Node.js 22.18+ and the existing prompt dependencies. Run this POSIX shell example as a single block. It creates an empty sample and keeps the proposal and AIW state outside it. The subshell restores your original directory and environment on exit. The sample stays in the printed temporary directory for inspection.

```sh
(
  set -eu
  TOOLKIT=$(pwd -P)
  NODE=$(command -v node)
  test -x "$NODE"
  test -f "$TOOLKIT/prompts/cli.mts"
  trial=$(mktemp -d)
  printf 'Trial directory %s\n' "$trial"
  mkdir "$trial/project" "$trial/home" "$trial/bin"
  export HOME="$trial/home" AIW_HOME="$trial/state" PATH="$trial/bin"
  cd "$trial/project"
  aiw_local() { "$NODE" "$TOOLKIT/prompts/aiw.mts" "$@"; }
  task_local() { "$NODE" "$TOOLKIT/prompts/cli.mts" "$@"; }
  aiw_local tools
  aiw_local setup
  aiw_local init
  aiw_local status
  aiw_local doctor > "$trial/doctor.json"
  task_local check
  printf '%s\n' '{"status":"ok","changes":[{"before":null,"after":"- [ ] T001 | Review notes | P2 | open | created 2026-12-28"}]}' > "$trial/proposal.json"
  task_local preview < "$trial/proposal.json"
  test ! -e tasks
  task_local apply < "$trial/proposal.json"
  task_local check
  while IFS= read -r line; do printf '%s\n' "$line"; done < tasks/backlog.md
)
```

Expect an empty client list, an initial count of zero and a final count of one. For a real project, keep your own environment and work from its root. Read both lists before preparing the JSON. Use the next free sequential ID. Review the proposal and preview before a separately authorized apply. Stop if validation fails. The sample ID and date belong only to this trial.

## Repeat the trial

Start in the toolkit checkout with Node.js 22.18+ and the existing prompt dependencies. This test uses a temporary home, an empty PATH directory and a separate project. No installation, link or account is needed.

```sh
node --test --test-name-pattern='manual task example' prompts/aiw.test.mts
```

The [test](../prompts/aiw.test.mts) passes JSON over stdin and removes its temporary files afterwards. For an equivalent manual run, set TOOLKIT to the absolute checkout path and PROPOSAL to an absolute file path outside the sample.

1. Check that tools and skills each return an empty list. Run setup with no selection, then init, status and doctor. Confirm the project ID matches, adapters are empty and tracking is off.
2. Check both task lists. In the empty sample, missing files count as empty lists. Render the example locally with `node "$TOOLKIT/prompts/aiw.mts" render task`. Rendering is optional and produces instructions only.
3. Read the [task format](../templates/task.md) and prepare the proposed Markdown row by hand. Use the JSON example in the worked review, including its fixed date. Save it at `"$PROPOSAL"`.
4. From the sample root, run `node "$TOOLKIT/prompts/cli.mts" preview < "$PROPOSAL"`. Check that the count is one and no file was created. Review the exact row before applying.
5. For the authorized sample only, repeat with `apply` and identical input. Inspect `tasks/backlog.md` and run `node "$TOOLKIT/prompts/cli.mts" check`.

## Observed result

The count went from zero to one. The only task was T001, Review notes, P2, open, created 2026-12-28. An abstention produced no files. Reapplying the creation failed and preserved the backlog byte for byte. The completed list stayed absent. The trial measured executable availability in the isolated environment. No client was invoked. Cross-adapter skill collisions remain outside this trial.
