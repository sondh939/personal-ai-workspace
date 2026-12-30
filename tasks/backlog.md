# Backlog

## AI Engineering Workspace

- [ ] T014 | AIW 3 — Nếu Claude Code khả dụng và được chọn, tích hợp adapter và kiểm tra gọi skill trực tiếp và tự động. Nếu chưa, tạm hoãn | P2 | blocked | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace | Claude Code khả dụng nhưng chưa được chọn
- [ ] T015 | AIW 3 — Tích hợp Copilot cho client khả dụng được chọn, kiểm tra riêng CLI hoặc Copilot trong VS Code và ghi rõ client chưa thử. Tạm hoãn nếu không có client phù hợp | P2 | blocked | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace | Chưa phát hiện Copilot CLI hoặc extension VS Code
- [ ] T020 | AIW 4 — Thêm aiw context, kiểm thử cập nhật khi nguồn thay đổi và cách ly hai project. Kiểm tra đọc lại context ở phiên mới, chỉ thử chuyển công cụ khi chọn được hai công cụ | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T021 | AIW 5 — Xây dựng project-research để kết hợp bằng chứng trong codebase với nguồn công khai mà không gửi dữ liệu riêng tư | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T022 | AIW 5 — Tạo mẫu quyết định kỹ thuật và skill implementation-planning với phạm vi, phương án, tác động, kiểm thử và rollback | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T023 | AIW 5 — Mở rộng task-management để liên kết plan, phụ thuộc và tiêu chí nghiệm thu cho từng task kỹ thuật | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T024 | AIW 5 — Ghép workflow research-and-plan và kiểm thử xem trước, chạy lại sau gián đoạn và dừng trước khi sửa code | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T025 | AIW 6 — Tạo schema PostgreSQL riêng cho AIW và migration, cấu hình kết nối qua biến môi trường. Bật/tắt aiw tracking theo project, loại prompt, mã nguồn và bí mật khỏi sự kiện | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T026 | AIW 6 — Tích hợp ghi nhận request, workflow, skill, tool, model và effort có nguồn đo, chống đếm trùng khi thử lại | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T027 | AIW 6 — Mở rộng skill-baseline để đo chất lượng, độ bao phủ, số lần sửa lại và phân biệt dữ liệu thiếu với số 0 | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T028 | AIW 6 — Tạo aiw report và compare theo kỳ, project, tool, skill. Đối soát tổng trên PostgreSQL với dữ liệu thử tách biệt, báo rõ khi thiếu kết nối | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T029 | AIW 7 — Thiết kế bộ thử nghiệm có cùng yêu cầu, tiêu chí chấm và điều kiện đối chứng khi có hoặc thiếu project context | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T030 | AIW 7 — Chạy thử trên ít nhất ba project với một công cụ đã chọn từ lần quét mới nhất, ghi riêng kết quả nếu mở rộng. Hoãn thử trên công cụ khi không có công cụ khả dụng | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T031 | AIW 7 — So sánh chất lượng nghiên cứu, plan và effort theo mẫu tương đương, nêu rõ giới hạn dữ liệu | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T032 | AIW 7 — Ưu tiên sửa lỗi theo kết quả đánh giá và chạy lại các kiểm thử hồi quy trước khi đóng gói | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T033 | AIW 8 — Đóng gói bằng npm pack và kiểm tra nội dung gói không chứa dữ liệu cá nhân hoặc cấu hình riêng | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T034 | AIW 8 — Xây dựng aiw update và uninstall, kiểm tra bảo toàn dữ liệu và cấu hình có trước | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T035 | AIW 8 — Viết hướng dẫn cài qua npm, npx và prompt dùng chung installer, quét lại công cụ, xử lý lỗi tích hợp và cấu hình PostgreSQL cho tracking | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T036 | AIW 8 — Thử cài mới, nâng cấp và gỡ từ gói cục bộ trong môi trường sạch, lập checklist phát hành | P2 | open | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace

### Implementation subtasks

- [ ] T046 | AIW 4 — Đổi một file nguồn ở mẫu A, mở lại phiên và xác nhận context A được cập nhật, B giữ nguyên và chế độ external không tạo thay đổi Git ngoài dự kiến | P2 | open | created 2026-12-26 | parent T020 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T047 | AIW 5 — Chạy preview và đối chiếu cây file trước sau, kiểm tra truy vấn nghiên cứu không chứa dữ liệu riêng của mẫu | P2 | open | created 2026-12-26 | parent T024 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T048 | AIW 5 — Mô phỏng ngắt sau khi tạo plan và một task, chạy lại từ bản ghi tiếp tục, kiểm tra không trùng ID hoặc tài liệu và không sửa source | P2 | open | created 2026-12-26 | parent T024 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T049 | AIW 6 — Áp dụng migration trong PostgreSQL thử nghiệm, chạy lại và kiểm tra schema AIW không ảnh hưởng dữ liệu bên ngoài | P2 | open | created 2026-12-26 | parent T025 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T050 | AIW 6 — Bật tracking riêng cho mẫu A, giữ B tắt và xác nhận chỉ A có sự kiện, không lưu prompt, source hoặc bí mật giả lập | P2 | open | created 2026-12-26 | parent T025 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T051 | AIW 6 — Ngắt kết nối PostgreSQL thử nghiệm, kiểm tra workflow cục bộ vẫn chạy và tracking báo rõ sự kiện chưa lưu | P2 | open | created 2026-12-26 | parent T025 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T052 | AIW 6 — Phát lại một request có hai skill và một lần thử lại, đối soát số request và token không bị cộng đôi, giữ số liệu thiếu khác 0 | P2 | open | created 2026-12-26 | parent T026 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T053 | AIW 7 — Chốt đầu vào, model, tiêu chí và cách ghi dữ liệu thiếu trước khi so sánh có và không có context trên ba project | P2 | open | created 2026-12-26 | parent T029 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T054 | AIW 8 — Thử cài, nâng cấp và gỡ gói cục bộ trong thư mục thử, đối chiếu dữ liệu và cấu hình có sẵn trước sau, không phát hành | P2 | open | created 2026-12-26 | parent T036 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T059 | AIW 7 — Xây dựng bộ tình huống đánh giá prompt và thử các mức reasoning effort theo từng luồng trên cùng dữ liệu khi công cụ hỗ trợ | P2 | doing | created 2026-12-28 | parent T029 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T060 | AIW 5 — Định nghĩa schema cho get_task_status và registry, kiểm tra khả năng gọi tool của adapter | P2 | open | created 2026-12-30 | parent T023 | plan ROADMAP.md#task-tool-calling
- [ ] T061 | AIW 5 — Dùng lại bộ đọc task để xây dựng handler và executor chỉ đọc, kiểm tra quyền và dữ liệu bằng Ajv | P2 | open | created 2026-12-30 | parent T023 | plan ROADMAP.md#task-tool-calling
- [ ] T062 | AIW 5 — Xây dựng vòng lặp gọi tool có giới hạn và kiểm thử tra cứu trạng thái bằng model giả lập | P2 | open | created 2026-12-30 | parent T023 | plan ROADMAP.md#task-tool-calling
- [ ] T063 | AIW 5 — Tích hợp adapter hỗ trợ gọi tool, xác minh lượt gọi thật và các chế độ tool_choice trên dữ liệu mẫu | P2 | open | created 2026-12-30 | parent T023 | plan ROADMAP.md#task-tool-calling
- [ ] T064 | AIW 5 — Thêm list_tasks và kiểm thử các lượt đọc độc lập chạy song song, ghép kết quả theo ID | P2 | open | created 2026-12-30 | parent T023 | plan ROADMAP.md#task-tool-calling
- [ ] T065 | AIW 5 — Thêm create_task ở chế độ preview, kiểm thử apply riêng khi được phép và ngăn ghi trùng | P2 | open | created 2026-12-30 | parent T023 | plan ROADMAP.md#task-tool-calling
