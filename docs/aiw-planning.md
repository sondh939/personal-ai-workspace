# Project research and planning

Use [research and plan](../workflows/research-and-plan.md) with Node.js 22.18+ and the [toolkit dependencies](prompt-engineering.md#local-setup). Run in the intended project root. Keep TOOLKIT set to the absolute toolkit directory and INPUT set to a reviewed JSON file outside the project.

## Query guard

Select independently public topics in the host before processing local evidence. Supply those terms as separate literal arguments. Send only the exact validated output to web search. Never populate the allowlist from the search proposal or repository. If validation fails, stop the search. The helper performs no network requests and cannot determine whether host-approved terms are confidential.

```sh
printf '%s' 'Node.js test runner node --test' | node "$TOOLKIT/prompts/plan.mts" query 'Node.js test runner node --test'
```

## Review and resume

Use the [v1 fixture](../prompts/fixtures/plan.v1.json) for the input shape. It cites the [Node CLI documentation](https://nodejs.org/api/cli.html#--test) and a synthetic package.json. The fixture assumes a new task list and a third line containing node --test. Use actual local evidence for real work. Check source relevance and public passages before accepting status ok. The helper checks the local excerpt and citation format. It cannot verify the meaning of the evidence. Keep the single local and public finding focused on one decision. Use a standalone brief when more sources are needed.

Use a stable English slug, local ISO date and first available task ID. Options and step references are one-based. Dependencies point to earlier steps. Omit no required fields. An empty dependency list means no prerequisites. Preserve the reviewed input for recovery.

```sh
node "$TOOLKIT/prompts/plan.mts" preview < "$INPUT"
```

After review and authorization for the linked documents and tasks, run the following commands.

```sh
node "$TOOLKIT/prompts/plan.mts" apply < "$INPUT" &&
node "$TOOLKIT/prompts/cli.mts" check
```

The helper compares the resume fingerprint, generated documents, source content and task rows before writing. Use one writer. Each addition passes the task validator. Files are created exclusively. A crash can leave a partial set. Preview again with the original input and inspect the pending list. Reconcile divergent files manually. A completed or edited task is a conflict during replay. Keep all source changes outside this workflow.

[Offline tests](../prompts/planning.test.mts) compare full fixture trees, check query isolation, interrupt after one task, resume and repeat. The [tool trial](aiw-task-tools.md) is separate.
