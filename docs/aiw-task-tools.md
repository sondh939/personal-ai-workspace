# Task tools

The host binds a project root and permissions in the [executor](../prompts/tools/executor.mts). The [registry](../prompts/tools/registry.mts) compiles input and result schemas with Ajv and rejects duplicate names. The read tools use the same [index](../prompts/tasks.mts) as the manual validator. Errors omit paths and task contents.

| Tool | Permission | Contract |
| --- | --- | --- |
| get_task_status | read | One [canonical ID](../prompts/tools/schemas/get_task_status.v1.json). Return ID and state. |
| list_tasks | read | One state, zero-based offset, limit 1–50. Return ID and state in numeric order. |
| create_task | preview | Title and priority. Prepare one new open task using the local date and next ID. Return the proposed batch for review. |

The [loop](../prompts/agent/loop.mts) accepts a host and client. It limits calls and elapsed time, checks unique call IDs and allows batches only for independent reads. A client must honor cancellation. Synchronous local reads can finish before another starts. The offline test uses asynchronous handlers to prove reversed completion and a failed read do not mix results.

Keep apply outside the loop. On an explicit request for the reviewed change, preview the exact batch again, check both lists and apply with the [manual validator](prompt-engineering.md#worked-review-of-task-management). Reject changed IDs or replay. Existing Codex proposal routes remain unchanged.

## Active title matching (Level 1)

`create_task` compares titles while scanning for the next ID. It applies Unicode NFC, trims and collapses whitespace, and lowercases the comparison key. Priority is ignored. Accents and punctuation remain significant. An existing `open`, `doing` or `blocked` match returns `{"id":"<call ID>","error":"duplicate_active_title"}` without generating a proposal. Report the conflict and stop retrying. No extra lookup or model call is needed. Completed tasks can recur.

Preview and apply check the final batch again. Each new plain row (no fields after the creation date) must have a distinct title among all active rows, including rows with metadata. This allows completing an old task and adding its next occurrence together. Manual additions with extra fields, edits and historical duplicates do not trigger this rule on their own. Existing ID and replay checks still apply.

## Live synthetic trial

The optional [Codex adapter](../prompts/agent/codex.mts) uses the experimental app-server protocol. It requires a compatible authenticated Codex CLI, network access and writable Codex runtime storage. It creates a temporary task list and an empty client directory. It checks the isolated dynamic tools flag before asking a fixed question. No project task data is supplied. Calls may consume model usage. Do not include this trial in offline CI.

```sh
node prompts/aiw.mts tool-demo codex auto open status
node prompts/aiw.mts tool-demo codex auto doing status
node prompts/aiw.mts tool-demo codex auto open batch
node prompts/aiw.mts tool-demo codex none open status
```

On 2026-12-30, Codex CLI 0.180.0-alpha.5.1 with gpt-6.3-astra returned open and doing respectively for T013, with one correlated result each. The batch trial returned open with two correlated results. A follow-up trial held the first request for up to 250 ms. The peak number of outstanding RPCs was one. This run showed sequential delivery. Overlapping live calls remain unverified. The none trial returned unknown with zero calls. The adapter checks each JSON-RPC request ID and tool call ID and compares the final answer to the fixture.

The installed protocol exposes dynamicTools and item/tool/call. Auto leaves selection to the model. None withholds definitions. Required and named choices are rejected before startup. The inspected function specification exposes no strict argument flag. Local validation runs on every call. The adapter stops on a rejected request, disconnection, unsuccessful turn, timeout, invalid correlation or unsupported answer. The demo uses a five-call budget and 90-second deadline.

Run `npm --prefix prompts test` for [scripted tests](../prompts/tools.test.mts). To roll back, remove the tool-demo branch and help entry from the CLI and retain the manual validator and task files.
