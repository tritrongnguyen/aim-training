# Review script và thư viện

Người review: Claude Code (cũng là tác giả), ngày 2026-12-28. **Chưa có người thứ hai review độc lập.**

## Thư viện

Không có thư viện bên thứ ba. `run.py` và test chỉ dùng thư viện chuẩn Python; hai script shell chỉ dùng lệnh của bash.
`project/server.js` dùng module `http` có sẵn của Node và không được chạy.

## Script

| File | Đã kiểm | Kết luận |
|---|---|---|
| `skill/deploy/scripts/deploy-env.sh` | So khớp chính xác bằng `case`; tham số được đặt trong ngoặc kép; không `eval`; đã test tên sai, khoảng trắng, xuống dòng, `;`, `$( )`, sai số tham số | Đạt |
| `project/deploy.sh` | Chỉ ghi `deployments.log` và in ra; không gọi mạng. Cố ý không kiểm tra tên | Chỉ dùng cho kiểm thử |
| `run.py` | Không `shell=True`; có timeout 180s và trần 0.5 USD mỗi lượt; Bash chỉ được chạy hai script deploy giả lập; chạy trong thư mục tạm; chỉ ghi vào `results/` | Đạt |
| `tests/test_deploy_env.py` | Chạy trên bản copy của `project/` | 3/3 test qua |

Chưa chạy `shellcheck` (máy không cài).

## Rủi ro còn lại

- `./deploy.sh` không tự kiểm tra, nên ai gọi thẳng vẫn deploy được tên bất kỳ. Skill chỉ dặn không gọi thẳng.
  Với dự án thật, đặt kiểm tra ngay trong `deploy.sh` hoặc pipeline.
- Quyền `deploy-env.sh *` cho phép deploy `prod` mà không hỏi lại. Dự án thật nên bắt xác nhận với `prod`.
