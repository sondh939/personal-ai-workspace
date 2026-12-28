# AIW phase 2 CLI

2026-12-28 · T009–T012, T042–T044

## Run locally

Use Node.js 22.18+ with TypeScript stripping enabled, npm and Git. Start in the toolkit checkout. The existing [prompt package](../prompts/package.json) owns the executable and dependencies.

```sh
npm --prefix prompts ci --ignore-scripts --no-audit --no-fund
node prompts/aiw.mts --help
npm --prefix prompts test
```

For a development link, run the following once in a shell where the npm global bin directory is on PATH. This creates a link in the current npm prefix. Keep the checkout in place while using the link.

```sh
(cd prompts && npm link --offline --ignore-scripts --no-audit --no-fund)
```

Alternatively invoke `node "$TOOLKIT/prompts/aiw.mts"` with an absolute TOOLKIT path. From a project directory, try the following.

```sh
aiw tools
aiw skills
aiw setup
aiw init
aiw status
aiw projects
aiw doctor
```

Commands print JSON except help. A failed check exits nonzero. Doctor returns its findings on stdout. Other command errors go to stderr.

## Setup and discovery

By default, `aiw tools` lists only available clients and their detected sources. `aiw skills` lists only available entries and hides empty directories. Both return `[]` when nothing qualifies. Use `aiw tools --all` or `aiw skills --all` to diagnose missing or unverified candidates. Doctor retains the full inventory.

- Use plain `aiw setup` for manual mode, including when no CLI is installed. To select clients on first setup, use e.g. `aiw setup --tools codex` or `aiw setup --tools codex,claude` after checking the available IDs. Selection records a preference. Adapter invocation belongs to phase 3.
- State lives in `~/.aiw`. Set AIW_HOME to an absolute directory outside the project to isolate a trial. New configuration uses external storage, an empty adapter list unless selected, and tracking off. Setup preserves an existing config byte for byte, even if validation fails. Change existing preferences in `config.json` and run doctor. No client settings, task files or project instructions are edited.
- Tools reports each source independently. Setup and doctor use the same selection rule. A regular executable on PATH takes precedence over a compatible bundled Codex executable. Either makes the client available. An installation alone or an inconclusive check yields unverified. Missing means no candidate was found in the supported locations.
- Skills scans the user and project roots listed in [discovery](../prompts/aiw/discovery.mts), including the system skill folder. A readable directory can be empty. For individual skills, available means a regular SKILL.md up to 256 KiB with a matching plain name and description in the header. Missing means an absent file. Links, unreadable files and unrecognized metadata are unverified. A full YAML validation or a routing trial needs separate evidence.
- Doctor rescans both inventories. It checks storage access, configuration, registry consistency, active locks, selected executables and toolkit assets. Missing optional tools and skill folders are informational. Tracking needs a future database adapter. No network calls are made.

### Tool sources

Run `node prompts/aiw.mts tools` in the checkout. For example, when the VS Code extension supplies Codex and the terminal has no codex command, the Codex entry includes these fields.

```json
{
  "id": "codex",
  "status": "available",
  "sources": {
    "vscode": "installed",
    "bundledCli": "available"
  },
  "invocation": "unverified"
}
```

The selected executable appears in `path` when available. If the extension added its bin directory to PATH, both CLI sources can point to the same file.

- `cli` checks executables on the current PATH.
- `vscode` checks Codex, Claude Code, Copilot, Copilot Chat and Gemini Code Assist under `~/.vscode/extensions`. The scanner uses extensions.json when present, falls back to directory names when absent and verifies publisher, name and version in package.json. Ambiguous Codex versions remain unverified. Custom extension roots and remote hosts are outside this scan.
- `bundledCli` checks the Codex extension's platform and architecture specific binary. An extension can be installed without a usable executable.
- `desktop` checks known macOS application bundles under ~/Applications and /Applications for Contents/Info.plist.

Discovery reads metadata without launching clients. The invocation field remains unverified because these checks cannot establish activation, authentication or successful requests.

## Project identity

The [registry](../prompts/aiw/state.mts) keeps a random project ID, canonical source root, tracking consent and a local directory identity in `projects.json`. The ID stays independent of the repository name, branch and remote. Writes use an exclusive lock and replace the registry via a temporary file. If an interrupted run leaves a lock, check the writer PID and reconcile the registry before clearing a stale lock.

| Situation | Behavior |
| --- | --- |
| Monorepo | The nearest ancestor with a .git directory or file owns the project. Packages share its ID. A nested repository has its own root. |
| Linked worktree | Each checkout has a distinct root and ID. Switching a branch in place keeps the ID. |
| Plain directory | The current physical directory is the root. Run from that directory on each visit. |
| Two clones with the same name | Each physical directory gets a distinct ID. |
| Same filesystem rename | Status reports moved. Run init at the new location to persist the new path. A reused old path is blocked until the original registration is reconciled. |
| Move that changes filesystem identity | Before a new init, find the missing ID using projects. Check that the original path is gone and run `aiw init --relocate ID` in the verified destination. A live source or conflicting destination fails. |

Automatic matching uses device, inode and directory birth time. This is local filesystem evidence. It cannot reliably identify a copied tree, an inode recycled without birth time, or a new checkout created inside the same physical directory. Check the registration after restoring a backup or remounting storage. Use trusted local roots.

## Prompt checks

[Route references](../prompts/routes.json) bind supported versions to templates and schemas. Doctor loads both routes, checks the Markdown templates and compiles the response schemas. Render requires the input variables and appends a single JSON object. Braces, quotes and newlines remain data. Try this without setup or a client.

```sh
aiw render evidence <<'JSON'
{"context":"Literal {{request}} and \"quotes\".","request":"Which placeholder appears?"}
JSON
```

The task route also requires an ISO date. Rendering prints the prompt locally and includes the supplied text. Use synthetic examples for shared output.

## Verification

The [CLI suite](../prompts/aiw.test.mts) uses disposable state and an offline npm prefix. It covers the linked command from a different working directory, an empty PATH, repeated setup and init, malformed state, lock and permission checks, discovery changes, real Git repositories and a linked worktree, explicit relocation, prompt input handling and missing toolkit assets. The relocation test substitutes a different directory on the same volume. A physical cross-volume move remains untested.

Local discovery found Codex and Claude executables, nine project definitions and seven user definitions (six available, one unverified). A linked trial selected Codex in temporary state and left the target directory empty. No AI client was invoked by the CLI. A standalone package installation is a phase 8 check.
