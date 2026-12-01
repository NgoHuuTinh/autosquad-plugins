# Đề Xuất Cải Tiến Harness — Run `r20261202-1`

> Do RETRO sinh ra. **Chỉ người dùng áp dụng.** Đội autosquad không tự sửa hook, rules, settings, bảng định tuyến model hay template của plugin.

## Cách đọc
Mỗi đề xuất nêu bằng chứng từ run (story, vòng FIX, dòng trong `model-log.md`), thay đổi cụ thể, và rủi ro. Đề xuất không có bằng chứng thì không ghi.

| # | Loại | Đề xuất | Bằng chứng từ run | File cần sửa (người dùng sửa) | Rủi ro / đánh đổi | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| H1 | Hook/guardrail | Cưỡng chế tất định "tối đa 1 commit": `guard.mjs` từ chối `git commit` **không** có `--amend` khi `git rev-list --count <nhánh tích hợp>..HEAD` ≥ 1 trên nhánh `feat/auto-*`; hoặc Stop hook kiểm count = 1 khi pha kết thúc | S1 chỉ đổi tài liệu playbook (vision §4, rủi ro "SM vẫn có thể lỡ tạo commit thứ hai"); run này đạt 1 commit nhờ SM tự tuân thủ, không có lớp cưỡng chế | `plugins/autosquad/hooks/guard.mjs` (+ test) | Guard phải biết tên nhánh tích hợp (chưa có trong `state.json`, xem H3) | Đề xuất |
| H2 | Hook/guardrail | Đổi chuỗi gợi ý STORY_DONE thành "tạo/cập nhật commit duy nhất của run (`git commit --amend`)…" | `hooks/stop-continue.mjs:53` vẫn ghi "commit cục bộ trên nhánh feat/auto-*" — đúng nghĩa nhưng không nhắc amend | `plugins/autosquad/hooks/stop-continue.mjs` | Không đáng kể | Đề xuất |
| H3 | Template | Thêm trường `integration_branch` vào `templates/state.json` để SM, hook và guard cùng đọc | Plan S1 Q1; playbook mới dựa vào tên nhánh tích hợp ở mọi mốc commit nhưng chỉ ghi trong `progress.md` | `plugins/autosquad/templates/state.json`, `references/harness.md` §3 | Đổi schema → hook phải chịu được state cũ thiếu trường | Đề xuất |
| H4 | Tài liệu dự án | Kiểm và cập nhật hướng dẫn quyền headless cho lệnh dạng `git -C <worktree> commit [--amend] -F -` (mẫu tiền tố `Bash(git commit:*)` có thể không khớp) | BA S2 nêu (chưa kiểm chứng); playbook S1 chọn dạng `git -C` vì guard từ chối `cd "$VAR"` | `plugins/autosquad/README.md` (mục headless) | Cần thử thật trong `claude -p` | Đề xuất |
| H5 | Checklist/tiêu chí | Prompt giao việc cho QA/DEV nhắc sẵn: "lệnh git tách đơn giản, dạng `git -C <tuyệt đối>`, không gộp trong `$(…)`/pipe phức tạp; không ghi file chứa dòng duyệt qua Bash" | DEV S1, QA S1, DEV S3, QA S2+S3 đều bị môi trường từ chối ít nhất một lệnh git gộp rồi phải chạy lại; BA S1 bị guard GD-08 chặn khi sửa plan bằng script | `plugins/autosquad/references/roles.md` §4 (mẫu prompt) | Prompt dài thêm 1 dòng | Đề xuất |
| H6 | Test mẫu / `verify_cmd` | Khi sinh `features.json`, SM chạy **từng vế khẳng định** của `verify_cmd` trước khi sửa; vế nào đã exit 0 sẵn thì siết lại (vế đó không chứng minh gì) | `S3-AC2`: vế `grep -qF "docs/autopilot/<run-id>/"` khớp sẵn dòng 17 của `resume/SKILL.md`; SM chỉ chạy cả lệnh (exit 1 nhờ vế phủ định) nên không phát hiện, BA S3 phải bù bằng T4 | `plugins/autosquad/skills/run/SKILL.md` §3.2 | Thêm vài lệnh lúc DISCOVERY | Đề xuất |
| H7 | Định tuyến model | Giữ Reviewer **opus** khi thẩm định plan chạm luật an toàn Git/hook; story chỉ tài liệu dùng **sonnet** là đủ | `model-log.md`: Reviewer opus REJECTED plan S1 với 3 điểm chặn thật (luồng WAITING khi resume, thứ tự bước 0, vòng WAITING vô hạn) mà PO bỏ qua; Reviewer sonnet duyệt S2/S3 không sót lỗi tới QA/REVIEW | `references/model-routing.md` §3 (ghi thành ví dụ) | Không đổi chi phí so với mặc định | Đề xuất |

**Loại**: Định tuyến model · Checklist/tiêu chí · Test mẫu / `verify_cmd` · Stop-on-Confirm · Template · Hook/guardrail · Tài liệu dự án

**Trạng thái** (người dùng cập nhật): Đề xuất · Đã áp dụng · Từ chối

## Ghi chú theo sprint

### Sprint 1
- Lập plan song song cho hai story không chung file (S2, S3), rồi duyệt chung một lượt PO/Reviewer: tiết kiệm thời gian, không gây xung đột (STORY_DONE vẫn kiểm HEAD trước mốc commit). Cần thêm run để thành đề xuất chính thức.
- Mốc giờ trong `model-log.md`/`progress.md` do SM ghi bằng ước lượng và lệch so với giờ thật; nên lấy giờ bằng `date` khi ghi.
