# Daily plan — 2026-12-29

## Focus

1. T059 — Đã rà soát 8 ca, còn chờ đo trên model thật. 25 phút (nhẹ). Rà soát 8 ca kiểm thử và kết quả mô phỏng. Liệt kê phần đã xác minh và phần cần chạy trên cùng model có nhiều mức reasoning effort. Dừng sau rà soát để quay lại Phase 3.
2. T013 — Đã hoàn thành (2026-12-29, [kết quả](../docs/aiw-codex.md)). 65 phút (chính). Quét lại công cụ và xác nhận lựa chọn (15 phút). Nếu chọn được Codex, thử một luồng tích hợp adapter trên project mẫu và kiểm tra xung đột với AGENTS.md và skill hiện có (50 phút). Ghi kết quả hoặc lý do hoãn.
3. T045 — Đã hoàn thành (2026-12-29, [kết quả](../docs/aiw-manual.md)). 30 phút (vừa). Kiểm tra cách dùng thủ công của T016 trên một project mẫu không có client AI. Chạy theo hướng dẫn Markdown và script, ghi kết quả hoặc bước còn thiếu. Không cài thêm công cụ.

## Deferred

- T014 và T015 — Để phiên sau. Dựa vào kết quả quét để quyết định có thử Claude Code hoặc Copilot hay không.

## Notes

### Kế hoạch ban đầu

- Dự kiến 120 phút tập trung, chưa tính nghỉ. Nếu bỏ qua phần tích hợp Codex, còn 70 phút làm việc.
- Nếu chỉ có 90 phút, ưu tiên hai mục đầu. Nếu Codex chưa khả dụng hoặc chưa được chọn, chuyển thẳng sang mục 3 sau khi quét.

### Phiên tiếp theo — kiểm tra adapter Phase 3

Trước tiên, kiểm tra phần rà soát T059 ở mục 1. Nếu đã có kết quả, dùng lại. Nếu chưa, ghi riêng kết quả mô phỏng và phép thử còn thiếu trên cùng model với hai mức effort. Giữ mốc dừng 25 phút cho phần rà soát.

1. **T014 — Claude Code.** Quét lại một lần cho cả Claude Code và Copilot, đối chiếu cấu hình đã chọn. Nếu đủ điều kiện, tích hợp trên project mẫu. Thử cùng một yêu cầu hai lần, lần đầu nêu tên skill, lần sau chỉ mô tả ý định. Kiểm tra skill thực sự được gọi và file gốc không đổi. **Kết quả 2026-12-29.** Tạm hoãn. Claude Code khả dụng nhưng chưa được chọn.
2. **T015 — Copilot.** Kiểm tra riêng từng client khả dụng và đã chọn (CLI hoặc VS Code). Thử một yêu cầu mẫu và một phản hồi sai định dạng. Xác nhận phản hồi sai bị chặn. Ghi riêng kết quả từng client và nhánh chưa thử. **Kết quả 2026-12-29.** Tạm hoãn. Chưa phát hiện Copilot CLI hoặc extension VS Code.
3. **T016 — Chế độ thủ công và trùng skill.** Đối chiếu [kết quả chạy thủ công](../docs/aiw-manual.md) với hướng dẫn hiện tại. Chạy lại nếu luồng thay đổi. Khi có ít nhất hai adapter được chọn, thử một skill trùng tên trên project mẫu, kiểm tra đường dẫn được chọn và xác nhận không ghi đè. Nếu chưa đủ điều kiện, ghi rõ phần chưa thử. **Kết quả 2026-12-29.** Đã hoàn thành theo cấu hình một adapter. [Ví dụ đã chạy](../docs/aiw-manual.md#run-by-hand).

**Cách kiểm tra và ghi thời gian**

- Dành tối đa 5 phút đầu sau rà soát để kiểm tra điều kiện. Nếu client thiếu hoặc chưa được chọn, ghi lý do hoãn rồi chuyển bước. Chưa biết thời gian còn lại của bạn hay tổng thời gian thực hiện. Ghi riêng thời gian AI chạy từng task từ đầu đến cuối và thời gian bạn tự thử, xem lại.
- Đối chiếu [tiêu chí Phase 3](../ROADMAP.md#ai-engineering-workspace). Với mỗi client đã chọn, ghi khả năng dùng schema, mức suy luận và số liệu cache nếu có. Kiểm tra dữ liệu cục bộ trước khi dùng. Tách kết quả mô phỏng, chạy thật và chưa xác minh.
- Bài tập xem lại (5 phút tùy chọn). So sánh hai lần gọi skill ở bước 1 và tìm bằng chứng cho thấy công cụ đã gọi đúng skill. Nếu chưa chạy được, xem [thử nghiệm Codex](../docs/aiw-codex.md) và xác định phần do máy chủ mô phỏng trả về.

### Ghi nhận thời gian ngày 2026-12-29

- Từ 15:00:26 đến 15:00:55, đối chiếu kế hoạch, dùng lại báo cáo T059 và kiểm tra chung điều kiện T014, T015. Không có số đo riêng cho từng task.
- Từ 15:00:55 đến 15:01:40, bổ sung và chạy ví dụ T016, kiểm tra TypeScript và hồi quy. Chưa tính cập nhật hồ sơ. Thời gian tự thử và học của người dùng chưa biết.
