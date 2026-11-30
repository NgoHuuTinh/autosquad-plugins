# Fix Plan — <story id>, vòng <n>/<tối đa>

- **Run**: `<run-id>`   **Pha**: FIX   **Ngày**: <ISO-8601>
- **Plan gốc của story**: <đường dẫn> (dòng duyệt AUTOPILOT vẫn áp dụng; fix không được mở rộng phạm vi plan)
- **Model DEV vòng này**: <model> — <mặc định | leo thang vì …>

## 1. Lỗi quan sát được
- **Lệnh**: `<lệnh đã chạy>`
- **Tiêu chí bị ảnh hưởng**: <id trong features.json>
- **Thông báo lỗi chính** (rút gọn, ≤ 20 dòng):
  ```
  <output>
  ```
- **Hash lỗi**: `<sha1>`   **Số lần đã gặp hash này**: <n>

## 2. Đã thử ở vòng trước
| Vòng | Giả thuyết | Thay đổi | Kết quả |
| :--- | :--- | :--- | :--- |
| | | | |

## 3. Giả thuyết vòng này
<Nguyên nhân gốc nghi ngờ. Phải khác các vòng trước.>

## 4. Việc cần làm
1. <bước cụ thể, file cụ thể>

## 5. Ràng buộc
- Không sửa/nới test hay `verify_cmd` để qua; test sai thật thì dừng và báo lại.
- Không thêm phụ thuộc/quyền ngoài plan gốc. Cần thứ đó → báo lại để ghi WAITING.
- Không commit, không push.

## 6. Kiểm chứng sau khi sửa
- `<verify_cmd>` → exit 0
- `<lệnh CI của dự án>` → PASS

## 7. Kết quả (SM điền sau TEST)
- PASS / FAIL — <hash lỗi mới nếu có> — bước kế: REVIEW | FIX vòng kế | leo thang | WAITING
