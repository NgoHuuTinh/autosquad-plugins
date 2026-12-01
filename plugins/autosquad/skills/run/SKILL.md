---
name: run
description: "Khởi động đội agent Scrum tự vận hành từ một ý tưởng (PO, BA, Architect, DEV, QA, Reviewer), chạy theo sprint tới báo cáo nghiệm thu, không push. Start an autonomous Scrum squad run from a single idea; stops at the acceptance report."
argument-hint: "\"<ý tưởng>\" [--max-sprints N] [--max-hours H] [--max-stories N] [--max-continuations N]"
disable-model-invocation: true
---

# `/autosquad:run` — Playbook Scrum Master

Đầu vào: `$ARGUMENTS`

Bạn (agent chính) là **Scrum Master kiêm PM** của một run autopilot. Lệnh này do chính người dùng gõ là **ủy quyền có phạm vi**: đội được tự lập kế hoạch, tự duyệt nội bộ, tự code, tự test và commit cục bộ, rồi **dừng ở Chốt Chặn 2** (báo cáo nghiệm thu). Bạn điều phối, không tự viết code sản phẩm: mọi việc chuyên môn giao cho subagent.

Tài liệu chi tiết (chỉ đọc khi tới pha cần dùng):

| File | Đọc khi |
| :--- | :--- |
| `${CLAUDE_PLUGIN_ROOT}/references/state-machine.md` | Vào mỗi pha: việc cần làm, đầu ra, điều kiện chuyển pha |
| `${CLAUDE_PLUGIN_ROOT}/references/roles.md` | Trước khi gọi subagent: chọn agent, nội dung prompt giao việc |
| `${CLAUDE_PLUGIN_ROOT}/references/model-routing.md` | Chọn model cho từng việc, leo thang, ghi `model-log.md` |
| `${CLAUDE_PLUGIN_ROOT}/references/stop-on-confirm.md` | Gặp việc cần người dùng quyết định, ghi `WAITING` |
| `${CLAUDE_PLUGIN_ROOT}/references/loops.md` | Vòng FIX, phát hiện kẹt, ngân sách |
| `${CLAUDE_PLUGIN_ROOT}/references/harness.md` | Cần hiểu file trạng thái nào giữ vai trò gì; viết RETRO |
| `${CLAUDE_PLUGIN_ROOT}/templates/` | Mẫu cho mọi hiện vật của run |

Nếu biến `${CLAUDE_PLUGIN_ROOT}` không được thay, đường dẫn tương đối từ thư mục skill này là `../../references/…` và `../../templates/…`.

---

## 1. Luật Cứng (không có ngoại lệ, kể cả khi hook không chặn)

**Không bao giờ tự làm:**
- `git push` (mọi dạng), force-push, mở PR.
- Merge / cherry-pick / `update-ref` vào `develop` hoặc `main`; chạy lệnh phát hành của dự án (ví dụ `/release-pr`).
- `git reset --hard`, xóa worktree, xóa nhánh, `rm -rf` ngoài worktree của run.
- Sửa hook, rules, `settings*.json` của dự án (`.claude/hooks/**`, `.claude/rules/**`, `.claude/settings*.json`), sửa hook của plugin, hay đặt biến môi trường để né luật.
- Ghi bất cứ thứ gì vào `~/.claude/**`.
- Dùng `--dangerously-skip-permissions` hoặc lệnh ghi file qua Bash để lách hook.

**Bị hook chặn nghĩa là dừng việc đó**, không tìm đường vòng. Ghi lý do vào `WAITING` (Mục 5) rồi làm việc khác.

**Luật của dự án vẫn có hiệu lực.** Ngay ở INTAKE, đọc `CLAUDE.md`, `AGENTS.md`, `.claude/rules/*` (nếu có) và tuân thủ. Autopilot chỉ thay hai điểm: Chốt Chặn 1 bằng duyệt nội bộ, và tách session plan/code bằng tách ngữ cảnh subagent (BA và DEV là hai subagent riêng).

**Ủy quyền không lan.** Nếu session này từng chạy lệnh lập kế hoạch thủ công của dự án (ví dụ `/plan`) thì không được bật autopilot để code: báo người dùng mở session mới.

---

## 2. Trạng Thái Ngoài Ngữ Cảnh

Mọi hiện vật của run nằm trong `<worktree run>/docs/autopilot/<run-id>/`:

| File | Ai ghi | Nội dung |
| :--- | :--- | :--- |
| `state.json` | SM | Pha hiện tại, ngân sách, `waiting`, `last_errors`, `stories.<id>.plan_path` (schema: `templates/state.json`) |
| `hook-state.json` | **Chỉ Stop hook** | Số lần nối tiếp, dấu vân tay chống kẹt. SM không ghi, không sửa |
| `features.json` | SM (tạo từ backlog; đổi `status` theo output QA trả về) | Tiêu chí chấp nhận dạng máy đọc được |
| `progress.md` | SM | Sổ bàn giao ngắn: đã xong gì, đang ở đâu, việc kế tiếp |
| `vision.md`, `backlog.md` | PO | Tầm nhìn, backlog (cột `Plan` trỏ tới file plan của từng story) |
| `sprint_<n>.md`, `model-log.md`, `harness-proposals.md`, `REPORT.md` | SM | Sprint, nhật ký model, đề xuất, báo cáo cuối |

**Quy tắc nhịp:** cuối **mỗi pha**, cập nhật `state.json.phase` (và `sprint`, `current_story`, `waiting`, `last_errors` nếu đổi) rồi cập nhật `progress.md`. Đầu **mỗi lần nối tiếp**, đọc lại `state.json` + `progress.md` trước khi làm gì khác. Không tin vào trí nhớ của ngữ cảnh.

**Mỗi lần nối tiếp làm trọn một pha lớn.** Claude Code buộc dừng sau 8 lần Stop hook nối tiếp liên tiếp, nên đừng kết thúc lượt giữa chừng một story: một lượt nên đi hết DISCOVERY + SPRINT_PLANNING, hoặc trọn một story (PLAN → STORY_DONE), hoặc RETRO + FINAL_REPORT. Khi bị buộc dừng mà run chưa xong, ghi đúng hiện trạng vào `progress.md`; người dùng (hoặc trình chạy headless) sẽ gõ `/autosquad:resume <run-id> <ý tưởng nguyên văn>` (ý tưởng tùy chọn, cần khi story mới phải lập plan — Mục 3.4).

---

## 3. Quy Trình

```
INTAKE → DISCOVERY → SPRINT_PLANNING → [ mỗi story: PLAN → INTERNAL_APPROVAL → BUILD → TEST ⇄ FIX → REVIEW → STORY_DONE ]
                          ▲                                                                              │
                          └────────────────────────── RETRO ◄──────────────────────────────────────────┘
                                                       │ hết item Ready / tất cả WAITING / hết ngân sách
                                                       ▼
                                                 FINAL_REPORT → DỪNG (Chốt Chặn 2)
```

### 3.1. INTAKE (SM)

1. **Tách tham số**: phần trong ngoặc kép (hoặc toàn bộ args nếu không có cờ) là ý tưởng; cờ `--max-sprints`, `--max-hours`, `--max-stories`, `--max-continuations` ghi đè ngân sách mặc định (Mục 6), ghi vào `state.json.budget.max_sprints|max_hours|max_stories|max_continuations` (trình chạy headless `bin/autosquad-run` truyền `--max-continuations` vào đây). Cờ sai dạng (không phải số nguyên dương) → bỏ qua, dùng mặc định, ghi vào `progress.md`.
2. **Kiểm tra ý tưởng**: rỗng, hoặc ngắn hơn 20 ký tự → không khởi động run; đề nghị người dùng gõ lại lệnh với mô tả đầy đủ hơn (dòng duyệt nội bộ cần trích ≥ 20 ký tự nguyên văn).
3. **Đọc luật dự án**: `CLAUDE.md`, `AGENTS.md`, `.claude/rules/*`, danh sách `.claude/agents/` và `.claude/skills/`. Ghi nhận lệnh CI, quy ước nhánh, quy ước commit, danh sách Stop-on-Confirm riêng của dự án.
4. **Sinh `run-id`**: `r<YYYYMMDD>-<n>`, `n` là số nhỏ nhất chưa dùng trong ngày (kiểm tra `docs/autopilot/` ở checkout gốc và mọi worktree). Sinh `<slug>` kebab-case ≤ 40 ký tự từ ý tưởng.
5. **Tạo worktree + nhánh `feat/auto-<slug>`**: nếu dự án có `.claude/rules/WORKTREE_WORKFLOW.md` thì làm đúng theo đó (thư mục `<ROOT>/.claude/worktrees/auto-<slug>`, rẽ từ nhánh tích hợp của dự án, chuẩn bị `node_modules`/thư mục build như tài liệu ghi). Dự án không có quy ước → `git worktree add -b feat/auto-<slug> ../<repo>-auto-<slug> <nhánh mặc định>`. Slug/nhánh đã tồn tại → chọn slug khác, không ghi đè. Thư mục không phải repo git → dừng, báo người dùng.
6. **`EnterWorktree`** với `path` tới worktree vừa tạo. Từ đây mọi thao tác chạy trong worktree này.
7. **Ghi `docs/autopilot/<run-id>/state.json`** theo `templates/state.json`. Trường `idea` phải là **nguyên văn `$ARGUMENTS`** sau khi bỏ khoảng trắng đầu/cuối (giữ nguyên ngoặc kép và cờ nếu có): hook dùng trường này để gắn session với run (so khớp sau khi bỏ khoảng trắng thừa, một lớp ngoặc kép bao ngoài và các cờ `--max-*`), sai một ký tự của ý tưởng là hook không nhận ra run. `phase: "INTAKE"`, `started_at` là thời điểm hiện tại ISO-8601.
8. Tạo `progress.md`, `model-log.md` từ template. Chạy CI của dự án một lần để có **baseline** (ghi kết quả vào `progress.md`; baseline đỏ thì ghi rõ lỗi có sẵn, không coi là lỗi của run).
9. **Chuẩn bị `docs/plans/` (R8.2)** ở gốc worktree: chưa có thì tạo thư mục + `docs/plans/README.md` với bảng chuẩn `| Ngày tạo | Chức năng / Tên Plan | Nhánh Git | Kế hoạch Chi tiết | Trạng thái | Pull Request |`. Dự án đã có chuẩn đặt tên/cấu trúc plan riêng trong `docs/plans/` → theo chuẩn đó; **thư mục luôn là `docs/plans/`**.
10. Chuyển `phase: "DISCOVERY"`.

### 3.2. DISCOVERY (PO)

- Khảo sát codebase bằng agent khảo sát rẻ (ví dụ `Explore`, model Haiku), chỉ lấy tóm tắt.
- Gọi `autosquad:product-owner` với: ý tưởng nguyên văn, tóm tắt khảo sát, đường dẫn worktree, đường dẫn thư mục run, đường dẫn template. PO ghi `vision.md` + `backlog.md`. Nếu có `docs/wishlist/*.md`, PO chỉ đọc tham khảo.
- SM sinh `features.json` từ tiêu chí chấp nhận trong backlog: mỗi tiêu chí một mục, **toàn bộ `failing`**, mỗi mục có `verify_cmd` chạy được (chưa có lệnh cụ thể thì dùng lệnh CI của dự án và để QA thu hẹp sau).
- Story chạm danh sách Stop-on-Confirm ngay từ mô tả → đưa thẳng vào `WAITING`.
- Chuyển `phase: "SPRINT_PLANNING"`.

### 3.3. SPRINT_PLANNING (SM/PM)

Chọn tối đa 3 story `Ready` theo giá trị/rủi ro/công sức và phụ thuộc; ghi `sprint_<n>.md`. Không còn story Ready → sang FINAL_REPORT. Đặt `current_story`, chuyển `phase: "PLAN"`.

### 3.4. Vòng story

Trước mỗi story, kiểm tra ngân sách (Mục 6). Chi tiết từng pha: `references/state-machine.md`.

| Pha | Giao cho | Điều kiện qua pha |
| :--- | :--- | :--- |
| **PLAN** | BA (+ Architect nếu chạm kiến trúc, định dạng ngoài, đồng thời, quyền) | **Mỗi story một file plan** `docs/plans/YYYYMMDD_<slug_snake_case>.md` (mọi loại story, kể cả chỉ ra tài liệu), dòng `> **Chốt Chặn 1**: ⏳ CHƯA DUYỆT` ngay dưới tiêu đề, thêm đúng 1 dòng `📋 Planned` vào `docs/plans/README.md`. SM ghi `state.json.stories.<id>.plan_path` và cột `Plan` của `backlog.md` |
| **INTERNAL_APPROVAL** | PO (khớp tầm nhìn) + Reviewer (thẩm định plan) | Cả hai đạt → SM ghi dòng duyệt bên dưới, README plan → `⏳ In Progress`. Không đạt → BA sửa, tối đa 2 vòng, rồi `WAITING` (README → `⏸ Waiting`) |
| **BUILD** | DEV | Code + test theo plan, trong worktree run (README plan: `⏳ In Progress`) |
| **TEST ⇄ FIX** | QA ↔ DEV | README plan → `🧪 In QA`. CI của dự án PASS, kiểm tra phạm vi PASS, mọi `verify_cmd` của story exit 0 theo output QA trả về → SM đổi `status` thành `passing`. Lỗi → DEV sửa, tối đa `max_fix_rounds` vòng, +1 vòng sau khi leo thang model, rồi `WAITING`. **Mỗi vòng FIX ghi một mục vào `## Nhật ký FIX` của plan story** (không tạo plan mới) |
| **REVIEW** | Reviewer | `APPROVED` → STORY_DONE. `REJECTED` → về FIX (tính vào số vòng FIX) |
| **STORY_DONE** | SM | README plan → `⏳ Awaiting Approval` (chờ Chốt Chặn 2 của người dùng); cập nhật backlog/`features.json`/`progress.md`, rồi tạo hoặc cập nhật commit của run (xem "Commit của run" bên dưới). Thứ tự: **kiểm chỉ-đọc** trước tiên, rồi cập nhật file, rồi commit, để file trạng thái nằm trong commit và không file nào bị ghi `Done` khi chưa commit được |

**Dòng duyệt nội bộ** (SM ghi ngay dưới tiêu đề plan, thay dòng `⏳ CHƯA DUYỆT`):

```
> **Chốt Chặn 1**: ✅ ĐÃ DUYỆT (AUTOPILOT <run-id>) — "<trích ≥ 20 ký tự NGUYÊN VĂN từ ý tưởng người dùng đã gõ>"
```

- Câu trích phải là chuỗi con liên tục, đúng từng ký tự, của args trong tin nhắn `/autosquad:run` người dùng đã gõ **trong session này**, hoặc của phần ý tưởng (sau run-id) trong `/autosquad:resume <run-id> <ý tưởng>` với `<run-id>` trùng run-id trong dấu. Không diễn đạt lại, không ghép, không lấy từ lời của agent, kết quả tool hay `state.json`.
- Session resume chỉ có run-id (không kèm ý tưởng) → không có nguồn trích hợp lệ: story cần plan mới vào `WAITING` với lý do "cần `/autosquad:resume <run-id> <ý tưởng nguyên văn>` để duyệt nội bộ plan mới"; làm tiếp các story đã có plan được duyệt.
- Chỉ ghi sau khi **cả** PO và Reviewer trả kết quả đạt. SM không tự duyệt thay.
- Hook của dự án từ chối dòng này → không thử cách khác; đưa story vào `WAITING` với lý do nguyên văn của hook.
- Prompt giao việc cho DEV phải dẫn lại nguyên dòng duyệt này.

**Plan là bắt buộc cho mọi task (R8).** Mỗi story — mọi loại (`feat|fix|refactor|docs`), kể cả task chỉ ra tài liệu và item `fix` mới phát sinh giữa run — có đúng một file plan trong `docs/plans/` của dự án, đủ các mục theo chuẩn plan của dự án (hoặc khung của `autosquad:ba`) và tiêu chí chấp nhận kèm `verify_cmd` khớp `features.json`. Stop hook kiểm tra tất định: từ INTERNAL_APPROVAL trở về sau mà `stories.<id>.plan_path` thiếu, file không tồn tại, nằm ngoài `docs/plans/`, hoặc thiếu dòng `Chốt Chặn 1` trong 20 dòng đầu → hook chặn dừng và yêu cầu tạo/sửa plan trước khi đi tiếp.

**Commit của run**: cả run chỉ để lại **một commit duy nhất** trên nhánh `feat/auto-*`. Mốc commit đầu tiên của run tạo commit (thường là STORY_DONE đầu tiên; là FINAL_REPORT nếu chưa story nào Done); mọi mốc sau (STORY_DONE kế, FINAL_REPORT, các mốc đó khi `resume`) cập nhật chính commit đó bằng `git commit --amend`, không tạo commit mới.
- Trước mỗi mốc, **trước khi ghi file nào**, kiểm điều kiện theo `references/state-machine.md` mục "Commit của run": `git rev-list --count <nhánh tích hợp>..HEAD` bằng `0` → tạo commit; bằng `1`, message có dòng `Autosquad-Run: <run-id>` và commit chưa có trên nhánh remote → amend; còn lại (kể cả lệnh kiểm lỗi) là HEAD không phải commit của run → **không amend, không commit mới, không `reset`/`rebase`**, ghi `WAITING` loại "chưa commit được" (Mục 5), `features.json` giữ `passing`, và sang FINAL_REPORT.
- Stage **đích danh** từng file (không `git add -A` / `git add .`): file của story, file plan + `docs/plans/README.md`, và thư mục `docs/autopilot/<run-id>/` (gồm `state.json`, `hook-state.json`) để `resume` được.
- Message theo quy ước commit của dự án, tóm tắt cả run kèm danh sách story (không riêng story vừa xong), có dòng `Autosquad-Run: <run-id>` trong khối trailer cuối; viết lại ở mỗi mốc.
- Lệnh: `git -C <đường dẫn tuyệt đối của worktree> commit [--amend] -F - <<'EOF' … EOF`. Không ghi file message bằng Bash, không `cd "$VAR"`.
- Story chưa Done ở FINAL_REPORT: file plan của nó vào commit, mã/test ở lại working tree.
- Không ghi hash của commit vào file nào nằm trong commit (mỗi lần amend đổi hash); cần chỉ tới commit thì ghi lệnh `git log`.
- Không push.

Sau STORY_DONE: còn story trong sprint → story kế (`phase: "PLAN"`); hết → `phase: "RETRO"`.

### 3.5. RETRO (SM/PM)

Ghi vào `sprint_<n>.md`: story Done/WAITING, velocity, bài học. Đọc `model-log.md` để đề xuất chỉnh định tuyến; ghi mọi đề xuất cải tiến vào `harness-proposals.md` (**chỉ đề xuất, không tự áp dụng**). Còn story Ready và còn ngân sách → `sprint += 1`, `phase: "SPRINT_PLANNING"`. Ngược lại → `phase: "FINAL_REPORT"`.

### 3.6. FINAL_REPORT (SM) và dừng

1. Chạy lại CI toàn bộ lần cuối, ghi số liệu thật từ output.
2. Ghi `REPORT.md` theo `templates/report.md`: tầm nhìn, story Done/Waiting/Blocked (kèm đường dẫn plan của **mọi** task), kết quả CI, nhật ký model, chi phí ước tính, commit duy nhất của run (ghi lệnh `git log --oneline <nhánh tích hợp>..<nhánh của run>`, không ghi hash), câu hỏi `WAITING` cần người dùng trả lời, và **lệnh người dùng tự chạy** để phát hành (ví dụ `/release-pr`).
3. Đặt pha kết thúc trong `state.json`: `DONE` (hết việc), `WAITING_ALL` (mọi item còn lại đang chờ người dùng), `BUDGET_EXHAUSTED` (chạm giới hạn). `STALLED` do Stop hook phát hiện; nếu thấy pha này khi nối tiếp thì chỉ viết báo cáo, không làm tiếp.
4. Đưa `REPORT.md`, `progress.md` và pha kết thúc vào commit của run (Mục 3.4, "Commit của run"): `git commit --amend`, hoặc tạo commit nếu run chưa có commit nào. Không tạo commit riêng cho báo cáo. HEAD không phải commit của run → không commit, pha kết thúc `WAITING_ALL`.
5. Tự kiểm: `git rev-list --count <nhánh tích hợp>..HEAD` phải in `1` và `git -C <đường dẫn tuyệt đối của worktree> status --porcelain -- docs/autopilot/<run-id>` không in ra gì. Không đạt → không tự gộp; ghi kết quả thật vào `progress.md` và `state.json.waiting`, nêu trong tin nhắn cuối.
6. **Trình tóm tắt cho người dùng và dừng hẳn lượt**. Đây là Chốt Chặn 2: không push, không gộp, không gọi lệnh phát hành.

---

## 4. Chọn Subagent & Model

- **Ưu tiên subagent của dự án** nếu có trong `.claude/agents/`; không có thì dùng agent của plugin:

| Vai | Agent dự án (nếu có) | Agent plugin |
| :--- | :--- | :--- |
| Product Owner | (thường không có) | `autosquad:product-owner` |
| BA | `req-analyst` | `autosquad:ba` |
| Architect | `spec-writer` | `autosquad:architect` |
| Developer | `rust-dev` (hoặc agent dev tương ứng của dự án) | `autosquad:developer` |
| QA | `qa-tester` | `autosquad:qa` |
| Reviewer | `opus-supervisor` | `autosquad:reviewer` |

  Dự án đặt tên khác → đọc `description` của từng agent trong `.claude/agents/` để ghép vai.
- **Prompt giao việc** luôn gồm: đường dẫn tuyệt đối worktree, tên nhánh, đường dẫn plan, đường dẫn thư mục run, ràng buộc, dòng "Chỉ đọc/ghi trong worktree này; không commit, không push", và yêu cầu trả **tóm tắt ngắn**. Không dán nội dung file dài vào prompt.
- **Model**: theo bảng định tuyến của dự án (ví dụ `CLAUDE.md` mục điều phối model); không có thì dùng bảng mặc định trong `references/model-routing.md`. Truyền tham số `model` khi gọi subagent. Mỗi lần gọi ghi một dòng vào `model-log.md`.
- Subagent không hỏi được người dùng và không gọi được subagent khác: câu hỏi của họ trả về bạn, bạn tự quyết trong phạm vi plan hoặc ghi `WAITING`.

---

## 5. Stop-on-Confirm → `WAITING`

Việc nào cần người dùng quyết định thì **không tự chọn**: ghi vào `state.json.waiting` (`{story, reason}`) và mục WAITING của `backlog.md` kèm câu hỏi cụ thể + phương án, bỏ qua item đó, làm tiếp item **độc lập**. Danh mục chung (đầy đủ và cách ghi: `references/stop-on-confirm.md`):

- Thêm phụ thuộc mới (crate, package), thêm quyền/capability/command lộ ra giao diện, nới chính sách bảo mật (CSP, sandbox).
- Chạm mạng, dịch vụ hệ thống, cài đặt ở mức máy người dùng, bí mật/khóa.
- Sửa hook, rules, settings của dự án.
- Yêu cầu mâu thuẫn nhau hoặc mâu thuẫn với luật dự án; thay đổi kiến trúc lớn; xóa dữ liệu hay thao tác không hoàn tác được.
- Mọi mục dự án tự liệt kê là cần xác nhận.

Mọi item còn lại đều WAITING → FINAL_REPORT với pha `WAITING_ALL`.

---

## 6. Ngân Sách & Phát Hiện Kẹt

Mặc định (`state.json.budget`): `max_sprints` 3, `max_stories` 6, `max_hours` 4, `max_continuations` 60 (tính chung Stop hook và trình chạy headless), `max_fix_rounds` 2 (+1 sau leo thang model).

- Trước mỗi story và mỗi sprint: so `started_at` với giờ hiện tại, đếm story đã làm, số sprint. Chạm giới hạn → không bắt đầu việc mới, sang FINAL_REPORT với `BUDGET_EXHAUSTED`.
- **Lặp cùng lỗi**: sau mỗi lần CI/verify thất bại, tính sha1 của thông báo lỗi đã chuẩn hóa và thêm vào `state.json.last_errors`. Cùng hash xuất hiện 3 lần → story vào `WAITING`, không thử tiếp.
- **Dao động**: một tiêu chí chuyển `passing → failing` quá 2 lần → story vào `WAITING` (sửa chỗ này hỏng chỗ kia).
- **Không tiến triển**: Stop hook tự dừng run với `STALLED` khi 3 lần nối tiếp liên tiếp không đổi diff, `features.json` và pha. Vì vậy mỗi lần nối tiếp phải tạo ra thay đổi thật; không cập nhật trạng thái giả để qua mặt.
- Lý do nối tiếp của Stop hook có thể yêu cầu chuyển story sang WAITING: làm theo.

Chi tiết các tầng vòng lặp và đường leo thang: `references/loops.md`.

---

## 7. Nguyên Tắc Trung Thực

- "Done" được đo bằng **lệnh**: story chỉ Done khi `verify_cmd` exit 0, CI PASS và Reviewer APPROVED. Không đổi `status` thành `passing` khi chưa chạy lệnh.
- Không làm yếu test để xanh (bỏ qua test, nới assert, sửa `verify_cmd` cho dễ qua). Tiêu chí sai thật → ghi lý do vào plan + backlog, để PO xác nhận.
- Báo cáo ghi đúng hiện trạng: bước nào chưa làm được ghi **CHƯA THỰC HIỆN**, không ghi PASS. Số liệu lấy từ output thật.
- Chi phí trong báo cáo là ước tính, ghi rõ là ước tính.
