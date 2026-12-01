---
name: status
description: "Xem trạng thái các run autosquad (pha, sprint, story, ngân sách đã dùng, mục WAITING). Chỉ đọc. Show autosquad runs: phase, budget used, waiting items. Read-only."
argument-hint: "[run-id]"
allowed-tools: Read, Glob, Grep, Bash(git worktree list:*), Bash(git rev-parse:*), Bash(git log:*), Bash(git status:*), Bash(date:*)
---

# `/autosquad:status` — Trạng Thái Run

Đầu vào: `$ARGUMENTS` (tùy chọn: một `run-id` để xem chi tiết).

**Chỉ đọc.** Không ghi file, không sửa `state.json`, không gọi subagent, không chạy CI, không commit. Lệnh này không nối tiếp run; muốn chạy tiếp dùng `/autosquad:resume <run-id> <ý tưởng nguyên văn>` (ý tưởng tùy chọn, cần khi story mới phải duyệt plan).

## 1. Tìm run

1. Xác định checkout gốc: `git rev-parse --git-common-dir` rồi lấy thư mục cha; liệt kê worktree bằng `git worktree list`.
2. Tìm `docs/autopilot/*/state.json` trong git toplevel hiện tại và trong mọi worktree vừa liệt kê.
3. Không có run nào → báo "Chưa có run autosquad nào" kèm cú pháp `/autosquad:run "<ý tưởng>"` rồi dừng.
4. `state.json` hỏng hoặc thiếu trường → vẫn liệt kê run đó với ghi chú "state.json không đọc được", không đoán giá trị.

## 2. Đọc cho mỗi run

- `state.json`: `run_id`, `idea`, `branch`, `worktree`, `phase`, `sprint`, `current_story`, `started_at`, `budget`, `waiting`, `last_errors`.
- `hook-state.json` (nếu có): `continuations`, `stall_count`.
- `features.json` (nếu có): đếm `passing` / tổng.
- `backlog.md` (nếu có): số story Done / Ready / WAITING.
- `progress.md`: vài dòng cuối (việc kế tiếp).
- `git log --oneline <nhánh tích hợp>..<nhánh của run>`: commit duy nhất của run (nhánh nhìn thấy được từ mọi worktree, không cần đổi thư mục). Không có dòng nào: run chưa tới mốc commit đầu tiên. Từ 2 dòng trở lên: nhánh không còn đúng mô hình (run tạo bằng playbook cũ, hoặc có commit thêm ngoài run); báo đúng số dòng đọc được, không sửa gì.

## 3. Trình bày

Không có tham số → bảng tổng quan, mỗi run một dòng:

| Run | Ý tưởng (cắt ngắn) | Pha | Sprint / Story | Tiêu chí passing | WAITING | Nhánh |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |

Có `run-id` (hoặc chỉ có một run) → thêm phần chi tiết:

- **Ngân sách**: sprint `x / max_sprints`, story `x / max_stories`, giờ `đã chạy / max_hours` (tính từ `started_at`), nối tiếp `continuations / max_continuations`.
- **WAITING**: từng mục `story — reason`, kèm câu hỏi đang chờ trả lời (lấy từ `backlog.md`).
- **Việc kế tiếp**: trích từ `progress.md`.
- **Gợi ý hành động** theo pha:
  - Pha đang chạy (chưa kết thúc) và không có session nào đang làm → `/autosquad:resume <run-id> <ý tưởng nguyên văn>`.
  - `WAITING_ALL` → trả lời các câu hỏi rồi `/autosquad:resume <run-id> <ý tưởng nguyên văn>`.
  - `BUDGET_EXHAUSTED` / `STALLED` → đọc `REPORT.md` / `progress.md`; người dùng tự quyết định chạy tiếp hay không.
  - `DONE` → đọc `REPORT.md`, tự chạy lệnh phát hành của dự án nếu chấp nhận.

Chỉ báo cáo những gì đọc được từ file; không suy diễn tiến độ.
