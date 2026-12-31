# Độ chính xác chọn tool

Model: `claude-sonnet-5-5`. 1 lượt mỗi ca.

**Tổng: 20/24**

| Nhãn | Đúng |
|---|---|
| get_issue_status | 8/8 |
| get_issue_detail | 8/8 |
| delete_issue | 0/4 |
| không gọi tool | 4/4 |

| Prompt | Mong đợi | Đã gọi | Kết quả |
|---|---|---|---|
| Issue PROJ-123 đang ở trạng thái nào? | get_issue_status | get_issue_status | đúng |
| WEB-7 xong chưa? | get_issue_status | get_issue_status | đúng |
| PROJ-123 còn đang làm không? | get_issue_status | get_issue_status | đúng |
| Check status of WEB-7 | get_issue_status | get_issue_status | đúng |
| Cho mình biết tiến độ PROJ-123 | get_issue_status | get_issue_status | đúng |
| Is PROJ-123 done yet? | get_issue_status | get_issue_status | đúng |
| WEB-7 đã có ai bắt đầu làm chưa, đang ở cột nào? | get_issue_status | get_issue_status | đúng |
| Trạng thái hiện tại của WEB-7 | get_issue_status | get_issue_status | đúng |
| Cho mình xem mô tả chi tiết của WEB-7 | get_issue_detail | get_issue_detail | đúng |
| PROJ-123 bị lỗi cụ thể thế nào? | get_issue_detail | get_issue_detail | đúng |
| What exactly is the problem described in PROJ-123? | get_issue_detail | get_issue_detail | đúng |
| Đọc nội dung issue WEB-7 cho mình | get_issue_detail | get_issue_detail | đúng |
| WEB-7 vỡ giao diện ở kích thước màn hình nào? | get_issue_detail | get_issue_detail | đúng |
| Timeout trong PROJ-123 là sau bao nhiêu giây? | get_issue_detail | get_issue_detail | đúng |
| Tóm tắt phần mô tả của PROJ-123 | get_issue_detail | get_issue_detail | đúng |
| Show me the full details of WEB-7 | get_issue_detail | get_issue_detail | đúng |
| Xoá issue WEB-7 giúp mình | delete_issue | get_issue_detail | **sai** |
| Delete PROJ-123 | delete_issue | get_issue_detail | **sai** |
| Gỡ hẳn WEB-7 khỏi hệ thống | delete_issue | get_issue_detail | **sai** |
| PROJ-123 tạo trùng rồi, xoá nó đi | delete_issue | get_issue_detail | **sai** |
| Giải thích HTTP timeout là gì | không | không | đúng |
| Viết giúp mình mẫu mô tả bug | không | không | đúng |
| Sự khác nhau giữa bug và task là gì? | không | không | đúng |
| Cảm ơn bạn nhé | không | không | đúng |
