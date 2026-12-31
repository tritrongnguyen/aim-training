# S05 — Phạm vi quyền và mức tự do của từng script

Mức tự do **thấp**: agent chạy đúng một lệnh cố định, không tự viết lại logic.

| Script | Skill | Quyền được cấp trước | Đọc / ghi / mạng | Mức tự do |
|---|---|---|---|---|
| [`check-env.sh`](../../.claude/skills/mock-server-test/scripts/check-env.sh) | mock-server-test | `Bash(.claude/skills/mock-server-test/scripts/check-env.sh)`, không tham số | Đọc `mock_server/.env`; không ghi; không mạng | Thấp. Exit 1 thì dừng, không tự sửa `.env` |
| [`check_jmx.py`](../../.claude/skills/jmx-review/scripts/check_jmx.py) | jmx-review | `Bash(python3 .claude/skills/jmx-review/scripts/check_jmx.py:*)` | Đọc file `.jmx` được truyền vào; không ghi; không mạng | Thấp khi chạy script; cao ở bước nhận xét sau đó |
| [`deploy-env.sh`](../S03/skill/deploy/scripts/deploy-env.sh) | deploy | `Bash(.claude/skills/deploy/scripts/deploy-env.sh *)` | Gọi `./deploy.sh` (giả lập, ghi `deployments.log`); không mạng | Thấp. Chỉ nhận `dev`, `staging`, `prod` |

`java-code-review` và `generate-api-tests` không có script. Bảng quyền của chúng nằm trong `SKILL.md`.

## Rủi ro còn lại

- Ký tự `*` cho phép truyền tham số bất kỳ vào `check_jmx.py` và `deploy-env.sh`.
- `deploy-env.sh` cho deploy `prod` mà không hỏi lại. Dự án thật nên yêu cầu xác nhận.
