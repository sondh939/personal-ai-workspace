# Use AIW Tasks in Codex

Ask Codex about tasks in your [backlog](../tasks/backlog.md) and [completed list](../tasks/completed.md). The server can read tasks but cannot change them.

**Using this workspace?** Setup is complete. [Start with step 2](#2-start-the-server).

## 1. Set up once

On a new machine, open the **personal-ai-workspace** folder in your editor. Open a terminal in that folder, where you can see both `prompts` and `tasks`.

Check your Node.js version.

```sh
node -v
```

If the command is missing or the version is older than 22.18, install [Node.js](https://nodejs.org/en/download) first. Then install the project dependencies.

```sh
npm --prefix prompts ci --ignore-scripts --no-audit --no-fund
```

## 2. Start the server

**Codex starts the server for you.** Choose the way you normally open Codex.

- **Codex app or VS Code** — Open the `personal-ai-workspace` folder and start a new Codex chat in that project.
- **Terminal** — From the same folder, run `codex` to start a new session.

Codex uses the [configuration included in this project](../.codex/config.toml). You do not need to register the server, run a separate command or keep a second terminal open.

## 3. Ask Codex about a task

Paste this into **Codex chat**. You can also ask in Vietnamese.

> Use the aiw_tasks MCP server to check whether T070 is complete.

Expect **T070 is done**. To confirm Codex used the server, look for a `get_task_status` call under `aiw_tasks` in the chat activity.

Try two more questions.

- “Use aiw_tasks to show me which tasks are blocked.”
- “Use aiw_tasks to find completed tasks with ‘Issue Search MCP’ in the title. Show their IDs and titles.”

The server reads the latest task files each time. After a task changes, just ask again.

## If Codex cannot find the server

Open a terminal in `personal-ai-workspace` and run this quick test.

```sh
node prompts/check-task-mcp.mts T070
```

A successful check looks like this.

```text
Connected to AIW Tasks · get_task_status, list_tasks, search_tasks
T070 · done
```

The test starts its own server and stops it automatically. Returning to the terminal prompt is normal.

- **Test passed** — Check that Codex opened the correct folder as a trusted project. Start a new chat and retry step 3. If you use the CLI, `codex mcp list` should show `aiw_tasks` as enabled.
- **Test failed** — Check the installation in step 1. If T070 is missing from your copy, replace it with an ID from your backlog.
