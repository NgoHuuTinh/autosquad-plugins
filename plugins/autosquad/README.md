# autosquad

Plugin Claude Code: **đội agent Scrum tự vận hành từ một ý tưởng**. Bạn gõ một lệnh kèm ý tưởng; đội tự viết tầm nhìn và backlog, lập plan, code, test, review theo sprint, gom toàn bộ thay đổi vào một commit duy nhất (cục bộ) trên nhánh của run, rồi **dừng ở báo cáo nghiệm thu** để bạn quyết định. Đội không bao giờ push hay gộp vào nhánh tích hợp.

```
/autosquad:run "Thêm cảnh báo khi một phiên idle quá 10 phút"
```

Plugin tổng quát, dùng được ở mọi dự án Git. Dự án có sẵn subagent riêng trong `.claude/agents/` (BA, dev, QA, reviewer…) thì đội ưu tiên dùng chúng; không có thì dùng agent dự phòng của plugin.

---

## 1. Cài đặt

**Qua marketplace trên GitHub** (cài global cho mọi dự án):

```bash
claude plugin marketplace add NgoHuuTinh/autosquad-plugins
claude plugin install autosquad@autosquad --scope user
```

**Hoặc qua marketplace cục bộ** (chạy trong Claude Code, tại thư mục gốc repo):

```
/plugin marketplace add ./
/plugin install autosquad@autosquad
```

**Hoặc nạp trực tiếp cho một phiên**, không cần cài:

```bash
claude --plugin-dir ./plugins/autosquad
```

Kiểm tra hợp lệ manifest:

```bash
claude plugin validate ./plugins/autosquad
claude plugin validate .
```

Sau khi cài sẽ có ba lệnh `/autosquad:run`, `/autosquad:status`, `/autosquad:resume`. Yêu cầu: repo Git, và `node` trong `PATH` (hook viết bằng Node.js, không có phụ thuộc ngoài).

---

## 2. Cách dùng

### `/autosquad:run "<ý tưởng>" [--max-sprints N] [--max-hours H] [--max-stories N] [--max-continuations N]`

Khởi động một run. Ý tưởng nên dài tối thiểu 20 ký tự và mô tả rõ điều bạn muốn: đội trích nguyên văn từ câu này làm bằng chứng ủy quyền khi duyệt plan nội bộ.

Đội đi qua các pha:

```
INTAKE → DISCOVERY → SPRINT_PLANNING → [ mỗi story: PLAN → INTERNAL_APPROVAL → BUILD → TEST ⇄ FIX → REVIEW → STORY_DONE ] → RETRO → … → FINAL_REPORT
```

- Tạo worktree riêng và nhánh `feat/auto-<slug>` (theo quy ước worktree của dự án nếu có).
- Mọi hiện vật nằm trong `<worktree>/docs/autopilot/<run-id>/`: `vision.md`, `backlog.md`, `features.json`, `sprint_<n>.md`, `progress.md`, `model-log.md`, `state.json`, `REPORT.md`.
- Cả run chỉ để lại một commit duy nhất, **cục bộ**, trên nhánh `feat/auto-*`: tạo ở mốc commit đầu tiên (thường là story Done đầu tiên), các mốc sau (story Done kế, báo cáo cuối, mỗi mốc commit trong session `resume`) cập nhật chính commit đó bằng `git commit --amend`. Xem bằng `git log --oneline <nhánh tích hợp>..<nhánh của run>`.
- **Mỗi task có một file plan** `docs/plans/YYYYMMDD_<slug>.md` trong dự án của bạn (xem Mục 2b).

Ngân sách mặc định: 3 sprint, 6 story, 4 giờ, 60 lần nối tiếp, 2 vòng sửa lỗi mỗi story (thêm 1 sau khi leo thang model).

### `/autosquad:status [run-id]`

Chỉ đọc. Liệt kê các run, pha hiện tại, ngân sách đã dùng, mục đang WAITING và việc kế tiếp.

### `/autosquad:resume <run-id> [ý tưởng nguyên văn]`

Chạy tiếp một run dở từ pha hiện tại. Token đầu là run-id; phần còn lại (tùy chọn) là ý tưởng bạn gõ lại nguyên văn. Ý tưởng chỉ cần khi còn story phải lập plan mới: đội trích từ đó để ghi dòng duyệt nội bộ (Mục 6). Gõ chỉ run-id thì đội làm tiếp các story đã có plan được duyệt; story cần plan mới vào WAITING kèm gợi ý gõ lại lệnh có ý tưởng.

Dùng khi:
- Claude Code buộc dừng giữa chừng (xem Mục 5);
- session cũ đã đóng;
- bạn đã trả lời các câu hỏi WAITING (nhắn câu trả lời kèm lệnh, hoặc điền dòng "Trả lời của người dùng" trong `backlog.md`) để đưa item về Ready.

### Chạy headless

```bash
plugins/autosquad/bin/autosquad-run [--max-sprints N] [--max-hours H] [--max-stories N] [--max-continuations N] [--dry-run] "<ý tưởng>"
plugins/autosquad/bin/autosquad-run --resume <run-id> [--max-continuations N] [--dry-run] ["<ý tưởng>"]
```

Script chạy `claude -p "/autosquad:run <ý tưởng> [cờ]" --permission-mode acceptEdits`, rồi lặp `claude -p "/autosquad:resume <run-id> [<ý tưởng>]"` cho tới khi `state.json` ở pha kết thúc (`DONE`, `WAITING_ALL`, `BUDGET_EXHAUSTED`, `STALLED`), Stop hook ghi `hook-state.json.stopped_reason` (thoát mã 2, không resume tự động), hoặc chạm `--max-continuations` (mặc định 60, tính cả lần đầu; thoát mã 2). `--dry-run` chỉ in lệnh. Biến `AUTOSQUAD_CLAUDE` đổi đường dẫn lệnh `claude`. Script không ghi file nào. Ý tưởng gửi kèm lệnh resume **chỉ** lấy từ dòng lệnh bạn gõ, không bao giờ từ `state.json` (agent ghi được file đó ⇒ sẽ tự tạo được nguồn duyệt). `--resume <run-id>` không kèm ý tưởng thì gửi `/autosquad:resume <run-id>` trần: story cần plan mới vào WAITING; muốn đội lập plan mới, chạy `--resume <run-id> "<ý tưởng nguyên văn>"`. Không cần mở cửa sổ; phù hợp chạy qua đêm. Quyền tool lấy từ `settings.json` của dự án; script **không** dùng `--dangerously-skip-permissions`, nên lệnh nào chưa được cấp quyền sẽ bị từ chối và story liên quan vào WAITING.

---

## 2b. Plan cho mỗi task (R8)

Mọi story trong backlog — mọi loại (`feat`/`fix`/`refactor`/`docs`), kể cả task chỉ ra tài liệu và item `fix` phát sinh giữa run — có **đúng một file plan** `docs/plans/YYYYMMDD_<slug_snake_case>.md` ở gốc dự án của bạn:

- Dự án chưa có `docs/plans/` → INTAKE tạo thư mục và `docs/plans/README.md` với bảng `Ngày tạo | Chức năng / Tên Plan | Nhánh Git | Kế hoạch Chi tiết | Trạng thái | Pull Request`. Dự án đã có chuẩn plan riêng trong `docs/plans/` → đội theo chuẩn đó; thư mục luôn là `docs/plans/`.
- Plan có dòng `> **Chốt Chặn 1**:` ngay dưới tiêu đề (bắt đầu `⏳ CHƯA DUYỆT`, sau duyệt nội bộ là dấu AUTOPILOT), phần đầu (run-id, story ID, nhánh, worktree, đường dẫn `vision.md`/`backlog.md`), các mục bắt buộc của chuẩn plan, tiêu chí chấp nhận kèm `verify_cmd` khớp `features.json`.
- Mỗi plan thêm đúng một dòng vào `docs/plans/README.md`; đội cập nhật trạng thái: `📋 Planned` → `⏳ In Progress` (sau duyệt nội bộ) → `🧪 In QA` (TEST/FIX/REVIEW) → `⏳ Awaiting Approval` (STORY_DONE, chờ Chốt Chặn 2 của bạn). Story vào WAITING → `⏸ Waiting` kèm lý do.
- Vòng FIX **không tạo plan mới**: mỗi vòng ghi một mục vào phần `## Nhật ký FIX` của plan story.
- `state.json` có `stories.<id>.plan_path`, `backlog.md` có cột `Plan`, `REPORT.md` liệt kê plan của mọi task.
- Được cưỡng chế bằng Stop hook (xem Mục 4): thiếu plan hợp lệ thì hook không cho run đi tiếp.

---

## 3. Đội gồm những ai

| Vai | Thực thể | Model mặc định |
| :--- | :--- | :--- |
| Scrum Master + PM | Agent chính (skill `run`) | Model của phiên |
| Product Owner | `autosquad:product-owner` | fable |
| Business Analyst | Agent của dự án, hoặc `autosquad:ba` | fable |
| Architect | Agent của dự án, hoặc `autosquad:architect` | fable (opus khi rủi ro cao) |
| Developer | Agent của dự án, hoặc `autosquad:developer` | sonnet |
| QA | Agent của dự án, hoặc `autosquad:qa` | haiku |
| Reviewer | Agent của dự án, hoặc `autosquad:reviewer` | opus |
| Release | **Bạn**, sau khi đọc báo cáo | — |

Model được chọn theo bảng định tuyến của dự án nếu có, ngược lại theo `references/model-routing.md`; mỗi lần gọi được ghi vào `model-log.md`.

---

## 4. Hook đi kèm

Khai báo trong `hooks/hooks.json`. Session không có tin nhắn người dùng thật bắt đầu bằng `/autosquad:run` hoặc `/autosquad:resume` không bị Stop hook và guard can thiệp.

- `Stop`: cần tìm được run khớp (`/autosquad:run` khớp `state.json.idea` sau khi bỏ cờ `--max-*`; `/autosquad:resume` khớp `run_id` bằng token đầu).
- Guard: áp dụng cho mọi session có một trong hai lệnh trên, không cần tìm thấy run. Lỗi nội bộ → cho qua (lớp `deny` trong `settings.json` vẫn đứng sau).
- `SessionStart`: lúc khởi động chưa có tin nhắn người dùng, nên chỉ nhìn run chưa kết thúc trong toplevel của thư mục hiện tại.

| Hook | Script | Hành vi |
| :--- | :--- | :--- |
| `Stop` | `hooks/stop-continue.mjs` | Run chưa xong và còn ngân sách → chặn dừng, nêu pha kế tiếp. Phát hiện kẹt (không tiến triển, lặp cùng lỗi, tiêu chí dao động). Dừng vì ngân sách/kẹt → ghi `stopped_reason` vào `hook-state.json`. **Kiểm tra plan (R8)**: từ `INTERNAL_APPROVAL` trở về sau, story hiện tại thiếu `stories.<id>.plan_path` / file không tồn tại / nằm ngoài `docs/plans/` / không có dòng `Chốt Chặn 1` trong 20 dòng đầu → chặn dừng, yêu cầu tạo/sửa plan trước khi đi tiếp. Lỗi nội bộ hoặc không chắc → **cho dừng** |
| `SessionStart` | `hooks/session-start.mjs` | Có run đang chạy → nạp lại `progress.md` + tóm tắt `state.json` vào ngữ cảnh (sau khi mở lại, resume, nén ngữ cảnh) |
| `PreToolUse` (Bash) | `hooks/guard.mjs` | Từ chối `git push`, `--force`/`-f` ở lệnh git phá hủy, merge/cherry-pick/rebase/reset khi HEAD là `develop`/`main`, `update-ref`/`branch`/refspec `fetch . x:develop`/`checkout -B`/`switch -C` ghi đè `develop`/`main`, `git reset --hard`, ghi (redirect, `tee`, `cp`, `mv`, `ln`, `dd of=`, `sed -i`, mã `-e/-c`…) vào `.claude/hooks|rules/**`, `.claude/settings*.json`, `.claude-plugin/**`, `plugins/*/hooks/**`, lệnh chứa `ĐÃ DUYỆT` kèm thao tác ghi, theo dõi `cd` trong chuỗi lệnh, `git worktree remove`, `git branch -D`, `git commit` ngoài nhánh `feat/auto-*`, `rm -r` ra ngoài worktree (hoặc đích là biến shell), xóa/redirect ghi vào `~/.claude` |

Thứ tự ưu tiên của Stop hook: pha kết thúc / hết ngân sách / kẹt (`STALLED`) luôn cho dừng; chỉ khi còn được chạy tiếp, hook mới kiểm tra plan và nêu thiếu sót trong lý do chạy tiếp (cùng trần 8 lần nối tiếp của Claude Code). Không có run → không can thiệp.

Test của hook chạy bằng `node --test plugins/autosquad/hooks/*.test.mjs`.

---

## 5. Giới hạn & bảo đảm

**Đội không bao giờ tự làm**, kể cả khi bạn đồng ý giữa run: push, mở PR, merge/cherry-pick vào `develop`/`main`, force-push, `reset --hard`, xóa worktree/nhánh, sửa hook/rules/`settings*.json`, ghi vào `~/.claude`.

**Chốt Chặn 2 là điểm dừng duy nhất.** Cuối run bạn nhận `REPORT.md`: story Done/Waiting, kết quả CI, nhật ký model, chi phí ước tính, commit duy nhất của run (kèm lệnh `git log` để xem). Phát hành là việc của bạn (ví dụ `/release-pr` ở dự án có lệnh này).

**Một commit mỗi run.** Khi dừng ở Chốt Chặn 2, nhánh của run có đúng một commit duy nhất so với nhánh tích hợp, chứa mã và test của các story đã Done, plan, thư mục run và `REPORT.md` (mã/test của story chưa Done ở lại working tree); message tóm tắt cả run và có dòng `Autosquad-Run: <run-id>`. Trước mỗi lần tạo hoặc cập nhật commit, đội kiểm HEAD. Nếu HEAD không phải commit của run (bạn đã commit thêm lên nhánh, commit đã được push, nhánh có từ 2 commit trở lên…), đội không amend, không tạo commit mới, không viết lại lịch sử: thay đổi ở lại working tree và run vào WAITING loại "chưa commit được" để bạn quyết định.

**Run tạo bằng playbook cũ.** Run chạy bằng bản plugin trước (nhiều commit, không có dòng `Autosquad-Run:`) nếu `resume` bằng plugin mới sẽ vào WAITING ở mốc commit kế tiếp. Việc này an toàn: lịch sử nhánh cũ không bị viết lại, thay đổi mới ở lại working tree. Đội không tự gộp nhánh cũ; bạn tự gộp khi phát hành. Muốn run đó chạy tiếp theo mô hình mới thì bạn tự đưa nhánh (ngoài autopilot) về đúng 1 commit có dòng `Autosquad-Run: <run-id>` và chưa push, rồi gõ `/autosquad:resume <run-id>`.

**Stop-on-Confirm.** Việc cần bạn quyết định (thêm phụ thuộc, thêm quyền, chạm mạng/hệ thống, sửa hạ tầng agent, yêu cầu mâu thuẫn, kiến trúc lớn…) không được đội tự chọn: item vào WAITING kèm câu hỏi, đội làm tiếp item độc lập. Chi tiết: `references/stop-on-confirm.md`.

**8 lần nối tiếp.** Claude Code tự buộc dừng sau 8 lần Stop hook nối tiếp liên tiếp. Trong phiên tương tác, khi run dừng mà chưa xong, gõ `/autosquad:resume <run-id> <ý tưởng nguyên văn>`; trình chạy headless tự làm việc này. Vì vậy một run dài trong cửa sổ có thể cần bạn gõ `resume` vài lần.

**"Done" đo bằng lệnh.** Story chỉ Done khi `verify_cmd` của mọi tiêu chí exit 0, CI của dự án PASS và Reviewer APPROVED. Kiểm thử cần thao tác tay được ghi "CHƯA THỰC HIỆN" kèm checklist, không ghi PASS.

**Khác.** Plugin không tự chạy theo lịch, không dùng mạng, không tích hợp trình quản lý issue. Chi phí trong báo cáo là ước tính. Một run dùng một worktree và một nhánh cho nhiều plan (một plan mỗi story). Hook chỉ thấy một số tool và dạng lệnh: chúng là lớp cưỡng chế bổ sung, không thay cho quyền `deny` trong `settings.json` của bạn.

---

## 6. Tương tác với hook duyệt plan của dự án (plan-gate, luật D)

Một số dự án (như repo chứa plugin này) có hook `plan-gate` chặn code khi plan chưa được người dùng duyệt. Autopilot hoạt động cùng hook đó qua **luật D**:

- Lệnh `/autosquad:run` do chính bạn gõ là ủy quyền có phạm vi. Sau khi Product Owner và Reviewer cùng đạt, Scrum Master ghi vào plan:
  ```
  > **Chốt Chặn 1**: ✅ ĐÃ DUYỆT (AUTOPILOT <run-id>) — "<trích ≥ 20 ký tự nguyên văn từ ý tưởng của bạn>"
  ```
  Hook chỉ chấp nhận khi câu trích là chuỗi con của args trong tin nhắn `/autosquad:run` bạn đã gõ, hoặc của phần ý tưởng sau run-id trong `/autosquad:resume <run-id> <ý tưởng>` (run-id phải trùng run-id trong dấu). Hook không lấy nguồn từ `state.json` (agent tự ghi được), nên agent không tự bịa được câu duyệt.
- Dấu `(AUTOPILOT …)` chỉ có giá trị trong session autopilot (`/autosquad:run` hoặc `/autosquad:resume`). Session khác thấy dấu này vẫn coi plan là chưa duyệt: ủy quyền không lan.
- Session autopilot vẫn bị chặn ghi `.claude/hooks/**`, `.claude/rules/**`, `.claude/settings*.json`, `.claude-plugin/**`, `plugins/*/hooks/**` (so khớp không phân biệt hoa thường), và không được ghi dòng `✅ ĐÃ DUYỆT` thường (không mang dấu `AUTOPILOT`).
- "Tin nhắn người dùng thật" bỏ qua entry `isMeta`, `isCompactSummary`, `isSidechain` và tin nhắn chuyển tiếp từ session khác.
- Session đã chạy `/plan` không bật được autopilot để code (luật A giữ nguyên).
- Dự án không có hook duyệt plan: đội vẫn ghi dòng duyệt nội bộ làm bằng chứng, và mọi guardrail của plugin vẫn áp dụng.

### Giới hạn đã biết

- **Hook trong subagent**: cần xác minh ở dry-run E2E xem hook `PreToolUse` chạy trong subagent nhận `transcript_path` của session chính hay của subagent. Nếu là của subagent (mọi entry `isSidechain`, không có lệnh `/autosquad:*`), luật D của plan-gate và guard **không áp dụng** cho lệnh do subagent chạy.
- **Headless và `git commit`**: `claude -p` không hỏi được quyền; nếu `settings.json` của dự án đặt `Bash(git commit:*)` trong `ask`, lệnh commit của run (tạo ở mốc commit đầu tiên, `git commit --amend` ở các mốc sau) bị từ chối. Bạn tự quyết: thêm `Bash(git commit:*)` vào `allow` của `.claude/settings.local.json`, hoặc chấp nhận run không commit. Đội không sửa settings.
- **Chạy test hook bằng glob** `node --test plugins/autosquad/hooks/*.test.mjs` để không sót file test mới.
- Guard là phép xấp xỉ: không bắt mọi cách ghi file qua Bash (script rời, `git checkout -- <file>`…).

---

## 7. Cấu trúc

```
plugins/autosquad/
├── .claude-plugin/plugin.json
├── skills/{run,status,resume}/SKILL.md     # /autosquad:run | status | resume
├── agents/{product-owner,ba,architect,developer,qa,reviewer}.md
├── references/{state-machine,roles,model-routing,stop-on-confirm,harness,loops}.md
├── templates/{vision,backlog,sprint,report,fix-plan,progress,harness-proposals}.md
├── templates/{features,state}.json
├── hooks/                                   # hooks.json, stop-continue, session-start, guard (+ test)
└── bin/autosquad-run                        # trình chạy headless
```

Đọc thêm: `references/harness.md` (vì sao trạng thái nằm ngoài ngữ cảnh) và `references/loops.md` (các tầng vòng lặp, ngân sách, phát hiện kẹt).
