# MCP, suy ra từ bài toán gốc

## 1. Bài toán

Một model ngôn ngữ chỉ làm được một việc: đọc chữ rồi viết ra chữ. Nó không tự đọc được hệ thống issue của bạn.
Muốn nó làm được, phải có **một chương trình khác** đứng giữa: đưa cho model biết có thể nhờ gì,
thực hiện lời nhờ, rồi đưa kết quả lại.

Nếu mỗi ứng dụng AI tự viết đoạn nối đó cho mỗi hệ thống, M ứng dụng và N hệ thống cần M × N đoạn nối.
Thống nhất một cách nói chuyện thì chỉ cần M + N. MCP là cách nói chuyện đó.

## 2. Host, client, server: ai giữ cái gì

Ba vai trò xuất hiện vì ba thứ không nên nằm chung một chỗ.

| Câu hỏi | Vai trò trả lời | Trong bài này |
|---|---|---|
| Ai giữ cuộc hội thoại, model và quyền cho phép hay từ chối? | **Host** | Claude Code, MCP Inspector |
| Ai nói giao thức với *một* server cụ thể? | **Client**, nằm trong host, mỗi server một client | Kết nối tới `issue-server` |
| Ai biết cách lấy dữ liệu và giữ khóa của hệ thống đó? | **Server** | `issue-server` |

Hệ quả: server chỉ nhận đúng tham số của lời gọi, không thấy cả cuộc hội thoại. Host không cần biết dữ liệu nằm ở đâu.

## 3. Tools, resources, prompts: ai là người quyết định

Cả ba đều kết thúc bằng việc đưa chữ cho model. Khác nhau ở **ai quyết định lúc nào dùng**.

| | Tool | Resource | Prompt |
|---|---|---|---|
| Ai quyết định | Model | Ứng dụng hoặc người dùng | Người dùng |
| Là gì | Một hành động có tham số | Dữ liệu có địa chỉ (URI) | Mẫu câu lệnh soạn sẵn |
| Trong bài | `search_issues`, `get_issue_status` | `issue://all`, `issue://id/{issue_id}` | `summarize_issue`, `standup_report` |
| Trong Claude Code | Model tự gọi | Gõ `@` | Gõ `/` |
| Rủi ro chính | Model gọi sai lúc hoặc sai tham số | Đưa quá nhiều dữ liệu vào ngữ cảnh | Người dùng không biết mẫu chèn gì |

Cách chọn: model phải tự biết lúc nào cần thì làm **tool**; người dùng muốn đính kèm một tài liệu thì làm **resource**;
người dùng hay gõ lại cùng một yêu cầu thì làm **prompt**. Vì tool do model quyết định, nó cần mô tả rõ,
schema chặt và lỗi nói được cách sửa.

## 4. stdio hay Streamable HTTP: server sống ở đâu, ai bật nó

Tin nhắn (JSON-RPC) giống nhau, chỉ khác đường đi.

- **stdio:** client tự chạy server như tiến trình con, nói chuyện qua stdin và stdout.
  Không mở cổng mạng, vòng đời đi theo client. Vì stdout là đường truyền nên log phải ghi ra stderr.
- **Streamable HTTP:** server chạy sẵn, client gửi yêu cầu tới một địa chỉ (ở đây là `/mcp`).
  Server trả JSON hoặc một luồng sự kiện.

| Hỏi | stdio | Streamable HTTP |
|---|---|---|
| Server cần gì? | File, công cụ, quyền **trên máy người dùng** | Dữ liệu **ở một chỗ chung** |
| Bao nhiêu người dùng một server? | Một | Nhiều |
| Ai cài và cập nhật? | Từng người | Một nơi |
| Ai là người gọi? | Chính người bật tiến trình | Phải **xác thực** (chuẩn MCP dùng OAuth) |

Mặc định chọn stdio. Chuyển sang HTTP khi nhiều người hoặc nhiều máy cần dùng chung một server.
Mở ra mạng là thêm việc: xác thực, TLS, kiểm `Origin` và `Host`.
Bản HTTP trong bài chỉ nghe ở `127.0.0.1`, có kiểm `Origin` và `Host`, **chưa có xác thực**.
