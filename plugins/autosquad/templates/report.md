# Báo Cáo Nghiệm Thu — Run `<run-id>`

> **Chốt Chặn 2**: run đã dừng ở đây. Đội **không** push, **không** gộp vào nhánh tích hợp, **không** phát hành. Mọi thay đổi nằm trên nhánh `<feat/auto-slug>` trong một commit duy nhất của run (cục bộ, chưa push), chờ bạn quyết định. Trường hợp chưa commit được: xem Mục 7.

- **Ý tưởng gốc**: > <nguyên văn>
- **Kết thúc với pha**: `DONE | WAITING_ALL | BUDGET_EXHAUSTED | STALLED` — <một câu lý do>
- **Worktree**: `<đường dẫn tuyệt đối>`   **Nhánh**: `<feat/auto-slug>`
- **Thời gian**: <started_at> → <kết thúc> (<x> giờ)

## 1. Tóm tắt
<3–5 câu: đã làm được gì so với tầm nhìn, còn thiếu gì.>

## 2. Kết quả theo story

Mỗi task (mọi story, kể cả WAITING/Blocked và item `fix` phát sinh) liệt kê đường dẫn plan trong `docs/plans/`.

| Story | Trạng thái | Tiêu chí passing | Vòng FIX | Plan (`docs/plans/…`) |
| :--- | :--- | :--- | :--- | :--- |
| S1 — <tên> | Done | 2/2 | 1 | `docs/plans/<YYYYMMDD_slug>.md` |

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

- Cả run nằm trong một commit duy nhất trên `<feat/auto-slug>` so với `<nhánh tích hợp>`, message có dòng `Autosquad-Run: <run-id>`. Xem bằng lệnh:
  ```
  git -C <worktree> log --oneline <nhánh tích hợp>..<feat/auto-slug>
  ```
  File này nằm trong chính commit đó và commit được cập nhật bằng `git commit --amend` (hash đổi mỗi lần), nên không ghi hash ở đây.
- Kết quả bước kiểm trước mốc commit: <tạo commit mới | cập nhật commit của run | chưa commit được — HEAD không phải commit của run: hiện trạng + việc cần bạn làm (xem Mục 3)>
- Thay đổi chưa commit còn trong working tree: <không có | danh sách + lý do, ví dụ mã/test của story chưa Done>
- Đã xác nhận: không có push; nhánh tích hợp không đổi.

## 8. Điểm lệch & rủi ro còn lại
- <điểm lệch so với plan, giả định chưa kiểm chứng, phát hiện của Reviewer chưa xử lý>

## 9. Đề xuất cải tiến
Xem [harness-proposals.md](harness-proposals.md). Đội không tự áp dụng.

## 10. Bước tiếp theo (bạn tự chạy)

1. Xem diff: `git -C <worktree> diff <nhánh tích hợp>...HEAD`
2. Chấp nhận → chạy lệnh phát hành của dự án trong worktree này: `<ví dụ: /release-pr>`
3. Chưa chấp nhận → góp ý rồi `/autosquad:resume <run-id>`, hoặc bỏ nhánh.
