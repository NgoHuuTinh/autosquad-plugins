# Harness Engineering: Plugin Là "Bộ Yên Cương" Của Đội

**Agent = model + harness.** Harness là mọi thứ bao quanh model: ngữ cảnh được nạp, công cụ và quyền, hook cưỡng chế, cảm biến phản hồi (test, lint), trạng thái ngoài ngữ cảnh, cấu trúc subagent. Cùng một model, harness tốt cho kết quả ổn định hơn nhiều so với chỉnh prompt. `autosquad` chuyển phán đoán của model sang **kiểm tra tất định ở mọi chỗ làm được**.

## 1. Thành phần

| Thành phần | Hiện thực trong `autosquad` | Tác động |
| :--- | :--- | :--- |
| **Ngữ cảnh** | `SKILL.md` ngắn + `references/` nạp khi cần; subagent nhận đường dẫn, trả tóm tắt | Agent chính không phình ngữ cảnh qua nhiều sprint |
| **Trạng thái ngoài ngữ cảnh** | `state.json`, `features.json`, `progress.md`, một commit duy nhất của run trên nhánh `feat/auto-*` (cập nhật ở mỗi mốc commit) | Nén ngữ cảnh hay chết session vẫn chạy tiếp được |
| **Cảm biến** | CI của dự án, kiểm tra phạm vi, `verify_cmd` từng tiêu chí, Reviewer | Story chỉ Done khi **lệnh** xác nhận, không phải khi agent "thấy ổn" |
| **Cưỡng chế** | Hook duyệt plan của dự án, hook `guard` của plugin, danh sách `deny` trong settings | Ranh giới cứng, không phụ thuộc agent có nhớ luật hay không |
| **Công cụ & quyền** | Mỗi subagent chỉ có tool cần thiết (PO, Reviewer không ghi được mã) | Giảm phạm vi sai sót |
| **Khởi tạo** | INTAKE/DISCOVERY sinh vision, backlog, `features.json` toàn `failing`, baseline CI | Mỗi vòng sau chỉ việc biến một tiêu chí failing thành passing |
| **Quan sát** | `model-log.md`, `progress.md`, `/autosquad:status` | Người dùng thấy đội đang làm gì mà không phải can thiệp |
| **Tự cải tiến** | RETRO ghi `harness-proposals.md` | Harness tốt dần qua từng run, nhưng không tự sửa hook/rules |

## 2. File trạng thái: ai ghi, ai đọc

Tất cả trong `<worktree run>/docs/autopilot/<run-id>/`. Không dùng `~/.claude` hay thư mục dữ liệu của plugin.

| File | Ghi | Đọc | Vai trò |
| :--- | :--- | :--- | :--- |
| `state.json` | SM | SM, hook, `status`, trình chạy headless | Nguồn sự thật về pha, ngân sách, WAITING |
| `hook-state.json` | **Chỉ Stop hook** | Stop hook, `status` | Bộ đếm nối tiếp, dấu vân tay chống kẹt, lịch sử tiêu chí. Tách riêng để hook và SM không ghi đè nhau |
| `features.json` | SM (tạo; đổi `status` theo output QA) | SM, QA, Stop hook | Định nghĩa "Done" máy đọc được |
| `progress.md` | SM | SM đầu mỗi vòng; hook SessionStart nạp lại sau nén ngữ cảnh | Sổ bàn giao ngắn |
| `vision.md`, `backlog.md` | PO (SM cập nhật trạng thái story, mục WAITING) | Mọi vai | Tầm nhìn, phạm vi |
| `sprint_<n>.md` | SM | SM, PO | Kế hoạch + review/retro sprint |
| `model-log.md` | SM | SM (RETRO, báo cáo) | Nhật ký định tuyến model |
| `harness-proposals.md` | SM | **Người dùng** | Đề xuất cải tiến, chỉ người dùng áp dụng |
| `REPORT.md` | SM | Người dùng | Báo cáo nghiệm thu |

`state.json` và `hook-state.json` nằm trong commit của run, được cập nhật ở mỗi STORY_DONE và ở FINAL_REPORT, để `resume` được ở session khác.

## 3. Schema `state.json`

```json
{ "run_id": "r20261130-1", "idea": "<nguyên văn args>", "slug": "idle-alert",
  "worktree": "/abs/path", "branch": "feat/auto-idle-alert",
  "phase": "INTAKE|DISCOVERY|SPRINT_PLANNING|PLAN|INTERNAL_APPROVAL|BUILD|TEST|FIX|REVIEW|STORY_DONE|RETRO|FINAL_REPORT|DONE|WAITING_ALL|BUDGET_EXHAUSTED|STALLED",
  "sprint": 1, "current_story": "S1", "started_at": "ISO-8601",
  "budget": { "max_sprints": 3, "max_stories": 6, "max_hours": 4, "max_continuations": 60, "max_fix_rounds": 2 },
  "last_errors": ["<sha1 thông báo lỗi>"], "waiting": [{ "story": "S2", "reason": "…" }] }
```

- `idea`: nguyên văn tham số lệnh `/autosquad:run` (đã trim). Hook dùng để gắn session ↔ run; không sửa sau INTAKE.
- `phase`: đúng một trong các giá trị trên. Giá trị lạ làm hook coi là không đọc được và **cho dừng**.
- Luôn ghi JSON hợp lệ, đủ trường. File hỏng → Stop hook cho dừng (fail-safe), run không tự nối tiếp nữa.
- Không thêm trường để lưu nội dung dài; chi tiết thuộc về `progress.md`.

## 4. `features.json`

Mảng `{ id, story, criterion, verify_cmd, status }`, `status` là `failing` hoặc `passing`.

- `verify_cmd` phải tất định, chạy được trong worktree, exit 0 khi đạt. Không dùng lệnh phụ thuộc mạng hay thao tác tay.
- Chỉ đổi sang `passing` sau khi **vừa chạy** lệnh và thấy exit 0. Lệnh lỗi lại ở lần chạy sau → đổi về `failing` (hook theo dõi dao động).
- Sửa `criterion`/`verify_cmd` sau khi plan được duyệt là đổi định nghĩa Done: phải ghi lý do trong plan và backlog, PO xác nhận lại. Không nới lệnh để dễ qua.

## 5. `progress.md`

Ngắn (mục tiêu dưới ~60 dòng), viết cho "chính mình sau khi mất trí nhớ". Cập nhật cuối mỗi pha, đọc đầu mỗi vòng. Nội dung: trạng thái hiện tại, việc kế tiếp cụ thể, quyết định đã chốt, bảng ghép vai, danh mục Stop-on-Confirm của dự án, baseline CI, nhật ký pha gần nhất. Mục cũ thì rút gọn, chi tiết đã nằm trong plan/sprint/commit.

## 6. Hook đi kèm plugin (tóm tắt hành vi)

| Hook | Khi nào | Làm gì |
| :--- | :--- | :--- |
| `Stop` | Agent định kết thúc lượt | Run của session chưa ở pha kết thúc và còn ngân sách → chặn dừng kèm lý do "tiếp pha X". Lỗi/không chắc → **cho dừng** |
| `SessionStart` | Mở, resume, clear, nén ngữ cảnh | Có run đang chạy → nạp `progress.md` + tóm tắt `state.json` vào ngữ cảnh |
| `PreToolUse` (Bash) | Trước mỗi lệnh shell trong session autopilot | Từ chối push, gộp vào nhánh tích hợp, `reset --hard`, xóa worktree/nhánh, `--force`, `rm -rf` ngoài worktree, ghi `~/.claude` |

Stop hook chỉ can thiệp ở session có tin nhắn người dùng thật bắt đầu bằng `/autosquad:run` hoặc `/autosquad:resume` và tìm được run khớp; guard áp dụng cho mọi session có lệnh đó (không cần tìm thấy run); SessionStart chỉ nhìn run chưa kết thúc trong toplevel của cwd. Hook là lớp cưỡng chế bổ sung, **không thay** việc SM tự tuân thủ luật: hook chỉ thấy một số tool và một số dạng lệnh.

## 7. Tự cải tiến harness

RETRO ghi đề xuất vào `harness-proposals.md`: chỉnh định tuyến model, thêm checklist, thêm test mẫu, thêm mục Stop-on-Confirm, sửa template. Đội **không tự áp dụng**; người dùng đọc sau run và tự quyết định. Đây là vòng L4 trong `loops.md`.
