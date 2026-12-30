# Backlog

## AI Engineering Workspace

- [ ] T014 | AIW 3 — Nếu Claude Code khả dụng và được chọn, tích hợp adapter và kiểm tra gọi skill trực tiếp và tự động. Nếu chưa, tạm hoãn | P2 | blocked | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace | Claude Code khả dụng nhưng chưa được chọn
- [ ] T015 | AIW 3 — Tích hợp Copilot cho client khả dụng được chọn, kiểm tra riêng CLI hoặc Copilot trong VS Code và ghi rõ client chưa thử. Tạm hoãn nếu không có client phù hợp | P2 | blocked | created 2026-12-26 | plan ROADMAP.md#ai-engineering-workspace | Chưa phát hiện Copilot CLI hoặc extension VS Code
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

- [ ] T049 | AIW 6 — Áp dụng migration trong PostgreSQL thử nghiệm, chạy lại và kiểm tra schema AIW không ảnh hưởng dữ liệu bên ngoài | P2 | open | created 2026-12-26 | parent T025 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T050 | AIW 6 — Bật tracking riêng cho mẫu A, giữ B tắt và xác nhận chỉ A có sự kiện, không lưu prompt, source hoặc bí mật giả lập | P2 | open | created 2026-12-26 | parent T025 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T051 | AIW 6 — Ngắt kết nối PostgreSQL thử nghiệm, kiểm tra workflow cục bộ vẫn chạy và tracking báo rõ sự kiện chưa lưu | P2 | open | created 2026-12-26 | parent T025 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T052 | AIW 6 — Phát lại một request có hai skill và một lần thử lại, đối soát số request và token không bị cộng đôi, giữ số liệu thiếu khác 0 | P2 | open | created 2026-12-26 | parent T026 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T053 | AIW 7 — Chốt đầu vào, model, tiêu chí và cách ghi dữ liệu thiếu trước khi so sánh có và không có context trên ba project | P2 | open | created 2026-12-26 | parent T029 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T054 | AIW 8 — Thử cài, nâng cấp và gỡ gói cục bộ trong thư mục thử, đối chiếu dữ liệu và cấu hình có sẵn trước sau, không phát hành | P2 | open | created 2026-12-26 | parent T036 | plan ROADMAP.md#ai-engineering-workspace
- [ ] T059 | AIW 7 — Xây dựng bộ tình huống đánh giá prompt và thử các mức reasoning effort theo từng luồng trên cùng dữ liệu khi công cụ hỗ trợ | P2 | doing | created 2026-12-28 | parent T029 | plan ROADMAP.md#ai-engineering-workspace
