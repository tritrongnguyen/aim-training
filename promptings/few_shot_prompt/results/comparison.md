# So sánh few-shot prompt: v1 (p02) và v2 (p02_updated)

Holdout: `holdout.json`, SHA-256 `160eb8155daa8e64c01ccee7c148d05172b5b5fde93101e8672c85fbb68396b1`. Không đổi giữa hai phiên bản.
Số lần chạy mỗi ca: 2. Model và khóa lấy từ `.env` qua `call.js`.

| Ca | v1 điểm TB | v2 điểm TB | v1 biên dịch được | v2 biên dịch được |
|----|-----------|-----------|------------------|------------------|
| H01 | 100% | 100% | 2/2 | 2/2 |
| H02 | 90% | 80% | 2/2 | 1/2 |
| H03 | 100% | 100% | 2/2 | 2/2 |
| H04 | 100% | 100% | 2/2 | 2/2 |
| H05 | 100% | 100% | 2/2 | 2/2 |
| H06 | 100% | 100% | 2/2 | 2/2 |
| **Tổng** | **98%** | **97%** | **12/12** | **11/12** |

Điểm = số kiểm tra đạt / 5. Năm kiểm tra: biên dịch bằng javac, đủ tên class/interface/factory, có IllegalArgumentException, có Javadoc (@param, @return), có method main.

Lưu ý: holdout chỉ có 6 ca và mỗi ca chạy vài lần, nên chênh lệch nhỏ có thể do ngẫu nhiên. Kiểm tra bằng javac và tên class là kiểm tra tự động, không đánh giá chất lượng thiết kế.
