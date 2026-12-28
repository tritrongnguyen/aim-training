# T03 — Connector chỉ đọc từ chối lệnh xoá

Quyền do **server** và **host** quyết định. Model chỉ được đề nghị gọi tool.

## Cần nộp

| Mục | File |
|---|---|
| Cấu hình quyền ở host | [`.claude/settings.json`](.claude/settings.json) |
| Quyền ở server | [`server.mjs`](server.mjs) (`SCOPES`, `guard`) |
| **Log bị server từ chối** | [`logs/04_deny_server.log`](logs/04_deny_server.log) |
| Log host chặn lệnh xoá | [`logs/03_deny_host.log`](logs/03_deny_host.log) |
| Log luật `ask`, luật `allow` | [`logs/02_ask.log`](logs/02_ask.log), [`logs/01_allow.log`](logs/01_allow.log) |
| Test gọi bị từ chối | [`test.mjs`](test.mjs), kết quả ở [`logs/test.log`](logs/test.log) |

## Quyền tối thiểu

| Tool | Host | Server (scope `issues:read`) |
|---|---|---|
| `get_issue_status` | allow | cho phép |
| `get_issue_detail` | ask | cho phép |
| `delete_issue` | deny | **từ chối** |
| `Bash`, `Edit`, `Write`, đọc `.env` | deny | — |

## Hai lớp chặn

1. **Host:** `deny` ẩn luôn `delete_issue` khỏi danh sách tool, nên model không có gì để gọi (log 03 không có `tool_call`).
2. **Server:** ở log 04, host cố ý cấu hình lỏng (`allow delete_issue`). Model gọi được, server vẫn trả `is_error` vì token chỉ đọc.

Log 02 và một lần gọi trong log 04 bị từ chối vì chạy không tương tác (`claude -p`): không có ai để bấm đồng ý.
Khi dùng tương tác, `ask` sẽ hiện hộp hỏi.

## Token không lộ

- Token sinh ngẫu nhiên mỗi lần chạy, truyền qua biến môi trường; `.mcp.json` chỉ ghi `${ISSUE_TOKEN}`.
- Server không đưa token vào kết quả, thông báo lỗi hay audit log.
- `test.mjs` kiểm kết quả trả về và log của server; `demo.mjs` kiểm toàn bộ stdout và stderr thô của cả 4 lượt.

## Chạy

Trong thư mục này:

```bash
npm ci
npm test       # gọi thẳng server, không cần model
npm run demo   # 4 kịch bản với Claude Code, cần `claude` đã đăng nhập
```

## Giới hạn

- Backend và token là giả lập: scope suy từ tiền tố `ro_`. Hệ thống thật phải để backend xác minh token.
- Claude Code bỏ qua luật `allow` của thư mục chưa được tin cậy, nên `demo.mjs` nạp cấu hình bằng `--settings`.
