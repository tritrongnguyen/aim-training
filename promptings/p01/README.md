# P01 — Trích acceptance criteria ra JSON

| File | Nội dung |
|---|---|
| `prompt.xml` | Prompt: system prompt, chỉ dẫn (mỗi ràng buộc kèm lý do), schema, ví dụ, dữ liệu |
| `schema.json` | Schema để kiểm output |
| `inputs/` | 5 yêu cầu giả: đầy đủ, mơ hồ, mâu thuẫn, không có yêu cầu, chèn lệnh |
| `outputs/` | 5 câu trả lời nguyên văn của model |
| `run.js` | Gọi Gemini và kiểm tra (Node 18+, không cần cài gói) |

Chạy từ thư mục gốc repo:

```bash
node promptings/p01/run.js          # gọi API (cần GEMINI_API_KEY trong promptings/.env)
node promptings/p01/run.js --check  # chỉ kiểm tra outputs đã lưu
```

## Cách kiểm từng ràng buộc

| Ràng buộc | Cách kiểm |
|---|---|
| R1 JSON thuần, R2 đủ và đúng khóa | `run.js` |
| R3 trích dẫn nguyên văn, R8 id liên tục | `run.js` |
| R6 câu chưa rõ không được thành tiêu chí | `run.js` |
| R10 không có yêu cầu | `run.js` kiểm một phần (tinh_nang null thì hai mảng rỗng) |
| R4 không bịa, R5 một kết quả, R6 phát hiện đúng câu mơ hồ/mâu thuẫn, R7 loại, R9 giữ nguyên giá trị | Đọc tay, so với `inputs/` |

`run.js` kiểm cấu trúc và trích dẫn: PASS không có nghĩa nội dung đúng.

## Giới hạn

- Mỗi input chỉ lưu kết quả của một lần chạy, model `gemini-3.5-flash-lite`, temperature 0.
- 5 input do người viết prompt soạn, chưa thử với yêu cầu thật.
- Quy tắc R6, thứ tự khóa và hai ví dụ (mâu thuẫn, tách kết quả) được chỉnh sau các lần chạy đầu (mẫu 03 giữ một phía của mâu thuẫn và coi "dưới 2 giây" là chưa rõ). Vì sửa dựa trên chính 5 mẫu này, chúng không phải tập kiểm thử độc lập.
