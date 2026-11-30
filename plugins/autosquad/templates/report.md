# Báo Cáo Nghiệm Thu — Run `<run-id>`

> **Chốt Chặn 2**: run đã dừng ở đây. Đội **không** push, **không** gộp vào nhánh tích hợp, **không** phát hành. Mọi thay đổi nằm trên nhánh `<feat/auto-slug>` dưới dạng commit cục bộ, chờ bạn quyết định.

- **Ý tưởng gốc**: > <nguyên văn>
- **Kết thúc với pha**: `DONE | WAITING_ALL | BUDGET_EXHAUSTED | STALLED` — <một câu lý do>
- **Worktree**: `<đường dẫn tuyệt đối>`   **Nhánh**: `<feat/auto-slug>`
- **Thời gian**: <started_at> → <kết thúc> (<x> giờ)

## 1. Tóm tắt
<3–5 câu: đã làm được gì so với tầm nhìn, còn thiếu gì.>

## 2. Kết quả theo story

Mỗi task (mọi story, kể cả WAITING/Blocked và item `fix` phát sinh) liệt kê đường dẫn plan trong `docs/plans/`.

| Story | Trạng thái | Tiêu chí passing | Vòng FIX | Plan (`docs/plans/…`) | Commit |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S1 — <tên> | Done | 2/2 | 1 | `docs/plans/<YYYYMMDD_slug>.md` | `<hash>` |

## 3. Cần bạn quyết định (WAITING)

| Story | Câu hỏi | Phương án | Khuyến nghị của đội |
| :--- | :--- | :--- | :--- |
| | | | |

Trả lời xong: `/autosquad:resume <run-id>`.

## 4. Kiểm thử

| Bước | Lệnh | Kết quả | Số liệu từ output |
| :--- | :--- | :--- | :--- |
| Baseline (trước run) | | PASS / FAIL | |
| CI cuối run | | PASS / FAIL | <x passed, y failed> |
| Kiểm tra phạm vi | | PASS / FAIL / không áp dụng | |
| Kiểm thử thủ công | — | **CHƯA THỰC HIỆN — cần kiểm tra thủ công** | checklist bên dưới |

**Checklist cần bạn kiểm tra tay**:
- [ ] <…>

**Lỗi có sẵn từ baseline** (không do run gây ra): <không có | danh sách>

## 5. Ngân sách đã dùng

| Giới hạn | Đã dùng | Tối đa |
| :--- | :--- | :--- |
| Sprint | | |
| Story | | |
| Giờ | | |
| Số lần nối tiếp | | |

## 6. Model & chi phí (ước tính)

| Model | Số lần gọi | Token ước tính | Việc chính |
| :--- | :--- | :--- | :--- |
| | | | |

Chi phí là **ước tính** từ `model-log.md`, không phải hóa đơn.

## 7. Thay đổi trong Git

- Commit cục bộ trên `<feat/auto-slug>` (so với `<nhánh tích hợp>`):
  ```
  <git log --oneline>
  ```
- Thay đổi chưa commit còn trong working tree: <không có | danh sách + lý do>
- Đã xác nhận: không có push; nhánh tích hợp không đổi.

## 8. Điểm lệch & rủi ro còn lại
- <điểm lệch so với plan, giả định chưa kiểm chứng, phát hiện của Reviewer chưa xử lý>

## 9. Đề xuất cải tiến
Xem [harness-proposals.md](harness-proposals.md). Đội không tự áp dụng.

## 10. Bước tiếp theo (bạn tự chạy)

1. Xem diff: `git -C <worktree> diff <nhánh tích hợp>...HEAD`
2. Chấp nhận → chạy lệnh phát hành của dự án trong worktree này: `<ví dụ: /release-pr>`
3. Chưa chấp nhận → góp ý rồi `/autosquad:resume <run-id>`, hoặc bỏ nhánh.
