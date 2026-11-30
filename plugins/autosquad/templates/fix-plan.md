# Mẫu một mục `## Nhật ký FIX` (thêm vào plan story)

Mỗi vòng FIX **không tạo file plan mới**: SM thêm đúng một mục theo mẫu dưới vào phần `## Nhật ký FIX` ở cuối **plan của story** (`docs/plans/YYYYMMDD_<slug>.md`, đường dẫn trong `state.json.stories.<id>.plan_path`), rồi giao DEV. DEV đọc toàn bộ nhật ký trước khi sửa. Plan là hồ sơ đầy đủ của task (R8.5).

Phần `## Nhật ký FIX` nằm cuối plan, ngay sau mục rủi ro/Stop-on-Confirm; chưa có vòng nào thì để trống. Chép mẫu dưới đây, thay các `<…>`:

```markdown
### Vòng <n>/<tối đa> — <ISO-8601>

- **Pha**: FIX   **Model DEV**: <model> — <mặc định | leo thang vì …>
- **Lỗi quan sát được**
  - Lệnh: `<lệnh đã chạy>`   Tiêu chí bị ảnh hưởng: <id trong features.json>
  - Thông báo lỗi chính (rút gọn, ≤ 20 dòng):
    ```
    <output>
    ```
  - Hash lỗi: `<sha1>`   Số lần đã gặp hash này: <n>
- **Giả thuyết** (phải khác các vòng trước): <nguyên nhân gốc nghi ngờ>
- **Bước sửa**: 1. <bước cụ thể, file cụ thể>
- **Kiểm chứng sau khi sửa**: `<verify_cmd>` → exit 0; `<lệnh CI của dự án>` → PASS
- **Kết quả** (SM điền sau TEST): PASS / FAIL — <hash lỗi mới nếu có> — bước kế: REVIEW | FIX vòng kế | leo thang | WAITING
```

## Ràng buộc cho DEV khi sửa theo một mục
- Không sửa/nới test hay `verify_cmd` để qua; test sai thật thì dừng và báo lại.
- Không thêm phụ thuộc/quyền ngoài plan gốc. Cần thứ đó → báo lại để ghi WAITING.
- Không mở rộng phạm vi plan gốc (dòng duyệt AUTOPILOT vẫn áp dụng). Không commit, không push.
- Không lặp lại cách sửa đã ghi ở các vòng trước với kết quả FAIL.
