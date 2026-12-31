# S06 — Workflow mặc định và vòng sửa lỗi có giới hạn

Skill: [`generate-api-tests`](../../.claude/skills/generate-api-tests/SKILL.md)

- **Workflow mặc định:** đọc code, lập bảng ca, viết test, chạy, sửa, báo cáo (mục `## Workflow`).
- **Điểm quyết định:** phân loại mỗi lỗi: kỳ vọng sai, lỗi trong test, lỗi thật, hoặc chưa rõ yêu cầu.
- **Giới hạn:** dừng sau 3 vòng; còn lỗi thì báo kèm bằng chứng (bước 5c).
- **Log một lần chạy:** [`run-log.md`](../../.claude/skills/generate-api-tests/run-log.md): lần đầu 8 pass, 2 fail; sau khi sửa 10 pass, 0 fail.
