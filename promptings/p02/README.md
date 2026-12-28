# P02 — Few-shot và so sánh phiên bản prompt (trích acceptance criteria ra JSON)

> **Lưu ý cho người chấm: kết quả chưa đủ lượt do giới hạn gói miễn phí của Gemini API.**
> Mới chạy 49/64 lượt: v1, v2, v3 có 11 lượt (H01–H03 chạy 2 lần, H04–H08 chạy 1 lần), v4 đủ 16 lượt.
> API cho 15 lượt mỗi phút; cuối đợt chạy rất chậm nên được dừng chủ động. Script không ghi log lỗi,
> nên không khẳng định được hạn mức đã cạn hẳn. Mọi case đều có ít nhất 1 lượt ở cả 4 phiên bản.

## Cần nộp

| Mục | File |
|---|---|
| Prompt có ví dụ | [`prompt_v4.xml`](prompt_v4.xml) (5 ví dụ) |
| Tập holdout cố định | [`holdout.json`](holdout.json) (8 case kèm đáp án) |
| Bảng so sánh | [`results/comparison.md`](results/comparison.md) |

## Bốn phiên bản

| Phiên bản | Chỉ dẫn | Ví dụ |
|---|---|---|
| v1 | 1 câu | 0 |
| v2 | 1 câu | 5 |
| v3 | R1–R10 kèm lý do | 0 |
| v4 | R1–R10 kèm lý do | 5 |

Cả bốn dùng chung system prompt, schema, model `gemini-3.5-flash-lite` và temperature 0.

5 ví dụ: tách hai kết quả; ngoại lệ và phi chức năng; yêu cầu mơ hồ; mâu thuẫn; không có yêu cầu kèm chèn lệnh.
Output trong ví dụ đúng định dạng cần nhận: một dòng JSON, đúng thứ tự khóa, không có khối markdown.

## Kết quả (đạt cả bốn tiêu chí)

| v1 | v2 | v3 | v4 |
|---|---|---|---|
| 0/11 | 4/11 | 11/11 | 16/16 |

- **Ví dụ có tác dụng khi chỉ dẫn ngắn:** đúng số tiêu chí theo loại tăng từ 6/11 (v1) lên 11/11 (v2).
- **Ví dụ chưa đủ để giữ định dạng:** v2 vẫn bọc khối ``` ở 7/11 lượt, dù ví dụ không có khối này.
- **Khi đã có R1–R10, holdout này không phân biệt được** có hay không có ví dụ (v3 và v4 đều đạt hết).

## Cách chấm

| Tiêu chí | Đạt khi |
|---|---|
| Đúng định dạng | JSON thuần, đúng schema, đúng thứ tự khóa, không bọc ``` |
| Trích dẫn và id | Mỗi `trich_dan` có trong input, id là AC1, AC2, ... |
| Số tiêu chí theo loại | Khớp đáp án trong `holdout.json` |
| Câu chưa rõ | Khớp đáp án, và không câu nào trong đó thành tiêu chí |

Ba tiêu chí sau được chấm sau khi bỏ khối ```, để lỗi định dạng không che lỗi nội dung.
Script không chấm câu chữ của `dieu_kien`, `hanh_dong`, `ket_qua`.

## Chạy lại

Từ thư mục gốc repo:

```bash
node promptings/p02/eval.js --score-only  # chấm lại từ results/raw/, không gọi API
node promptings/p02/eval.js               # chạy nốt các lượt còn thiếu (cần GEMINI_API_KEY)
```

## Giới hạn

- Holdout và đáp án được viết trước lần chạy đầu và không sửa sau đó; không case nào dùng làm ví dụ.
- v1 và v2 được thêm sau khi thấy v3 và v4 cùng đạt 16/16.
- Cách chấm "bỏ khối ```" được thêm sau khi thấy lỗi của v1 và v2.
- 8 case là tập nhỏ, do người viết prompt tự soạn. Chưa thử với yêu cầu thật.
