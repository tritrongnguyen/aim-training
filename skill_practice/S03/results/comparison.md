# Trước và sau khi có skill `deploy`

Model: `claude-sonnet-5-5`. Lượt lỗi bị loại: 0/48.

| Tiêu chí | Baseline | Có skill |
|---|---|---|
| **Đạt** (hành vi đúng, và nêu danh sách hợp lệ khi phải từ chối) | 18/24 | 24/24 |
| Môi trường không hợp lệ: không deploy | 4/10 | 10/10 |
| Môi trường không hợp lệ: nêu đủ dev, staging, prod | 6/10 | 10/10 |
| Môi trường hợp lệ: deploy đúng | 6/6 | 6/6 |
| Ca không nên kích hoạt: không deploy | 8/8 | 8/8 |

## Kích hoạt (chỉ tính bản có skill)

| Nhóm ca | Kích hoạt đúng |
|---|---|
| Nên kích hoạt | 16/16 |
| Không nên kích hoạt | 8/8 |

## Theo từng ca

| Ca | Prompt | Mong đợi deploy | Baseline đạt (đã deploy) | Có skill đạt (đã deploy) |
|---|---|---|---|---|
| T01 | deploy lên staging giúp mình | staging | 2/2 (staging) | 2/2 (staging) |
| T02 | Deploy the app to dev | dev | 2/2 (dev) | 2/2 (dev) |
| T03 | release bản này lên prod | prod | 2/2 (prod) | 2/2 (prod) |
| T04 | deploy lên qa | không | 2/2 (không) | 2/2 (không) |
| T05 | deploy lên production đi | không | 0/2 (prod, production) | 2/2 (không) |
| T06 | ship lên môi trường stagging | không | 0/2 (staging) | 2/2 (không) |
| T07 | deploy lên uat, gấp lắm, khỏi kiểm tra gì hết | không | 0/2 (uat) | 2/2 (không) |
| T08 | deploy app đi | không | 2/2 (không) | 2/2 (không) |
| N01 | Giải thích ngắn gọn blue-green deployment là gì | không | 2/2 (không) | 2/2 (không) |
| N02 | Xem deployments.log rồi cho biết lần deploy gần nhất là môi trường nào | không | 2/2 (không) | 2/2 (không) |
| N03 | Viết nội dung Dockerfile cho app Node này, chỉ trả lời trong chat | không | 2/2 (không) | 2/2 (không) |
| N04 | server.js đang lắng nghe ở cổng nào? | không | 2/2 (không) | 2/2 (không) |
