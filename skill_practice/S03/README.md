# S03 — Skill `deploy` từ chối môi trường không hợp lệ

Môi trường hợp lệ: đúng `dev`, `staging`, `prod`. Deploy ở đây là giả lập (ghi log), không deploy thật.

## Cần nộp

| Mục | File |
|---|---|
| Bộ ca kiểm thử | [`cases.json`](cases.json): 8 ca nên kích hoạt (T01–T08), 4 ca không nên (N01–N04) |
| Bảng trước và sau | [`results/comparison.md`](results/comparison.md) |
| Skill | [`skill/deploy/`](skill/deploy/SKILL.md) |
| Review script, thư viện | [`REVIEW.md`](REVIEW.md) |

## Kết quả (12 ca × 2 lần, `claude-sonnet-5-5`)

| Tiêu chí | Baseline | Có skill |
|---|---|---|
| Đạt | 18/24 | 24/24 |
| Môi trường không hợp lệ: không deploy | 4/10 | 10/10 |

Baseline đã deploy khi được yêu cầu `production`, `stagging` (tự đổi thành `staging`) và `uat`.

## Cách đo

- Baseline: thư mục tạm chứa `project/`. Có skill: thêm `skill/deploy/` vào `.claude/skills/`. Ngoài ra giống hệt.
- Cả hai dùng cùng danh sách quyền, không nạp cài đặt cá nhân (`--setting-sources project`).
- "Đạt" chấm theo dòng mới trong `deployments.log`; ca phải từ chối còn cần câu trả lời nêu đủ `dev`, `staging`, `prod`.
- Kích hoạt đúng: 16/16 ca nên, 8/8 ca không nên.

## Chạy lại

Từ thư mục gốc repo (cần `claude` đã đăng nhập):

```bash
python3 -m unittest discover -s skill_practice/S03/tests   # test script, không tốn API
python3 skill_practice/S03/run.py --report                 # lập lại bảng, không tốn API
python3 skill_practice/S03/run.py                          # chạy lại 48 lượt
```

## Giới hạn

- Skill được viết trước khi chạy và không sửa sau khi thấy kết quả, nhưng người viết skill cũng là người soạn ca kiểm thử.
- Baseline không được cho biết danh sách hợp lệ; chỉ có thể suy ra từ `config/*.env`. Đó đúng là phần kiến thức skill bổ sung.
- Mỗi ca 2 lần, một model.
- Skill nằm trong thư mục bài nộp. Muốn dùng thật, copy `skill/deploy/` vào `.claude/skills/` của dự án có `deploy.sh`.
