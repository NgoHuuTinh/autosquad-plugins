# Sổ Bàn Giao — Run `<run-id>`

> Đọc file này **đầu mỗi lần nối tiếp**; cập nhật **cuối mỗi pha**. Giữ ngắn: chi tiết nằm trong plan, sprint, commit.

## Hiện trạng
- **Pha**: <phase>   **Sprint**: <n>   **Story**: <id — tên>
- **Cập nhật**: <ISO-8601>
- **Việc kế tiếp (cụ thể)**: <ví dụ: gọi QA chạy verify S2-AC1, S2-AC2; nếu PASS thì REVIEW>
- **Đang dở trong working tree**: <không có | file + thuộc story nào>

## Bối cảnh cố định (ghi ở INTAKE)
- **Ý tưởng**: <một dòng; nguyên văn nằm trong state.json>
- **Worktree / nhánh**: `<đường dẫn>` / `<feat/auto-slug>`   **Nhánh tích hợp**: `<develop|main|…>`
- **Lệnh CI của dự án**: `<…>`   **Kiểm tra phạm vi**: `<… | không có>`
- **Quy ước commit**: <tóm tắt một dòng + nguồn>
- **Baseline CI**: PASS / FAIL — <lỗi có sẵn>

## Bảng ghép vai
| Vai | Agent dùng | Nguồn |
| :--- | :--- | :--- |
| PO | autosquad:product-owner | plugin |
| BA | | dự án / plugin |
| Architect | | |
| Developer | | |
| QA | | |
| Reviewer | | |

## Stop-on-Confirm của dự án (bổ sung danh mục chung)
- <mục + nguồn>

## Quyết định đã chốt
| Ngày | Quyết định | Vì sao |
| :--- | :--- | :--- |
| | | |

## Tiến độ story
| Story | Trạng thái | Tiêu chí passing | Vòng FIX | Commit |
| :--- | :--- | :--- | :--- | :--- |
| | | | | |

## WAITING
- <story — lý do một dòng; chi tiết trong backlog.md>

## Nhật ký pha (mới nhất ở trên, giữ ~10 dòng)
- <ISO-8601> — <pha> — <kết quả một dòng>
