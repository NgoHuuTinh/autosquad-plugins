# Sprint <n> — Run `<run-id>`

- **Bắt đầu**: <ISO-8601>   **Kết thúc**: <ISO-8601 | đang chạy>
- **Mục tiêu sprint**: <một câu, đo được>

## 1. Story đã chọn (tối đa 3)

| Thứ tự | Story | Lý do chọn | Phụ thuộc | Plan | Kết quả |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | S1 — <tên> | <giá trị/rủi ro/công sức> | — | <đường dẫn> | Done / WAITING / chuyển sprint sau |

## 2. Ngân sách khi bắt đầu sprint

| Giới hạn | Đã dùng | Tối đa |
| :--- | :--- | :--- |
| Sprint | | |
| Story | | |
| Giờ | | |

## 3. Nhật ký story

### S1 — <tên>
| Pha | Kết quả | Ghi chú |
| :--- | :--- | :--- |
| PLAN | | |
| INTERNAL_APPROVAL | PO: … / Reviewer: … | số vòng sửa plan |
| BUILD | | |
| TEST ⇄ FIX | | số vòng FIX, có leo thang model không |
| REVIEW | APPROVED / REJECTED | |
| STORY_DONE | commit của run: đã tạo / đã cập nhật (`git commit --amend`) / chưa commit được | không ghi hash; xem `git log --oneline <nhánh tích hợp>..<nhánh của run>` |

## 4. Sprint Review
- **Mục tiêu sprint**: đạt / đạt một phần / không đạt — <vì sao>
- **Done**: <danh sách>
- **WAITING**: <danh sách + lý do>
- **Chuyển sprint sau**: <danh sách>
- **Tiêu chí**: <passing>/<tổng> của sprint (đọc từ `features.json`)

## 5. Retro
- **Tốt**: <…>
- **Chưa tốt**: <điều gì tốn vòng FIX, tiêu chí nào khó kiểm chứng>
- **Định tuyến model**: <nhận xét từ `model-log.md`>
- **Đề xuất** (đã ghi vào `harness-proposals.md`): <…>
- **Item mới phát sinh** (đã thêm vào backlog): <…>
