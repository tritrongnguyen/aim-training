# skill_tests

Test nhỏ cho skill `java-code-review`, chạy trước khi chia sẻ cho team.

- **Kích hoạt:** 2 ca nên kích hoạt, 2 ca không nên (có 1 ca Python gần giống).
- **Baseline và so sánh:** 2 file Java (1 có SQL injection, 1 sạch). Mỗi file chạy 2 lần: không có skill và có skill.

## Chạy

```bash
python3 -m unittest discover -s skill_tests/tests        # kiểm tra script, không tốn API
python3 skill_tests/run.py --dry-run                      # xem số lần gọi
python3 skill_tests/run.py --runs 1                       # chạy nhanh
python3 skill_tests/run.py --runs 3                       # trước khi share
```

Cần Claude Code CLI (`claude`) đã đăng nhập. Mỗi lần gọi có trần 0.5 USD. Kết quả lưu ở `skill_tests/results/` (git-ignored).

## Review script

`run.py` chỉ dùng thư viện chuẩn Python, không dùng `shell=True`, có timeout, không ghi file ngoài `results/` và thư mục tạm. Unit test nằm ở `tests/`.

## Giới hạn

- Chấm điểm bằng regex: kiểm tra có nêu đúng lỗi và mức độ nghiêm trọng, không kiểm tra cách sửa. Đọc tay output trong `results/` nếu cần.
- Với 1–2 lần chạy, kết quả chỉ mang tính tham khảo.
