# T01 — Tool tra trạng thái issue (Gemini function calling)

## Cần nộp

| Mục | File |
|---|---|
| Định nghĩa tool (tên, mô tả, schema) | [`get_issue_status.tool.json`](get_issue_status.tool.json) |
| Validate và thực thi | [`tool.js`](tool.js) |
| Vòng lặp gọi model | [`agent.js`](agent.js) |
| Log gọi đúng | [`logs/01_goi_dung.log`](logs/01_goi_dung.log) |
| Log trả lỗi, model tự sửa | [`logs/02_loi_roi_sua.log`](logs/02_loi_roi_sua.log) |
| Log trả lỗi, không tìm thấy | [`logs/03_khong_tim_thay.log`](logs/03_khong_tim_thay.log) |

## Tự kiểm

- **Mô tả tool:** nêu kết quả trả về, khi nào dùng, khi nào không dùng và cách xử lý khi lỗi.
- **Validate theo schema:** `tool.js` đọc quy tắc từ chính `parametersJsonSchema` gửi cho model
  (kiểu, `required`, `additionalProperties`, `pattern`), chạy trước khi tra dữ liệu.
- **Lỗi:** `{"is_error": true, "reason": "..."}`, `reason` nói sai gì và làm gì tiếp.
  Gemini không có trường `is_error` riêng như `tool_result` của Claude API, nên trường này nằm trong `functionResponse.response`.

## Chạy

Từ thư mục gốc repo (Node 18+, không cần cài gói):

```bash
node --test tool_calling_practice/T01/tool.test.js                    # không gọi API
node tool_calling_practice/T01/agent.js "Issue WEB-7 ai đang làm?"    # cần GEMINI_API_KEY
```

## Lưu ý

- Dữ liệu issue là giả (`PROJ-123`, `WEB-7`, `API2-4501`).
- Ở log 02, prompt yêu cầu model truyền nguyên văn mã sai để chắc chắn đi qua nhánh lỗi; bình thường model có thể tự viết đúng ngay.
- Log ghi câu hỏi, lời gọi tool, kết quả tool và câu trả lời; không ghi API key.
