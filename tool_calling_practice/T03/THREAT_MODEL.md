# Threat model: connector issue chỉ đọc

**Tài sản:** dữ liệu issue, `ISSUE_TOKEN`, quyền thay đổi dữ liệu.
**Ranh giới tin cậy:** người dùng → model (không tin cậy tuyệt đối) → host (Claude Code) → server → backend.

| # | Mối đe doạ | Cách giảm thiểu | Bằng chứng | Còn lại |
|---|---|---|---|---|
| 1 | Model gọi xoá issue do hiểu sai hoặc bị prompt injection | Host `deny` ẩn `delete_issue`; server kiểm scope | [`logs/03_deny_host.log`](logs/03_deny_host.log), [`logs/04_deny_server.log`](logs/04_deny_server.log) | Nội dung issue vẫn có thể chứa lệnh chèn vào model |
| 2 | Host cấu hình lỏng | Server tự từ chối, không dựa vào host | [`logs/04_deny_server.log`](logs/04_deny_server.log) | Không |
| 3 | Lộ token | Chỉ truyền qua biến môi trường; không đưa vào output hay audit log | [`test.mjs`](test.mjs), dòng `token_check` trong log | Tiến trình cùng user đọc được biến môi trường |
| 4 | Tham số sai hoặc độc hại | Schema strict, `issue_id` phải khớp regex | [`server.mjs`](server.mjs) | Không |
| 5 | Đọc file bí mật bằng tool khác | Host `deny` `Bash`, `Edit`, `Write`, đọc `.env` | [`.claude/settings.json`](.claude/settings.json) | Chỉ đúng khi nạp đúng file cấu hình |
| 6 | Token giả mạo | Server kiểm định dạng khi khởi động | [`server.mjs`](server.mjs) | **Backend giả lập, không xác minh token thật** |
