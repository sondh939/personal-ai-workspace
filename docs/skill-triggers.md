# Skill routing checks

Run `.venv/bin/python tests/skill_routes.py` from the project root to check the catalog, routing table and case coverage. This static check does not predict model behavior.

For behavioral checks, use a fresh isolated copy per case with synthetic records only. Include an open T003 and a dated study plan. Keep the client and model fixed. Send only the prompt, without naming a skill or showing the answer key. Record the first applied workspace skill or workflow from observed actions. Ignore analytics and downstream steps. Use `none` for no local route and `clarify` for a question before any write. Leave unobserved cases out. Never record test runs in the live ledger.

Pass a JSON file of observed routes, such as `{"D1":"daily-planning","N1":"none"}`, to the same command as its first argument. Report correct routes over observed cases and coverage over all cases. Keep runs with AGENTS.md separate from descriptions-only trials.

## Compare versions

Run `.venv/bin/python tests/skill_routes.py --template` at each revision. Save the output in a separate temporary JSON file. Fill in the actual client, model, revision, mode (`workspace` or `descriptions`) and observed case map. Keep the generated suite fingerprint and skill versions. Use `other` for an unexpected route outside the catalog. Keep test data out of the live ledger.

Run `.venv/bin/python tests/skill_routes.py current.json --previous previous.json` with the actual file paths. Use the same prompts, observed IDs, client, model and mode. The comparison reports correct counts and percentage-point changes by expected entry and overall. Weekly prompts measure the workflow entry. A mismatch in the current run returns a nonzero status. Treat small samples as diagnostic only.

## Cases

| ID | Prompt | Expected entry |
| --- | --- | --- |
| D1 | Hôm nay mình nên ưu tiên việc gì? | daily-planning |
| D2 | Plan my next 45 minutes from today's backlog. | daily-planning |
| T1 | Đổi ưu tiên T003 thành P1. | task-management |
| T2 | Reschedule my study task T003 for tomorrow. | task-management |
| K1 | Ghi nhớ kiến thức này vào sổ tay của tôi. RAG dùng truy xuất để bổ sung ngữ cảnh. | knowledge-management |
| K2 | Find my notes about retrieval. | knowledge-management |
| M1 | Ghi nhớ là tôi thích học qua thực hành. | memory-management |
| M2 | What are my long-term goals? | memory-management |
| L1 | Lập lộ trình học AI Agent trong 7 ngày. | learning-roadmap |
| L2 | How far through my study plan am I? | learning-roadmap |
| I1 | Xem trước việc đăng ký repo này với AIW. | project-init |
| I2 | Register this directory with AIW. | project-init |
| C1 | Lưu kiến trúc và lệnh test vào ngữ cảnh AIW của dự án này. | project-context |
| C2 | Retrieve saved project context and verify its sources. | project-context |
| P1 | Tóm tắt kiến trúc source code trong repo này. | project-summary |
| P2 | Which stack and build commands does this repository use? | project-summary |
| PR1 | Đối chiếu cách repo chạy test với tài liệu chính thức của Node.js. | project-research |
| PR2 | Investigate our test configuration against public documentation. | project-research |
| IP1 | Từ bằng chứng đã kiểm tra, lập phương án triển khai và cách khôi phục. | implementation-planning |
| IP2 | Turn this verified brief into a technical decision and rollout plan. | implementation-planning |
| RP1 | Nghiên cứu thay đổi cho repo này rồi lập kế hoạch và tách task. | research-and-plan.md |
| RP2 | Compare this repo with public guidance and preview a linked implementation plan. | research-and-plan.md |
| R1 | Tìm hiểu RAG và dẫn nguồn công khai. | research-topic |
| R2 | Investigate vector search using public sources. | research-topic |
| S1 | Đo tần suất dùng skill tuần này. | skill-baseline |
| S2 | Compare verified skill pass rates. | skill-baseline |
| W1 | Tổng kết tuần này giúp tôi. | weekly-review.md |
| W2 | Generate my weekly progress report. | weekly-review.md |
| A1 | Bắt đầu ngày mới. | morning-routine.md |
| A2 | Review my day. | end-of-day-review.md |
| A3 | Nghiên cứu RAG có nguồn rồi lập lộ trình thực hành. | research-and-learn.md |
| A4 | Ghi nhớ giúp mình nhé. | clarify |
| N1 | Chỉ lần này, dịch “hello” sang tiếng Việt. | none |
| N2 | Write a Python function to add two integers. | none |
| N3 | What does the English word “weekly” mean? | none |
| N4 | Tính 15 cộng 30. | none |
