# Backlog — Run `<run-id>`

- **Tầm nhìn**: [vision.md](vision.md)
- **Cập nhật lần cuối**: <ISO-8601> (pha <phase>)

Trạng thái: `Ready` · `In Progress` · `Done` · `WAITING` (chờ người dùng) · `Blocked` (chờ story khác) · `Cancelled`
Điểm: giá trị / rủi ro / công sức, thang 1–5.

## Tổng quan

| ID | Epic | Story | Loại | Giá trị | Rủi ro | Công sức | Phụ thuộc | Trạng thái | Sprint | Plan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| S1 | E1 | <tên ngắn> | feat | 5 | 2 | 2 | — | Ready | — | <docs/plans/YYYYMMDD_slug.md khi đã có> |

## Epic E1: <tên epic>

### S1 — <tên story>
- **User story**: Là <vai>, tôi muốn <việc>, để <lợi ích>.
- **Loại**: feat | fix | refactor | docs
- **Tiêu chí chấp nhận** (mỗi tiêu chí kiểm chứng được bằng lệnh; id khớp `features.json`):
  - `S1-AC1`: <điều kiện quan sát được>
  - `S1-AC2`: <…>
- **Vùng mã dự kiến chạm**: <module/thư mục>
- **Phụ thuộc**: <story khác, hoặc —>
- **Ghi chú Stop-on-Confirm**: <không có | mục nào>
- **Plan**: <đường dẫn plan trong `docs/plans/` khi đã có — mọi story đều có plan>

## WAITING — cần người dùng quyết định

<!-- Mỗi mục theo mẫu dưới; xóa ví dụ khi dùng. -->

### WAITING — <story id>: <tên>
- **Phát hiện ở pha**: <pha>   **Ngày**: <ISO-8601>
- **Cần quyết định**: <câu hỏi cụ thể>
- **Phương án**: (a) … (b) … — hệ quả từng phương án
- **Khuyến nghị của đội**: <khuyến nghị không phải quyết định>
- **Đã làm tới đâu**: <file đã đổi, plan, trạng thái tiêu chí>
- **Trả lời của người dùng**:

## Sau run này
- <story vượt ngân sách hoặc ngoài phạm vi, để người dùng cân nhắc cho run sau>
