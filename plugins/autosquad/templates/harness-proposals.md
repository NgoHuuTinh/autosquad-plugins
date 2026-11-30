# Đề Xuất Cải Tiến Harness — Run `<run-id>`

> Do RETRO sinh ra. **Chỉ người dùng áp dụng.** Đội autosquad không tự sửa hook, rules, settings, bảng định tuyến model hay template của plugin.

## Cách đọc
Mỗi đề xuất nêu bằng chứng từ run (story, vòng FIX, dòng trong `model-log.md`), thay đổi cụ thể, và rủi ro. Đề xuất không có bằng chứng thì không ghi.

| # | Loại | Đề xuất | Bằng chứng từ run | File cần sửa (người dùng sửa) | Rủi ro / đánh đổi | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| H1 | Định tuyến model | <ví dụ: việc loại X nên bắt đầu ở sonnet thay vì haiku> | <S2: haiku thất bại 2 lần cùng lỗi, sonnet qua ngay> | <bảng định tuyến của dự án> | <tăng token cho loại việc này> | Đề xuất |

**Loại**: Định tuyến model · Checklist/tiêu chí · Test mẫu / `verify_cmd` · Stop-on-Confirm · Template · Hook/guardrail · Tài liệu dự án

**Trạng thái** (người dùng cập nhật): Đề xuất · Đã áp dụng · Từ chối

## Ghi chú theo sprint

### Sprint <n>
- <quan sát chưa đủ bằng chứng để thành đề xuất, để theo dõi ở run sau>
