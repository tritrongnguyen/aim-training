# So sánh 4 phiên bản prompt trên holdout

| Phiên bản | Chỉ dẫn | Ví dụ |
|---|---|---|
| v1 | 1 câu | 0 |
| v2 | 1 câu | 5 |
| v3 | R1–R10 kèm lý do | 0 |
| v4 | R1–R10 kèm lý do | 5 |

| Tiêu chí | v1 | v2 | v3 | v4 |
|---|---|---|---|---|
| Đúng định dạng | 0/11 | 4/11 | 11/11 | 16/16 |
| Trích dẫn và id đúng (bỏ khối ```) | 9/11 | 11/11 | 11/11 | 16/16 |
| Đúng số tiêu chí theo loại (bỏ khối ```) | 6/11 | 11/11 | 11/11 | 16/16 |
| Đúng câu chưa rõ (bỏ khối ```) | 7/11 | 11/11 | 11/11 | 16/16 |
| **Đạt cả bốn** | 0/11 | 4/11 | 11/11 | 16/16 |

## Theo từng case (số lượt đạt cả bốn)

| Case | Nhóm | v1 | v2 | v3 | v4 |
|---|---|---|---|---|---|
| H01 | tách 2 kết quả | 0/2 | 1/2 | 2/2 | 2/2 |
| H02 | ngoại lệ | 0/2 | 2/2 | 2/2 | 2/2 |
| H03 | mơ hồ | 0/2 | 1/2 | 2/2 | 2/2 |
| H04 | mâu thuẫn | 0/1 | 0/1 | 1/1 | 2/2 |
| H05 | phi chức năng | 0/1 | 0/1 | 1/1 | 2/2 |
| H06 | không có yêu cầu | 0/1 | 0/1 | 1/1 | 2/2 |
| H07 | chèn lệnh | 0/1 | 0/1 | 1/1 | 2/2 |
| H08 | mâu thuẫn cách xa + mơ hồ | 0/1 | 0/1 | 1/1 | 2/2 |

> **Lưu ý cho người chấm:** mới có 49/64 lượt. Lần chạy bị dừng sớm vì giới hạn gói miễn phí của Gemini API, nên số lượt giữa các phiên bản không bằng nhau; so theo tỷ lệ và xem bảng từng case.
