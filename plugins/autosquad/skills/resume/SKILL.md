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
4. Đọc `state.json`, `progress.md`, `backlog.md`, `features.json`, `sprint_<n>.md` hiện tại, vài dòng cuối `model-log.md`. Xem `git status` và `git log` của nhánh để đối chiếu với `progress.md`.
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

Mục chưa có trả lời giữ nguyên WAITING. Sau khi xử lý, còn story Ready → `phase: "SPRINT_PLANNING"`; không còn → giữ `WAITING_ALL` và dừng.

## 4. Dòng duyệt nội bộ trong session resume

Dòng `✅ ĐÃ DUYỆT (AUTOPILOT <run-id>) — "<trích>"` trong session resume phải:
- dùng đúng `<run-id>` của lệnh resume này;
- trích ≥ 20 ký tự **nguyên văn từ phần ý tưởng mà người dùng gõ sau run-id** trong lệnh `/autosquad:resume` của session này. **Không** lấy từ `state.json.idea` hay lời agent: hook chỉ tin tin nhắn người dùng thật.

Lệnh chỉ có run-id (không kèm ý tưởng) → không có nguồn trích: story nào cần plan mới thì đưa vào `WAITING` với lý do "cần gõ lại `/autosquad:resume <run-id> <ý tưởng nguyên văn>` để duyệt nội bộ plan mới", làm tiếp các story đã có plan được duyệt, và nêu gợi ý đó trong báo cáo. Hook vẫn từ chối dòng duyệt → **không lách**: `WAITING` với lý do nguyên văn của hook.

## 5. Nhịp làm việc

Như playbook: mỗi lần nối tiếp làm trọn một pha lớn; cuối mỗi pha cập nhật `state.json` + `progress.md`; kết thúc ở FINAL_REPORT rồi dừng tại Chốt Chặn 2. Dòng đầu tiên ghi vào `progress.md` của lần này: thời điểm resume và pha bắt đầu lại.
