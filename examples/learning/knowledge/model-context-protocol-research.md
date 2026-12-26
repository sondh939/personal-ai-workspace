# Model Context Protocol for beginners

Updated 2026-12-26

## Key idea

MCP chuẩn hóa cách ứng dụng AI lấy dữ liệu và gọi công cụ. Nhờ đó, ứng dụng có thể dùng cùng giao thức cho nhiều nguồn [1].

## Details and evidence

Ứng dụng AI (host) tạo một client cho mỗi server. Client trao đổi yêu cầu và kết quả với server [1]. Server có thể cung cấp dữ liệu (resource), thao tác (tool) và mẫu yêu cầu (prompt) [2].

Ví dụ giả định với kho ghi chú cá nhân

- Resource → nội dung một ghi chú.
- Tool → hàm tìm ghi chú theo từ khóa.
- Prompt → mẫu yêu cầu tóm tắt ghi chú.

## Open questions

Ứng dụng đang dùng hỗ trợ những tính năng nào? Chưa thử kết nối thật. Thử mô phỏng trên giấy cách client xem danh sách công cụ bằng `tools/list` rồi gọi một công cụ bằng `tools/call` [1].

## Related notes

[Ghi chú MCP](model-context-protocol.md)

## Sources

1. [Architecture overview](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture) (2026-12-26).
2. [Understanding MCP servers](https://modelcontextprotocol.io/docs/2026-07-28/learn/server-concepts) (2026-12-26).
