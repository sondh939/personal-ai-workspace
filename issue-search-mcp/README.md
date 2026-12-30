# Find an issue with the local MCP server

Imagine someone reports that login takes too long. You can use this demo to find the matching issue, check whether it is open and see what happens when an app asks for permission to read it.

The demo includes two [sample issues](fixtures/issues.json). You can run it without an AI account, API key or network connection once the dependencies are installed. Your workspace tasks stay untouched.

## 1. Start the server and find the login issue

Open the **personal-ai-workspace** folder in your editor. Open a terminal there. In VS Code, choose **Terminal → New Terminal**. Run these two lines in the same terminal on macOS or Linux.

```sh
cd issue-search-mcp
.venv/bin/python demo_host.py
```

This workspace already has the dependencies. If you see “No such file or directory”, see [Setup and troubleshooting](#setup-and-troubleshooting).

**One terminal is enough.** The second command starts the demo app, which starts the MCP server for you. There is no browser page or port to open. Keep this terminal in the same directory for the rest of the guide.

Look for these lines. You can skip the lines starting with `{"time"` for now. They record which actions were allowed or denied.

```text
search_issues {"issues": [{"id": "ISS-1", "title": "Login timeout", "state": "open"}]}
triage_issue "Summarize ISS-1 using issue://demo/ISS-1."
Read issue://demo/ISS-1? [y/N]
```

**The server is working if you see ISS-1.** The issue is still open. The next line is an instruction an AI could use to summarize it. This demo runs without a model, so you see the instruction itself.

At the question, type **y** and press **Enter**. You should see the issue followed by a blocked deletion.

```text
read_issue {"id": "ISS-1", "title": "Login timeout", "state": "open"}
delete_issue "Denied by host"
```

The app tries the deletion automatically to demonstrate its read-only rule. Nothing is deleted. When the shell prompt returns, the server has stopped. Run `.venv/bin/python demo_host.py` again to restart it. This time, press **Enter** without typing anything to decline the read.

## 2. Ask your own question

To find out whether the export bug is still open, run this in the same terminal.

```sh
.venv/bin/python demo_host.py search_issues --query export
```

Look for **ISS-2**, **Export failed**, **closed**. Each command starts a fresh server, performs the action and exits. Replace `export` with a word from a title. Try `LOGIN` to check that case does not matter, or `missing` to see an empty result.

To request the login record on its own, run the following command.

```sh
.venv/bin/python demo_host.py read_issue
```

This demo only offers ISS-1 for direct reading. Searching for ISS-2 does not change what the read command opens. Search and direct reading have separate rules, even though these sample records show the same fields in both views.

## 3. See what the server can access in this project

| What you want | Where to go |
| --- | --- |
| Find a sample bug such as ISS-1 | Use the demo. Its server reads [fixtures/issues.json](fixtures/issues.json) at startup. |
| Find a workspace task such as T066 | Open [completed tasks](../tasks/completed.md) or ask Codex to look up T066 in this workspace. Open work lives in the [backlog](../tasks/backlog.md). |
| Search real GitHub issues or use this server as a built-in Codex tool | These connections are outside the current demo. Running the command only connects the terminal app to its own server. |

**Try the boundary yourself.** Run this command, then search for T066 in the completed tasks file linked above.

```sh
.venv/bin/python demo_host.py search_issues --query T066
```

The demo returns `{"issues": []}` even though T066 exists in this repository. The server searches sample titles only. Keeping its code inside the project does not automatically include project files in search results.

You can also ask Codex from the workspace root to run the demo for you. For example, “Run the Issue Search MCP demo from the terminal, search for export and tell me the issue status.” Codex can run the same command you just tried. This does not register a permanent MCP connection.

## 4. Understand what happened

When you type a command, [the terminal app](demo_host.py) acts as the **host**. It handles your choices and starts [the server](server.py). A **client** inside the app asks the server what it offers. That is why the first line lists three things.

| What you saw | What it does |
| --- | --- |
| Tool · `search_issues` | Runs a search using your words. |
| Resource · `issue://demo/ISS-1` | Identifies a record the app can ask to read. |
| Prompt · `triage_issue` | Returns a reusable instruction for summarizing that record. |

The client and server exchange messages through the child process’s input and output. This connection is called **stdio**. The app closes it when the command ends.

**Who decides what is allowed?** The host can stop a request before sending it, as you saw with deletion. The server also checks the caller’s permissions. Try searching with a role that can only get prompts.

```sh
.venv/bin/python demo_host.py search_issues --role prompt
```

You should see `-32003 Forbidden`. Here the request reached the server and the server refused it. Remove `--role prompt` to search again with the default reader role.

## Setup and troubleshooting

- **The first cd failed.** Run `pwd`. If it ends in `issue-search-mcp`, skip the cd step. Otherwise open a terminal at the repository root.
- **The Python executable is missing.** From inside `issue-search-mcp`, use Python 3.13 to run the setup below. Installation needs network access.
- **You started server.py and nothing appeared.** Press Control+C. The server waits for messages from a client. Start `demo_host.py` instead so the app handles the conversation.

### Set up a fresh checkout

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python demo_host.py
```

For protocol details, permissions, HTTP experiments and the 12 test results, see the [technical reference](REFERENCE.md).
