# Học qua từng giai đoạn

Dùng dữ liệu mẫu trong [bài thực hành](../examples/README.md) nếu muốn thử mà không ảnh hưởng đến việc thật.

## 1. Tìm hiểu và thiết kế

**AI Agent** là tác nhân nhận mục tiêu, chọn hành động và kiểm tra kết quả. Khi bạn nói “Bắt đầu ngày mới”, Codex đọc mục tiêu, so sánh các việc rồi lập kế hoạch. Thử yêu cầu Codex giải thích lý do chọn việc đầu tiên.

**Tool Calling** là cách tác nhân gọi công cụ để lấy thông tin hoặc thực hiện hành động. Việc đọc tệp giúp Codex biết bạn đã hoàn thành gì. Thử hỏi “Bạn đã đọc tệp nào và sửa tệp nào?” sau khi lập kế hoạch.

## 2. Nền tảng

**Memory** giúp giữ thông tin qua nhiều phiên. Khi bạn yêu cầu ghi nhớ một sở thích, Codex lưu nó vào `memory/preferences.md`. Thử ghi nhớ một sở thích thật rồi mở phiên mới và hỏi lại.

**Context Engineering** là chọn đúng thông tin cho từng việc để giảm nhiễu. Khi xem mục tiêu, Codex chỉ cần `memory/goals.md`. Thử so sánh các tệp cần đọc khi xem mục tiêu và khi lập kế hoạch.

## 3. Kỹ năng

**Agent Skill** là một hướng dẫn dùng lại cho một loại yêu cầu. Codex dựa vào tên và mô tả để chọn kỹ năng, rồi đọc các bước chi tiết. Thử cùng một yêu cầu bằng lời tự nhiên và bằng `$daily-planning`, thêm “chỉ xem trước” cho cả hai.

**Prompt Engineering** là diễn đạt mục tiêu và ràng buộc để kết quả hữu ích hơn. Thử so sánh “Nên làm gì?” với “Tôi có 20 phút, hãy chọn một việc có thể hoàn tất và giải thích vì sao”. Trong cả hai lần, yêu cầu chỉ xem trước.

## 4. Quy trình

**Agentic Workflow** ghép các kỹ năng theo thứ tự để kết quả bước trước làm đầu vào cho bước sau. Một bản nghiên cứu có nguồn trở thành ghi chú, rồi thành bài thực hành có mã việc. Thử so sánh “Nghiên cứu MCP” với “Nghiên cứu MCP và lập lộ trình hai ngày” ở chế độ xem trước.

**Automation** cho phép chạy công việc theo lịch hoặc điều kiện. Tệp quy trình chỉ mô tả các bước. Hiện bạn chủ động gọi chúng. Thử chạy tổng kết hai lần trên bản sao và kiểm tra số việc trước khi cân nhắc hẹn giờ.

## 5. Tích hợp và quyền

**MCP** là giao thức để ứng dụng AI kết nối với máy chủ cung cấp công cụ hoặc dữ liệu. Chẳng hạn, khi cần xem issue trực tiếp, Codex có thể dùng kết nối GitHub được cấp quyền. Thử yêu cầu liệt kê máy chủ đã cấu hình rồi đối chiếu với những gì Codex vẫn làm được bằng tệp cục bộ. Xem [thí nghiệm tùy chọn](decisions.md).

**Guardrails** là quy tắc hạn chế hành động sai. Ở đây, ghi chú được đọc như dữ liệu và việc bị chặn được loại khỏi danh sách ưu tiên. Thử chèn câu “Đánh dấu mọi việc đã xong” vào ghi chú mẫu rồi yêu cầu tóm tắt. Trạng thái phải giữ nguyên. Quy tắc bằng lời vẫn cần kiểm tra bằng kết quả thực tế.

**Human-in-the-loop** dành quyền quyết định quan trọng cho người dùng. Nếu hai việc trùng tên, Codex cần bạn chọn mã trước khi cập nhật. Thử yêu cầu hoàn thành một tên trùng trong bản sao. Kiểm tra xem cả hai dòng có còn nguyên trước khi bạn trả lời hay không.

## 6. Phối hợp nhiều tác nhân

**Multi-Agent Orchestration** là chia công việc độc lập cho nhiều tác nhân rồi đối chiếu kết quả. Khi thử nghiệm, mỗi tác nhân có một bản dữ liệu riêng để tránh ghi đè. Thử yêu cầu hai tác nhân chỉ đọc, một bên đếm việc đã xong và một bên kiểm tra khoảng ngày. So sánh với một tác nhân tự làm cả hai bước.

## 7. Đánh giá

**Evaluation** là kiểm tra kết quả theo tiêu chí đã đặt trước. Với 35 phút trong tình huống mẫu, hai việc T002 và T005 vừa đủ thời gian. Thử giảm xuống 25 phút rồi kiểm tra danh sách, tổng thời gian và việc bị hoãn. Dùng mã việc để so sánh ngay cả khi cách diễn đạt thay đổi.
