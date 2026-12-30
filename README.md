# Personal AI Workspace

Open this folder in Codex and describe what you want to do in English or Vietnamese. Codex replies in Vietnamese. Your working data lives in local Markdown. Reading and planning need no database, API key or background service. Online research needs web access.

For validated task changes and local prompt evaluations, use Node.js 22.18+ and run `npm --prefix prompts ci --ignore-scripts --no-audit --no-fund` once from the project root. Check the lists with `node prompts/cli.mts check`. See the [prompt checklist and examples](docs/prompt-engineering.md).

For the [AIW CLI](docs/aiw-phase-2.md), run `node prompts/aiw.mts --help`. Setup defaults to manual mode with external state and tracking off. Try the [manual walkthrough](docs/aiw-manual.md#run-by-hand) without an AI client.

## First five minutes

Start a fresh Codex session at the repository root after adding the project instructions. Try these prompts in order.

1. **“Show me my current goals.”** Read the goals in `memory/goals.md`. This working copy starts with the project goals. On a fresh clone, tell Codex a goal to remember.
2. **“Tạo việc đọc về MCP hôm nay, dự kiến 20 phút.”** Look for a new ID in `tasks/backlog.md`.
3. **“What should I focus on today?”** Preview a suggestion without changing files.
4. **“Bắt đầu ngày mới. Hôm nay tôi có 25 phút.”** Check the saved plan in `tasks/today.md`. It refers to the same ID.
5. **“Review my progress today.”** Review the dated file under `reports/daily/`. Only report a task as complete when you have actually done it.

For a practice run with zero personal changes, start with the [sample week](examples/README.md). The [Vietnamese learning guide](docs/learning.md) explains the ideas behind each step.

To look up real tasks through Codex, follow the [AIW Task MCP guide](docs/aiw-task-mcp.md). Try `node prompts/check-task-mcp.mts T070` from this folder. For a separate exercise with two fictional issues, follow the [Issue Search walkthrough](issue-search-mcp/README.md).

## What to ask

| Intent | English | Vietnamese |
| --- | --- | --- |
| Plan | Start my day. | Bắt đầu ngày mới. |
| Schedule | Create a task to learn Docker tomorrow. | Tạo việc học Docker ngày mai. |
| Prioritize | Set T001 to P1. | Đổi T001 sang ưu tiên P1. |
| Complete | I finished T001. | Tôi đã làm xong T001. |
| Research | Research Model Context Protocol. | Nghiên cứu Model Context Protocol. |
| Learn | Create a 7-day learning roadmap for AI agents. | Tạo lộ trình học AI Agent trong 7 ngày. |
| Combine | Research MCP and create a two-day practice plan. | Nghiên cứu MCP rồi lập lộ trình thực hành hai ngày. |
| Save | Save this information to my knowledge base. | Lưu thông tin này vào kho kiến thức. |
| Find | Find my notes on MCP. | Tìm ghi chú về MCP. |
| Review | Generate my weekly report. | Tạo báo cáo tuần này. |
| Remember | Remember that I prefer learning in the evening. | Ghi nhớ rằng tôi thích học buổi tối. |
| Recall | Show me my current goals. | Cho tôi xem mục tiêu hiện tại. |
| Extend | Help me create a new skill. | Giúp tôi tạo kỹ năng mới. |
| Inspect | Explain which skills and tools you used. | Giải thích các kỹ năng và công cụ vừa dùng. |
| Measure | Compare skill usage, effort and accuracy this month. | So sánh mức sử dụng, effort và độ chính xác từng skill tháng này. |

Examples only. Replace sample IDs with your own. Add “preview only” or “chỉ xem trước” to any request to suppress writes.

## How it fits together

[AGENTS.md](AGENTS.md) routes requests. [Local skills](.agents/skills/) define decisions. [Templates](templates/) define the record formats. Four editable workflows tell Codex which steps to run.

| Workflow | Reads | Saves |
| --- | --- | --- |
| [Morning](workflows/morning-routine.md) | Goals, preferences, tasks and prior plan | Today's plan and an archive on rollover |
| [Research and learn](workflows/research-and-learn.md) | Public sources, notes and goals | Brief, note, learning roadmap and linked tasks |
| [End of day](workflows/end-of-day-review.md) | Dated plan, completions and your updates | Daily review and explicitly reported changes |
| [Weekly review](workflows/weekly-review.md) | Completion dates, open work, goals and evidence | ISO-week report with proposed priorities |

**All four run on demand.** No automation was scheduled. A standalone research request saves a brief. A saved roadmap creates scheduled tasks. A focus question only previews. Planning defaults to at most three actions and uses the local date in `Asia/Ho_Chi_Minh`. Weeks start Monday. “Tomorrow” sets a work date. “Due tomorrow” sets a deadline.

## Files and privacy

- `memory/profile.md`, `preferences.md` and `goals.md` keep stable context. Tell Codex when a preference changes. Check recall in a new session.
- `tasks/backlog.md` contains open, active and blocked tasks. A completed row moves to `tasks/completed.md` with its ID and completion date. See the [row format](templates/task.md).
- `knowledge/` holds notes, research and personal learning plans. `reports/daily/` and `reports/weekly/` hold dated reports. **[ROADMAP.md](ROADMAP.md)** tracks development of this workspace.
- Git tracks `tasks/`, including the daily plan. Anyone with repository access can read committed tasks and their history. Git ignores `memory/`, `knowledge/` and `reports/`. Codex creates missing records on first write. Keep a separate private backup if needed. Git exclusions provide neither encryption nor protection from tools you authorize to read the files. Avoid secrets.
- A session can use data it can access in this folder. A different machine needs its own copy. Check the resulting files after edits and avoid simultaneous writes from two sessions.

## Measure skills on demand

Automatic logging is enabled by the workspace instructions. The agent uses [skill-baseline](.agents/skills/skill-baseline/SKILL.md) to record observed skills in the Git-ignored `reports/skills/runs.md` when finishing live work. No background process observes other sessions. Interrupted requests may be missing. Questions, previews, experiments and baseline reporting are excluded. Use isolated roots for tests. To skip logging for a request, add “không ghi log”. To disable it persistently, change the automatic logging rule in AGENTS.md.

1. Ask “Bắt đầu ngày mới.” Each applied skill shares the same request ID. The ledger keeps only measurements and short evidence.
2. To correct a grade, identify the recorded row, for example “Cập nhật kết quả daily-planning ngày 2026-12-26 mã R001 thành không đạt vì chọn việc bị chặn.” Use an actual date and ID.
3. Ask “$skill-baseline Lưu báo cáo baseline 30 ngày gần nhất.” A snapshot goes into `reports/skills/`. For a read-only comparison ask “So sánh baseline skill tuần này với tuần trước, chỉ xem trước.”

Usage is the share of logged requests that used each skill. Effort uses median attributable tool calls, seconds and tokens when measured. The agent samples current-thread time and cumulative token counters around eligible skill work. Explicit session reconciliation reports completed request totals separately. Cached input is included. Accuracy is the pass rate among graded uses. Check grading coverage before interpreting a rate. Unknown outcomes and missing measurements stay separate.

Command tracking is agent-assisted. The optional `record.py --commands` group records attempts, failures, retries, recovery seconds, recovery tokens and categories per skill. Older rows remain unmeasured. The report distinguishes command success from first-pass completion. Recovery is included in total effort. Run the isolated regression suite with `python3 -B -m unittest discover -s .agents/skills/skill-baseline/tests -v`.

Try the [synthetic ledger](examples/skill-runs.md) with Python 3.9+ and its standard library, or ask Codex to apply the formulas directly. The command only prints a table.

```sh
python3 .agents/skills/skill-baseline/scripts/baseline.py --log examples/skill-runs.md --start 2026-12-21 --end 2026-12-23
```

Expect three distinct requests. Daily planning appears in all three. Its two measured call counts have a median of four. One of the two graded plans passes and one plan remains ungraded.

## Inspect and extend

Try `$daily-planning Preview today with a 30-minute limit.` If a skill is missing, start a new session in this folder, check that `.agents/skills/<name>/SKILL.md` exists and ask Codex to read that file directly. The [project instructions](AGENTS.md) also map natural language to these paths.

Before adding a skill, check the [selection review](docs/decisions.md). For a repeated gap, ask `$skill-creator` to create one repo skill using English instructions, clear triggers, inputs, procedure, outputs and checks. Exercise it on disposable data and include a near-miss that should leave files unchanged. Review [evaluation results](docs/evaluation.md) for coverage and limits.
