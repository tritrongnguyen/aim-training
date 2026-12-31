# T05 — Vòng tool theo Claude API và tool thiết kế cho agent

Chạy test (không gọi API): `node --test tool_calling_practice/T05/agent.test.js`. Kết quả: [`test.log`](test.log).

| Tiêu chí | Ở đâu |
|---|---|
| `tool_result` đúng id, kết quả song song trong một message, lỗi có `is_error` kèm cách sửa | [`agent.js`](agent.js) (`runTool`, `runAgent`) |
| Một tool cho một ý định | [`tools.js`](tools.js): tìm, xem trạng thái, thêm bình luận |
| Output phân trang, id đọc được | `search_issues` trả `next_cursor`, mã dạng `WEB-7` |
| Idempotency key cho mọi thao tác ghi | `add_issue_comment` (thao tác ghi duy nhất) |
| `tool_choice: auto` kèm `strict: true` | [`agent.js`](agent.js) (`buildRequest`), [`tools.js`](tools.js) |

Giới hạn: test dùng model giả. **Chưa chạy với API thật**, nên chưa xác nhận API chấp nhận schema.
