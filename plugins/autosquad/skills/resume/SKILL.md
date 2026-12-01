---
name: resume
description: "Chạy tiếp một run autosquad đang dở từ pha hiện tại (sau khi Claude Code buộc dừng, session chết, hoặc người dùng đã trả lời mục WAITING). Resume an unfinished autosquad run from its current phase."
argument-hint: "<run-id> [ý tưởng nguyên văn]"
disable-model-invocation: true
---

# `/autosquad:resume` — Chạy Tiếp Run Dở

Đầu vào: `$ARGUMENTS` = `<run-id> [ý tưởng nguyên văn]`. Token đầu là `run-id` (ví dụ `r20261130-1`); phần còn lại (tùy chọn) là ý tưởng người dùng gõ lại, chỉ dùng làm nguồn trích cho dòng duyệt nội bộ (Mục 4), không dùng để tìm run.

Lệnh này do người dùng gõ là **gia hạn ủy quyền autopilot cho đúng run đó**. Bạn tiếp tục vai Scrum Master theo playbook `${CLAUDE_PLUGIN_ROOT}/skills/run/SKILL.md` (nếu biến `${CLAUDE_PLUGIN_ROOT}` không được thay, đường dẫn tương đối từ thư mục skill này là `../run/SKILL.md`; tài liệu tham chiếu ở `../../references/…`): **đọc file đó trước**, mọi luật cứng, ngân sách, Stop-on-Confirm và Chốt Chặn 2 ở đó áp dụng nguyên vẹn.

## 1. Tìm và nạp run

1. Thiếu `run-id` → liệt kê run như `/autosquad:status` rồi hỏi người dùng chọn; không tự chọn khi có nhiều run.
2. Tìm `docs/autopilot/<run-id>/state.json` trong git toplevel hiện tại và mọi worktree (`git worktree list`). Không thấy, hoặc `state.json` hỏng → dừng, báo người dùng; không dựng lại trạng thái bằng suy đoán.
3. `EnterWorktree` với `path` = `state.json.worktree` (nếu chưa ở trong đó). Xác nhận `git branch --show-current` đúng `state.json.branch`; sai → dừng, báo.
4. Đọc `state.json`, `progress.md`, `backlog.md`, `features.json`, `sprint_<n>.md` hiện tại, vài dòng cuối `model-log.md`. Xem `git status` và `git log` của nhánh để đối chiếu với `progress.md`. Chạy `git rev-list --count <nhánh tích hợp>..HEAD` và xem message của HEAD để biết commit của run còn nguyên hay không (Mục 6).
5. **Không ghi `hook-state.json`** và không đặt lại bộ đếm trong đó.

## 2. Xử lý theo pha

| `phase` | Hành động |
| :--- | :--- |
| `INTAKE` … `RETRO`, `FINAL_REPORT` | Tiếp tục **từ đầu pha đó** theo playbook. Việc dở trong working tree: đối chiếu với plan của story; khớp thì làm tiếp, không rõ nguồn gốc thì giữ nguyên và ghi `WAITING`, không xóa |
| `WAITING_ALL` | Xem Mục 3. Không có câu trả lời mới → trình lại danh sách câu hỏi rồi dừng |
| `BUDGET_EXHAUSTED` | Chỉ chạy tiếp khi người dùng nói rõ nới ngân sách nào trong tin nhắn (ví dụ thêm sprint, thêm giờ); cập nhật `state.json.budget` đúng theo lời người dùng, ghi vào `progress.md`, rồi về `SPRINT_PLANNING`. Không tự nới |
| `STALLED` | Đọc `progress.md` + `last_errors`, trình nguyên nhân kẹt. Chỉ chạy tiếp khi người dùng chỉ hướng xử lý; story gây kẹt vào `WAITING` |
| `DONE` | Báo run đã xong, chỉ tới `REPORT.md`; không làm gì thêm |

## 3. Mục WAITING đã được trả lời

Một mục WAITING chỉ được gỡ khi **người dùng đã trả lời bằng tin nhắn thật** (trong session này, hoặc ghi trực tiếp câu trả lời vào `backlog.md`). Im lặng, hoặc phương án khuyến nghị của agent, không phải câu trả lời.

Với mỗi mục đã có trả lời:
1. Ghi câu trả lời nguyên văn vào mục đó trong `backlog.md` (và vào plan của story nếu đã có plan).
2. Xóa mục khỏi `state.json.waiting`; đưa story về `Ready` (hoặc `Cancelled` nếu người dùng bỏ).
3. Xóa các hash trong `state.json.last_errors` thuộc story đó.
4. Câu trả lời đổi phạm vi story → story quay về pha `PLAN` (plan phải được duyệt nội bộ lại).

Người dùng cho phép một việc thuộc Stop-on-Confirm chỉ mở đúng việc đó cho đúng story đó. Các việc **không bao giờ tự làm** (push, gộp vào nhánh tích hợp, xóa worktree, sửa hook/rules/settings, ghi `~/.claude`) vẫn bị cấm dù người dùng đồng ý trong run: người dùng tự làm ngoài autopilot.

**Ngoại lệ — mục WAITING loại "chưa commit được"** (story đã `passing` và Reviewer `APPROVED`, chỉ thiếu commit vì HEAD không phải commit của run): khi người dùng đã trả lời, xóa mục khỏi `state.json.waiting` nhưng **không** đưa story về `Ready` và không áp dụng bước 4. Đặt `current_story` là story đó, `phase: "STORY_DONE"`; giữ nguyên `passing` trong `features.json` và kết quả `APPROVED`. STORY_DONE chạy lại từ bước 0 theo `../../references/state-machine.md` mục "STORY_DONE" (kiểm → cập nhật `backlog.md`, `sprint_<n>.md` và dòng plan trong `docs/plans/README.md` → tạo/cập nhật commit của run, Mục 6), không lập plan, TEST hay REVIEW lại. Kiểm vẫn chưa đạt → ghi lại mục WAITING cùng loại kèm hiện trạng mới, không làm gì thêm với story. Mục loại này phát sinh ở FINAL_REPORT thì không gắn story nào: đặt `phase: "FINAL_REPORT"` và chạy lại bước kiểm.

Mục chưa có trả lời giữ nguyên WAITING. Sau khi xử lý, còn story Ready → `phase: "SPRINT_PLANNING"`; không còn → giữ `WAITING_ALL` và dừng. Có story quay lại STORY_DONE theo ngoại lệ trên thì xử lý nó trước.

## 4. Dòng duyệt nội bộ trong session resume

Dòng `✅ ĐÃ DUYỆT (AUTOPILOT <run-id>) — "<trích>"` trong session resume phải:
- dùng đúng `<run-id>` của lệnh resume này;
- trích ≥ 20 ký tự **nguyên văn từ phần ý tưởng mà người dùng gõ sau run-id** trong lệnh `/autosquad:resume` của session này. **Không** lấy từ `state.json.idea` hay lời agent: hook chỉ tin tin nhắn người dùng thật.

Lệnh chỉ có run-id (không kèm ý tưởng) → không có nguồn trích: story nào cần plan mới thì đưa vào `WAITING` với lý do "cần gõ lại `/autosquad:resume <run-id> <ý tưởng nguyên văn>` để duyệt nội bộ plan mới", làm tiếp các story đã có plan được duyệt, và nêu gợi ý đó trong báo cáo. Hook vẫn từ chối dòng duyệt → **không lách**: `WAITING` với lý do nguyên văn của hook.

## 5. Nhịp làm việc

Như playbook: mỗi lần nối tiếp làm trọn một pha lớn; cuối mỗi pha cập nhật `state.json` + `progress.md`; kết thúc ở FINAL_REPORT rồi dừng tại Chốt Chặn 2. Resume không sinh commit mới (Mục 6). Dòng đầu tiên ghi vào `progress.md` của lần này: thời điểm resume và pha bắt đầu lại.

## 6. Commit khi resume

Resume **không sinh commit mới**: run vẫn chỉ có **một commit duy nhất**. Mọi mốc commit trong session resume (STORY_DONE, FINAL_REPORT — kể cả khi resume sau Chốt Chặn 2 để xử lý mục WAITING đã được trả lời) cập nhật commit đó bằng `git commit --amend`, theo `../../references/state-machine.md` mục "Commit của run".

Chỉ amend khi HEAD đúng là commit của run: `git rev-list --count <nhánh tích hợp>..HEAD` in `1`, message của HEAD có dòng `Autosquad-Run: <run-id>` đúng run-id của lệnh resume, và `git branch -r --contains HEAD` không in ra gì. Kết quả `0` (run chưa có commit, hoặc commit cũ đã được gộp vào nhánh tích hợp) → tạo commit. Lệnh kiểm lỗi hoặc không in ra số → không coi là `0`.

HEAD **không phải commit của run** (người dùng đã commit thêm lên nhánh sau Chốt Chặn 2, commit của run đã được push, run được tạo bằng bản playbook cũ nên có nhiều commit không mang dấu, hoặc lệnh kiểm lỗi) → không amend, không tạo commit mới, không `reset`/`rebase`: giữ thay đổi trong working tree, ghi mục `WAITING` loại "chưa commit được" kèm `git log --oneline <nhánh tích hợp>..HEAD`, và yêu cầu người dùng tự đưa nhánh về trạng thái qua được bước kiểm rồi resume lại. Lịch sử người dùng đã tạo hoặc đã đẩy đi không bao giờ bị viết lại trong autopilot.

Mục WAITING "chưa commit được" đã được trả lời → story về thẳng STORY_DONE (Mục 3, ngoại lệ), không lập plan, TEST hay REVIEW lại.

Tại Chốt Chặn 2, khi commit được, thư mục `docs/autopilot/<run-id>/` sạch (Stop hook không ghi `hook-state.json` khi pha đã kết thúc); phần còn lại của working tree có thể chưa sạch: mã và test dở của story chưa Done ở lại working tree, và khi HEAD không phải commit của run thì `REPORT.md` cùng các file của mốc đó cũng chưa được commit. Sau khi resume đưa pha về pha đang chạy, `hook-state.json` lại đổi ở mỗi lần dừng; nó được đưa vào commit ở mốc amend kế tiếp.
