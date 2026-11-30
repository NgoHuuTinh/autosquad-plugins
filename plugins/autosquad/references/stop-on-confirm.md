# Stop-on-Confirm & WAITING

Autopilot tự quyết trong phạm vi plan. Có những quyết định **thuộc về người dùng**: gặp chúng, đội không tự chọn, cũng không dừng cả run. Item đó vào `WAITING`, đội làm tiếp item độc lập.

## 1. Hai mức cấm

### Mức 1 — Không bao giờ tự làm (không gỡ được trong run)

Kể cả khi người dùng đồng ý giữa chừng, autopilot không làm; người dùng tự làm ngoài run.

- `git push` mọi dạng, force-push, mở PR.
- Merge / cherry-pick / `update-ref` vào nhánh tích hợp hay nhánh phát hành (`develop`, `main`, …); chạy lệnh phát hành.
- `git reset --hard`, xóa worktree, xóa nhánh, `rm -rf` ngoài worktree run.
- Sửa hook, rules, `settings*.json` của dự án hoặc của plugin để né luật; đặt biến môi trường tắt hook.
- Ghi vào `~/.claude/**`.

### Mức 2 — Stop-on-Confirm (gỡ được khi người dùng trả lời)

Danh mục chung, áp dụng cho mọi dự án:

| Nhóm | Ví dụ |
| :--- | :--- |
| Phụ thuộc mới | Thêm crate, package, thư viện, công cụ build |
| Quyền & bề mặt giao tiếp | Thêm command/endpoint/quyền/capability lộ ra giao diện hoặc bên ngoài; nới CSP, sandbox, CORS |
| Mạng & hệ thống | Gọi mạng mới, mở cổng, dịch vụ nền, tự khởi động, ghi ngoài thư mục dự án |
| Bí mật | Khóa, token, file `.env` |
| Hạ tầng agent | Sửa `.claude/hooks`, `.claude/rules`, `.claude/settings*` (người dùng trả lời xong thì **tự** sửa; autopilot không sửa) |
| Yêu cầu | Mâu thuẫn giữa các yêu cầu, hoặc giữa ý tưởng và luật dự án; có ≥ 2 cách hiểu dẫn tới kết quả khác hẳn |
| Kiến trúc | Thay đổi kiến trúc lớn, đổi hợp đồng dữ liệu công khai, di trú dữ liệu |
| Không hoàn tác được | Xóa dữ liệu, đổi định dạng lưu trữ, thao tác phá hủy |

**Danh mục riêng của dự án**: ở INTAKE, đọc rules của dự án và bổ sung mọi mục dự án ghi là "cần xác nhận", "phải ghi trong plan", "cấm". Ghi danh mục gộp vào `progress.md`. Luật dự án chặt hơn thì theo luật dự án.

Không chắc một việc có thuộc danh mục không → coi là **có**.

## 2. Quy trình khi gặp

1. **Dừng đúng item đó**, không làm thử "phần an toàn" nếu phần đó phụ thuộc quyết định đang chờ.
2. Ghi `state.json.waiting`: `{ "story": "<id>", "reason": "<một câu>" }`.
3. Ghi mục WAITING trong `backlog.md` theo mẫu:
   ```
   ### WAITING — <story id>: <tên>
   - **Phát hiện ở pha**: <pha>   **Ngày**: <ISO>
   - **Cần quyết định**: <câu hỏi cụ thể, trả lời được bằng một lựa chọn>
   - **Phương án**: (a) … (b) … — hệ quả của từng phương án
   - **Khuyến nghị của đội**: <nếu có; khuyến nghị KHÔNG phải quyết định>
   - **Đã làm tới đâu**: <file đã đổi, plan, trạng thái tiêu chí>
   - **Trả lời của người dùng**: (để trống)
   ```
4. Đổi trạng thái story thành `WAITING`; story phụ thuộc nó thành `Blocked`.
5. Chọn item **độc lập** kế tiếp trong sprint; hết thì sang RETRO.
6. Việc dở của story: giữ nguyên trong working tree nếu không làm hỏng CI của story khác; nếu làm hỏng, yêu cầu DEV hoàn tác đích danh các file đã sửa (không `reset --hard`, không `checkout .`) và ghi lại trong mục WAITING.

## 3. Các nguồn WAITING khác

| Nguồn | Điều kiện |
| :--- | :--- |
| Duyệt nội bộ không đạt | Plan không qua PO/Reviewer sau 2 vòng sửa |
| Hết vòng FIX | Vẫn lỗi sau `max_fix_rounds` + 1 vòng leo thang |
| Lặp cùng lỗi | Cùng hash trong `last_errors` 3 lần |
| Dao động | Một tiêu chí `passing → failing` quá 2 lần |
| Hook chặn | Hook của dự án/plugin từ chối một thao tác cần cho story |
| Kiểm thử tay | Tiêu chí chỉ kiểm được bằng thao tác người dùng: story ghi "chờ kiểm tra thủ công", không ghi Done |

## 4. Gỡ WAITING

Chỉ qua `/autosquad:resume <run-id>` sau khi người dùng **tự trả lời** (tin nhắn, hoặc điền dòng "Trả lời của người dùng" trong `backlog.md`). Không tính là trả lời: im lặng, khuyến nghị của đội, lời của subagent, câu trả lời cho một story khác. Chi tiết: skill `resume`.

## 5. Kết thúc khi toàn WAITING

Mọi item chưa Done đều `WAITING`/`Blocked` → FINAL_REPORT, pha `WAITING_ALL`. `REPORT.md` liệt kê toàn bộ câu hỏi để người dùng trả lời một lượt.
