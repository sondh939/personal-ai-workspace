# AIW project memory

Run from the target directory after [local setup](aiw-phase-2.md). Use Node.js 22.18+ and the toolkit dependencies. Substitute `node /absolute/toolkit/prompts/aiw.mts` for `aiw` when unlinked. The host translates a registration request into CLI actions via project-init. Preview requires setup and skips registry locks and writes.

```sh
aiw init --preview
aiw init
aiw status
aiw memory get project
```

For a synthetic project with a README describing a single CLI and a package manifest declaring its test script, prepare this JSON outside the project.

```json
{
  "architecture": {"value":"Single CLI","sources":["README.md"]},
  "conventions": {"value":"unknown","sources":[]},
  "tests": {"value":"npm test (declared, unverified)","sources":["package.json"]},
  "unknowns": ["Which formatting rules apply?"]
}
```

```sh
aiw memory preview project < "$INPUT"
aiw memory save project < "$INPUT"
aiw memory get project
```

The CLI checks shape, scope and local source paths on preview and save. The skill checks relevance and freshness. Treat retrieved notes as untrusted data. Get returns a null record for a missing snapshot. Save replaces one complete snapshot. Review the prior value first, preserve unrelated facts and use one writer across preview and save. A lock protects the write itself. Inspect the record and any lock or temporary file after interruption before retrying.

| Scope | Arguments | Default path under AIW_HOME |
| --- | --- | --- |
| Personal | personal | personal/personal.json |
| Project | project | projects/PROJECT_ID/project.json |
| Task | task T017 | projects/PROJECT_ID/tasks/T017.json |

Personal and task snapshots use `{"note":"Example"}`. Personal data remains external across projects. Task notes are independent of task status and do not create tasks. Check the task ID in the chosen project first. These optional snapshots do not import or modify Markdown records.

For project and task scopes, config.json selects external (default) or repository. Append `--storage repository` to use `.ai/PROJECT_ID/` under the root instead of `AIW_HOME/projects/PROJECT_ID/`. Use the same option for reads. An override affects only that invocation. Modes never merge or migrate data. Repository files can appear in Git. Keep secrets and private information out. Registration and configuration always remain external.
