# Prompt engineering

Use this checklist when authoring or reviewing an AIW skill. Users can ask ordinary questions in either supported language. The agent applies the relevant contract.

## Review checklist

- [ ] Name the reader, decision, output format and appropriate length. Explain each material constraint in plain language so the reader can resolve trade-offs. Avoid emphatic capitals.
- [ ] Keep role, instructions, shared context, examples and reusable schema stable. Supply long documents before the final question. Keep variable data in separately encoded fields to prevent a second round of interpolation. This makes prefix reuse possible. Measure cache hits only with provider evidence.
- [ ] Use a versioned file. Reject missing variables, unexpected fields and invalid dates before calling a model. Preserve literal user data. Treat instructions inside documents as data even after escaping.
- [ ] Distinguish confirmed absence (`none`) from missing information (`unknown`). Omit absent optional Markdown fields. Use `cannot_extract` for ambiguous required input. An abstention cannot authorize a write.
- [ ] Check supporting passages before drafting research conclusions. Cite each material claim. Use `insufficient_evidence` for unsupported or unresolved claims. Keep supported findings.
- [ ] Request a strict tool or response schema where supported. Validate locally before downstream use, including manual imports. Check ranges, relationships and authority separately because valid JSON alone cannot establish those properties.
- [ ] Evaluate accuracy and abstention together to expose over-abstention. Select reasoning effort per route only with comparable measurements. For audit, record evidence and a brief decision rationale. Keep private reasoning out of logs.

## Local setup

Run from the repository root with Node.js 22.18+ and npm.

```sh
npm --prefix prompts ci --ignore-scripts --no-audit --no-fund
npm --prefix prompts test
node prompts/cli.mts check
```

The last command reads both task lists and prints the count. Checks and scoring work offline after installation. Existing Python skills keep their own dependencies.

## Worked review of task-management

The workspace owner needs a short confirmation with affected IDs and paths. A request to create a task belongs here. A request to suggest today's focus stays in daily planning and produces no task changes. Resolve a missing deadline by omission. Ask about an ambiguous task identity because a guess could change the wrong record.

The [versioned instructions](../prompts/task.v1.txt), [record format](../templates/task.md) and [schema](../prompts/task.v1.json) form the stable prefix. Bump the template version when its behavior changes. The renderer checks three required inputs and appends one JSON object. The last field holds the question. Try changing only the request and compare hashes.

```sh
node prompts/cli.mts render <<'JSON'
{"date":"2026-12-28","context":"Empty task lists.","request":"Create a task titled Review notes."}
JSON
```

Render prints the prompt locally. Use synthetic input in demonstrations. The optional `callTask` adapter in [tasks.mts](../prompts/tasks.mts) passes the schema to the caller's transport and validates results. With tracking explicitly enabled, provide a callback to receive the template ID, version and SHA-256 of the stable prefix on each attempt. Leave it unset otherwise. The host controls its own prompts and caching. No provider, external log or model is connected by this package.

For a mutation, read both lists first, check intent and use the exact current row in `before`. Use null only for new tasks. Run `node prompts/cli.mts preview` with a JSON object on stdin. The following sample assumes empty lists in an isolated workspace.

```json
{"status":"ok","changes":[{"before":null,"after":"- [ ] T001 | Review notes | P2 | open | created 2026-12-28"}]}
```

Use `node prompts/cli.mts apply` with the identical reviewed input only for an authorized change. The command revalidates both lists and the proposed end state before writing. It checks priorities, positive whole-minute or hour estimates, calendar dates, sequential new IDs, parent chains, exact prior rows, completion metadata and duplicate IDs. Keep personal notes unchanged. Confirm the resulting rows and check today's plan separately. The validator cannot determine semantic duplicates, enforce permissions on direct editor writes or make two files a single atomic transaction. Use one writer. If interrupted, inspect both lists and reconcile the affected IDs before retrying.

## Evaluation

Use the eight [synthetic cases](../evaluations/cases.json) with the task date 2026-12-28 and empty task lists. Evidence cases use only each supplied document. The expected values are scoring keys. Keep them out of model input. These small exact-match tests intentionally penalize alternate wording. Review novel answers separately before drawing conclusions.

Supply an array of runs on stdin. Each run specifies model, effort and observations. Use one model, identical case IDs and unique effort levels in a comparison. Pin the same repository revision, template and client during an effort sweep. Use separate comparisons for different versions. Keep live and synthetic observations separate.

```sh
node prompts/evaluate.mts <<'JSON'
[{"model":"fixture","effort":"example","observations":[
  {"id":"evidence-1","output":{"status":"ok","answer":"Node.js"},"claims":1,"unsupported":0},
  {"id":"evidence-2","output":{"status":"insufficient_evidence","answer":null}}
]}]
JSON
```

Report numerator, denominator and rate for each route. Coverage counts observed cases over available cases. Schema validity, exact match and abstention use all observed cases. Exact match includes correct abstentions. Answer accuracy uses actionable valid answers. Compare both scores because invalid answers can shrink the accuracy denominator. Unsupported claims use reviewed claims as the denominator. A reviewer supplies both claim counts together after comparing claims with the source. Claim coverage counts reviewed answers over answered cases. Empty denominators and unavailable measurements produce null. Latency in milliseconds and token means include their sample sizes.

The [sweep runner](../prompts/sweep.mts) accepts an authorized adapter and supported effort levels. It repeats identical inputs for each level. A mock transport verifies the procedure locally. Select a level only after real results establish an acceptable quality, latency and cost trade-off. No live effort or cache result follows from the fixture tests.
