# Kế Hoạch: S1 — Quy tắc "một commit duy nhất của run" trong playbook

> **Chốt Chặn 1**: ✅ ĐÃ DUYỆT (AUTOPILOT r20261202-1) — "chỉ nhận lại 1 commit duy nhất khi hoàn thành"

- **Run**: `r20261202-1`   **Story**: `S1` (loại `feat`, Epic E1)   **Ngày tạo**: 2026-12-02 (bản 2, sửa sau vòng duyệt nội bộ 1 — xem "Changelog plan")
- **Nhánh**: `feat/auto-single-commit-per-run`
- **Worktree**: `/Users/tonyngo/antigravity/autosquad-plugins-auto-single-commit-per-run`
- **Tầm nhìn**: [`docs/autopilot/r20261202-1/vision.md`](../autopilot/r20261202-1/vision.md)
- **Backlog**: [`docs/autopilot/r20261202-1/backlog.md`](../autopilot/r20261202-1/backlog.md) (mục S1)
- **Tiêu chí máy đọc**: `docs/autopilot/r20261202-1/features.json` (`S1-AC1` … `S1-AC8`)
- **Định tuyến gợi ý**: `[Phase: PLAN] Explore(haiku) -> Code(sonnet: sửa tài liệu playbook) -> Test(haiku: grep + node --test) -> Review(opus: đọc diff theo ngữ nghĩa)`

---

## 1. Mục tiêu

Playbook hiện bắt Scrum Master (SM) tạo một commit ở **mỗi** STORY_DONE và thêm một commit báo cáo ở FINAL_REPORT; mỗi lần resume lại sinh thêm commit. Story này đổi luật trong playbook (skill `run`, skill `resume`, `references/`) thành: **mỗi run chỉ để lại một commit duy nhất** trên nhánh `feat/auto-*`.

Cơ chế (giả định A2 của tầm nhìn): **commit cuốn chiếu**. Mốc commit đầu tiên của run (thường là STORY_DONE đầu tiên; là FINAL_REPORT nếu run chưa có story nào Done) tạo commit; mọi mốc sau cập nhật chính commit đó bằng `git commit --amend`. Bất biến: mọi lúc nhánh có **tối đa 1** commit so với nhánh tích hợp, và **đúng 1** khi dừng ở Chốt Chặn 2.

Story chỉ sửa **tài liệu playbook**. Không sửa mã hook, không thêm quyền, không thêm phụ thuộc.

## 2. Tiêu chí chấp nhận

`verify_cmd` chép nguyên từ `features.json`, chạy từ gốc worktree, exit 0 khi đạt. Không được nới.

| ID | Tiêu chí | `verify_cmd` |
| :--- | :--- | :--- |
| `S1-AC1` | `skills/run/SKILL.md` và `references/state-machine.md` cùng nêu quy tắc một commit duy nhất của run và cách cập nhật commit đó ở các mốc sau | `grep -q "một commit duy nhất" plugins/autosquad/skills/run/SKILL.md && grep -qF "git commit --amend" plugins/autosquad/skills/run/SKILL.md && grep -q "một commit duy nhất" plugins/autosquad/references/state-machine.md && grep -qF "git commit --amend" plugins/autosquad/references/state-machine.md` |
| `S1-AC2` | FINAL_REPORT không còn tạo commit báo cáo riêng: `REPORT.md` và pha kết thúc nằm trong chính commit duy nhất | `! grep -rqE "Commit cục bộ báo cáo\|commit cục bộ cuối" plugins/autosquad/skills plugins/autosquad/references` |
| `S1-AC3` | FINAL_REPORT có bước tự kiểm số commit của nhánh so với nhánh tích hợp trước khi dừng ở Chốt Chặn 2 | `grep -qF "git rev-list --count" plugins/autosquad/skills/run/SKILL.md && grep -qF "git rev-list --count" plugins/autosquad/references/state-machine.md` |
| `S1-AC4` | `skills/resume/SKILL.md` nêu rõ resume (kể cả sau khi trả lời WAITING ở Chốt Chặn 2) không sinh commit mới mà cập nhật commit duy nhất của run | `grep -q "một commit duy nhất" plugins/autosquad/skills/resume/SKILL.md && grep -qF -- "--amend" plugins/autosquad/skills/resume/SKILL.md` |
| `S1-AC5` | Playbook nêu điều kiện an toàn trước khi amend: HEAD không phải commit của run thì không amend, không viết lại lịch sử, đưa vào WAITING/báo cáo | `grep -q "không phải commit của run" plugins/autosquad/references/state-machine.md && grep -q "không phải commit của run" plugins/autosquad/skills/resume/SKILL.md` |
| `S1-AC6` | `references/harness.md` và `references/roles.md` không còn mô tả commit theo từng story | `! grep -rqE "commit Git theo story\|được commit cùng story" plugins/autosquad/references && grep -q "một commit duy nhất" plugins/autosquad/references/harness.md && grep -q "một commit duy nhất" plugins/autosquad/references/roles.md` |
| `S1-AC7` | Message của commit duy nhất theo quy ước commit của dự án và tóm tắt cả run kèm danh sách story | `grep -q "tóm tắt cả run" plugins/autosquad/skills/run/SKILL.md` |
| `S1-AC8` | Không sửa mã hook; CI của dự án vẫn PASS | `git diff --quiet develop -- plugins/autosquad/hooks/guard.mjs plugins/autosquad/hooks/stop-continue.mjs plugins/autosquad/hooks/session-start.mjs plugins/autosquad/hooks/lib.mjs plugins/autosquad/hooks/hooks.json && node --test plugins/autosquad/hooks/*.test.mjs && bash -n plugins/autosquad/bin/autosquad-run` |

> Lưu ý về bảng: trong ô bảng Markdown, dấu `|` của biểu thức grep được viết `\|` để không vỡ cột. Khi chạy, dùng đúng chuỗi trong `features.json` (dấu `|` trần). Nguồn chuẩn là `features.json`.

**Chuỗi mốc** (phải có mặt đúng từng ký tự, **trên cùng một dòng**, không chèn dấu `**`/`` ` `` vào giữa chuỗi): `một commit duy nhất`, `git commit --amend`, `git rev-list --count`, `không phải commit của run`, `tóm tắt cả run`.

**Chuỗi cũ phải biến mất** khỏi `plugins/autosquad/skills` và `plugins/autosquad/references`: `Commit cục bộ báo cáo`, `commit cục bộ cuối`, `commit Git theo story`, `được commit cùng story`.

## 3. Ngoài phạm vi

- Mọi file trong `plugins/autosquad/hooks/` (kể cả chuỗi gợi ý STORY_DONE ở `stop-continue.mjs:53`, vẫn đúng nghĩa).
- `plugins/autosquad/README.md`, `plugins/autosquad/templates/**`, `plugins/autosquad/skills/status/SKILL.md`, `plugins/autosquad/agents/**`: thuộc S2 hoặc không cần đổi.
- **`skills/run/SKILL.md` mục 3.6 bước 2** (câu chứa "danh sách commit cục bộ"): thuộc `S2-AC4`. S1 **giữ nguyên từng ký tự** bước 2; S1 chỉ thay bước 4 và chèn bước mới sau bước 3 (xem 5.1.d).
- Thêm trường vào `templates/state.json` (ví dụ tên nhánh tích hợp): không làm; `templates/progress.md` đã có trường "Nhánh tích hợp" (xem Q1).
- Hook cưỡng chế "tối đa 1 commit", tùy chọn cấu hình chế độ commit, squash nhánh run cũ: đã ghi ở "Sau run này" của backlog.

## 4. Kết quả khảo sát

| Điểm kiểm | Kết quả | Nguồn |
| :--- | :--- | :--- |
| `git commit --amend` trên `feat/auto-*` có bị guard chặn không | **Không chặn.** Nhánh `sub === 'commit'` chỉ kiểm tên nhánh khớp `feat/auto-*`, không xét cờ. Kiểm `--force` chung không khớp `--amend` | `hooks/guard.mjs:288-293`, `:337-344` |
| `git reset` (không `--hard`) trên nhánh run | Guard cho phép, nhưng backlog xếp `git reset` vào việc phải WAITING. Plan **không dùng** `reset`/`rebase` | `hooks/guard.mjs:314-320`; backlog S1 "Ghi chú Stop-on-Confirm" |
| `git branch -r --contains HEAD`, `git rev-list --count`, `git log -1` | Lệnh chỉ đọc, guard không có luật chặn (nhánh `branch` chỉ chặn `-D`/đổi tên `develop`/`main`) | `hooks/guard.mjs:326-335` |
| Tên nhánh tích hợp được ghi ở đâu | Không có trong `state.json`. `templates/progress.md` mục "Bối cảnh cố định (ghi ở INTAKE)" đã có trường **Nhánh tích hợp**; mục INTAKE của `state-machine.md` chưa nhắc việc ghi | `templates/state.json`, `templates/progress.md:13`, `references/state-machine.md` (INTAKE) |
| `hook-state.json` | Chỉ Stop hook ghi, và **chỉ khi pha chưa phải pha kết thúc**: với pha kết thúc hook cho dừng trước khi nạp/ghi `hook-state.json`. FINAL_REPORT đặt pha kết thúc trước khi commit, nên tại Chốt Chặn 2 working tree sạch. Khi `resume` đưa pha về pha đang chạy, hook lại ghi file này ở mỗi lần dừng | `hooks/stop-continue.mjs:152` (`TERMINAL_PHASES`), `skills/run/SKILL.md:57` |
| Cách truyền message nhiều dòng qua guard | Theo kết quả thử của SM trong run này (BA không tự chạy lại): `git -C <worktree tuyệt đối> commit [--amend] -F - <<'EOF' … EOF` qua được guard. Lệnh Bash vừa chứa chuỗi của dòng duyệt plan vừa ghi file bị chặn (GD-08; BA đã gặp đúng lỗi này khi sửa plan bằng script); `cd`/`-C` tới biến shell bị chặn vì không xác định được thư mục | `hooks/guard.mjs:22-23`, `:283-284`, `:469-471` |
| Các chỗ đang mô tả mô hình commit cũ trong vùng S1 | `skills/run/SKILL.md:114,130,143`; `references/state-machine.md:148,155,176`; `references/harness.md:10,34`; `references/roles.md:7,40`; `references/loops.md:26` | grep `commit` |
| Luồng gỡ WAITING khi resume | Mục 3 bước 2 đưa **mọi** story đã được trả lời về `Ready` (tức lập plan lại); chưa có lối về thẳng STORY_DONE | `skills/resume/SKILL.md:36-40` |

## 5. Danh sách file và thay đổi

| File | Thay đổi |
| :--- | :--- |
| `plugins/autosquad/references/state-machine.md` | Thêm một gạch đầu dòng ở INTAKE (ghi tên nhánh tích hợp); sửa STORY_DONE (dòng "Ra", thêm bước 0 kiểm chỉ-đọc, sửa bước 2–4); sửa FINAL_REPORT (dòng "Ra", thêm bước commit và bước tự kiểm); thêm mục chuẩn `## Commit của run` |
| `plugins/autosquad/skills/run/SKILL.md` | Sửa ô STORY_DONE trong bảng 3.4; thay đoạn "Commit ở STORY_DONE" bằng đoạn "Commit của run"; sửa mục 3.6 (thay bước 4, chèn 2 bước) |
| `plugins/autosquad/skills/resume/SKILL.md` | Thêm bước kiểm commit ở Mục 1; sửa Mục 3 (ngoại lệ cho mục WAITING loại "chưa commit được": về STORY_DONE, không về Ready); sửa câu ở Mục 5; thêm Mục 6 "Commit khi resume" |
| `plugins/autosquad/references/harness.md` | Sửa dòng 10 và dòng 34 |
| `plugins/autosquad/references/roles.md` | Sửa dòng 7 và dòng 40 |
| `plugins/autosquad/references/loops.md` | Sửa dòng 26 (BUDGET_EXHAUSTED giữa story) |

Không tạo file mới trong `plugins/`. Số dòng dẫn ở dưới là theo trạng thái hiện tại của nhánh; DEV định vị bằng nội dung, không bằng số dòng.

### 5.1. Nội dung đề xuất

Đoạn văn dưới đây là bản đề xuất; DEV được chỉnh câu chữ cho khớp giọng văn từng file, **miễn giữ đủ ý và đủ chuỗi mốc**. `state-machine.md` là nơi nêu **đầy đủ**; `SKILL.md` nêu rút gọn và dẫn về đó.

#### a. `references/state-machine.md` — mục mới `## Commit của run`

Đặt sau mục `## FINAL_REPORT`, trước dấu `---` và "Bảng chuyển pha rút gọn".

```markdown
## Commit của run

Mỗi run chỉ để lại **một commit duy nhất** trên nhánh `feat/auto-*`, chứa toàn bộ mã, test, file plan, `docs/plans/README.md`, thư mục `docs/autopilot/<run-id>/` và `REPORT.md`. Commit được tạo một lần rồi **cuốn chiếu**: mốc commit đầu tiên của run tạo commit (thường là STORY_DONE đầu tiên; là FINAL_REPORT nếu chưa story nào Done), mọi mốc sau cập nhật chính commit đó bằng `git commit --amend`. Mọi lúc nhánh có tối đa 1 commit so với nhánh tích hợp; khi dừng ở Chốt Chặn 2 có đúng 1.

**Mốc commit**: mỗi STORY_DONE, FINAL_REPORT, và mọi mốc đó trong session `resume`. Ngoài các mốc này không commit.

**Nhánh tích hợp** là nhánh mà nhánh của run rẽ ra ở INTAKE (nhánh tích hợp của dự án, hoặc nhánh mặc định). SM ghi tên nhánh này vào trường "Nhánh tích hợp" của `progress.md` ở INTAKE và dùng lại ở mọi mốc.

**Kiểm trước mỗi mốc commit** (chỉ đọc, làm **trước** khi ghi bất kỳ file nào của mốc đó): xác nhận nhánh hiện tại là `feat/auto-*` của run, rồi chạy `git rev-list --count <nhánh tích hợp>..HEAD`:

| Kết quả | HEAD là gì | Làm gì |
| :--- | :--- | :--- |
| `0` | Run chưa có commit | Tạo commit bằng `git commit` (lần duy nhất của run) |
| `1`, message của HEAD có dòng `Autosquad-Run: <run-id>` đúng run-id này, **và** `git branch -r --contains HEAD` không in ra gì | Commit của run, chưa bị đẩy đi | Cập nhật bằng `git commit --amend`, viết lại message theo hiện trạng mới |
| Mọi trường hợp khác (từ 2 commit trở lên; 1 commit nhưng thiếu dấu run-id; commit đã có trên nhánh remote; lệnh kiểm lỗi hoặc không in ra số) | HEAD **không phải commit của run** | Không amend, không tạo commit mới, không `reset`/`rebase`, không viết lại lịch sử. Xem dưới |

- Lệnh `git rev-list --count` lỗi (nhánh tích hợp không có ở local, sai tên, exit khác 0) hoặc output rỗng: **không** coi là `0`; xử lý như HEAD không phải commit của run.
- Kiểm dấu run-id: trong output của `git log -1 --format=%B` phải có một dòng khớp nguyên dòng `Autosquad-Run: <run-id>` (ví dụ lọc bằng `grep -qx`). Không đòi đó là dòng cuối cùng: công cụ có thể thêm trailer khác (ví dụ `Co-Authored-By:`) trong cùng khối trailer.

**Khi HEAD không phải commit của run** (người dùng đã commit thêm lên nhánh, commit của run đã được push, run được tạo bằng bản playbook cũ, hoặc lệnh kiểm lỗi):
1. Giữ nguyên mọi thay đổi trong working tree, không stage.
2. Ghi một mục loại **"chưa commit được"** vào `state.json.waiting` và `backlog.md`: hiện trạng (`git log --oneline <nhánh tích hợp>..HEAD`, hoặc thông báo lỗi của lệnh kiểm) và yêu cầu duy nhất cho người dùng — tự đưa nhánh, ngoài autopilot, về trạng thái qua được bước kiểm (đúng 1 commit có dòng `Autosquad-Run: <run-id>` và chưa có trên nhánh remote; hoặc 0 commit so với nhánh tích hợp) rồi gõ `/autosquad:resume <run-id>`.
3. Ở STORY_DONE: story vừa xong ghi `WAITING` trong `backlog.md`, dòng plan trong `docs/plans/README.md` → `⏸ Waiting (chưa commit được)`; các tiêu chí trong `features.json` **giữ `passing`**, kết quả `APPROVED` của Reviewer giữ nguyên (story đã qua TEST và REVIEW, chỉ thiếu commit). Không bắt đầu story mới; sang FINAL_REPORT với `WAITING_ALL`.
4. Ở FINAL_REPORT: vẫn viết `REPORT.md` và đặt pha kết thúc, để trong working tree, không commit; nêu rõ trong `REPORT.md` và tin nhắn cuối.
5. Khi `resume` và mục này đã được người dùng trả lời: story **không** về `Ready`, không lập plan lại, không TEST/REVIEW lại; vào thẳng STORY_DONE, chạy lại bước kiểm, đạt thì tạo/cập nhật commit của run, chưa đạt thì giữ `WAITING` và trình lại hiện trạng.

**Stage**: đích danh từng file, không `git add -A`, không `git add .`, không stage file bí mật (`.env`, khóa). Mỗi mốc stage file của story vừa Done (mã, test, file plan, `docs/plans/README.md`) và thư mục `docs/autopilot/<run-id>/`. Không push.

**Lệnh commit**: truyền message qua stdin, không qua file tạm: `git -C <đường dẫn tuyệt đối của worktree> commit -F - <<'EOF' … EOF` (lần tạo) hoặc `git -C <đường dẫn tuyệt đối của worktree> commit --amend -F - <<'EOF' … EOF` (các lần sau). Không ghi file message bằng Bash, không dùng `cd "$VAR"` hay `-C "$VAR"` (hook `guard` từ chối khi không xác định được thư mục); message không chép nguyên dòng duyệt của plan.

**Message** theo quy ước commit của dự án, tóm tắt cả run (không tóm tắt riêng story vừa xong), viết lại ở mỗi mốc:

    <type>(<scope>): <tóm tắt cả run trong một dòng>

    Run <run-id>: <ý tưởng rút gọn>

    Story:
    - <id> (<loại>): <tên story> — Done
    Chưa xong: <id> (<trạng thái>), … | không có

    Autosquad-Run: <run-id>

`<type>` lấy theo story Done có loại nặng nhất (`feat` > `fix` > `refactor` > `docs`); chưa có story Done thì dùng `docs`. Dòng `Autosquad-Run: <run-id>` là dấu nhận diện commit của run, nằm trong khối trailer cuối message, có thể đứng cùng trailer khác.

**Không ghi hash**: mỗi lần amend đổi hash, và một commit không thể chứa hash của chính nó. Không ghi hash của commit vào `state.json`, `progress.md`, `sprint_<n>.md`, `REPORT.md` hay bất kỳ file nào nằm trong commit; khi cần chỉ tới commit, ghi lệnh `git log --oneline <nhánh tích hợp>..<nhánh của run>`.

**Story chưa Done ở FINAL_REPORT** (đang `WAITING`, `Blocked`, hoặc dở dang vì `BUDGET_EXHAUSTED`): mã và test của story đó ở lại working tree, không stage. File plan của nó (kèm `## Nhật ký FIX`), `docs/plans/README.md`, thư mục run và `REPORT.md` vẫn vào commit của run: đó là hồ sơ, không phải kết quả Done.
```

#### b. `references/state-machine.md` — INTAKE, STORY_DONE và FINAL_REPORT

INTAKE: thêm một gạch đầu dòng sau dòng "Worktree theo quy ước của dự án…": `Ghi tên nhánh tích hợp (nhánh mà worktree rẽ ra) vào trường "Nhánh tích hợp" của \`progress.md\`; mọi mốc commit dùng lại tên này (mục "Commit của run").`

STORY_DONE:
- Dòng `| **Ra** | Một commit cục bộ trên \`feat/auto-*\` |` → `| **Ra** | Commit của run trên \`feat/auto-*\` được tạo (mốc commit đầu tiên của run) hoặc cập nhật (các mốc sau) — luôn là một commit duy nhất |`
- **Thêm bước 0, đứng trước bước 1 hiện tại**: `Kiểm chỉ-đọc theo mục "Commit của run", trước khi ghi file nào: \`git rev-list --count <nhánh tích hợp>..HEAD\`, dấu \`Autosquad-Run: <run-id>\` trong message của HEAD, \`git branch -r --contains HEAD\`. Kết quả là HEAD không phải commit của run (kể cả lệnh kiểm lỗi) → không làm các bước dưới: story ghi \`WAITING\` loại "chưa commit được" trong \`backlog.md\` và \`state.json.waiting\`, dòng plan trong \`docs/plans/README.md\` → \`⏸ Waiting (chưa commit được)\`, \`features.json\` giữ \`passing\`; sang FINAL_REPORT với \`WAITING_ALL\`.` Cách đánh số (0, hay đánh lại 1–5) do DEV chọn, miễn bước kiểm đứng trước bước cập nhật backlog/README.
- Bước 1 (cập nhật `backlog.md` → Done, README → `⏳ Awaiting Approval`) giữ nguyên nội dung, chỉ chạy khi bước kiểm đạt.
- Bước 2 giữ ý stage đích danh (có thể rút gọn, dẫn về mục "Commit của run").
- Bước 3 `Commit theo quy ước của dự án. Xác nhận nhánh là feat/auto-* trước khi commit.` → `Tạo hoặc cập nhật commit của run theo kết quả bước kiểm: chưa có commit → \`git commit\`; đã có → \`git commit --amend\`. Lệnh và message theo mục "Commit của run".`
- Bước 4 `Không push.` giữ nguyên.
- Thêm một dòng cuối mục: `Vào STORY_DONE từ \`resume\` sau khi mục WAITING "chưa commit được" được trả lời: không lập plan, TEST hay REVIEW lại; chạy từ bước kiểm.`

FINAL_REPORT:
- Dòng `| **Ra** | \`REPORT.md\`, commit cục bộ cuối, pha kết thúc trong \`state.json\` |` → `| **Ra** | \`REPORT.md\` và pha kết thúc trong \`state.json\`, nằm trong chính commit của run (không có commit báo cáo riêng) |`
- Sau gạch đầu dòng "Chọn pha kết thúc", thêm các gạch đầu dòng:
  - `Trước khi ghi \`REPORT.md\`, chạy cùng bước kiểm chỉ-đọc như STORY_DONE. HEAD không phải commit của run → vẫn viết \`REPORT.md\` nhưng không commit, pha kết thúc \`WAITING_ALL\`.`
  - `Sau khi ghi \`REPORT.md\`, \`progress.md\` và pha kết thúc: đưa chúng vào commit của run theo mục "Commit của run" (\`git commit --amend\`; run chưa có commit nào thì đây là lần tạo commit). Không tạo commit riêng cho báo cáo.`
  - `Story chưa Done: file plan của nó vào commit, mã/test ở lại working tree (mục "Commit của run").`
  - `Tự kiểm trước khi dừng: \`git rev-list --count <nhánh tích hợp>..HEAD\` phải in \`1\`, và \`git status --porcelain -- docs/autopilot/<run-id>\` không in ra gì. Không đạt (kể cả lệnh lỗi) → không tự gộp, không \`reset\`/\`rebase\`; ghi kết quả thật vào \`progress.md\` và \`state.json.waiting\` (để lại trong working tree), nêu trong tin nhắn cuối để người dùng quyết định.`

Bảng chuyển pha rút gọn: không đổi (không có pha mới; STORY_DONE → FINAL_REPORT khi chưa commit được đi theo dòng WAITING sẵn có của bảng, DEV thêm một dòng `| STORY_DONE | HEAD không phải commit của run | WAITING → FINAL_REPORT (\`WAITING_ALL\`) |` cho rõ).

#### c. `skills/run/SKILL.md` — bảng 3.4 và đoạn commit

- Ô STORY_DONE của bảng 3.4: `…; commit cục bộ, cập nhật backlog/…` → `…; cập nhật backlog/\`features.json\`/\`progress.md\`, rồi tạo hoặc cập nhật commit của run (xem "Commit của run" bên dưới)`. Lưu ý thứ tự: **kiểm chỉ-đọc** trước tiên, rồi cập nhật file, rồi commit, để file trạng thái nằm trong commit và không file nào bị ghi `Done` khi chưa commit được.
- Thay nguyên đoạn `**Commit ở STORY_DONE**: …` bằng:

```markdown
**Commit của run**: cả run chỉ để lại **một commit duy nhất** trên nhánh `feat/auto-*`. Mốc commit đầu tiên của run tạo commit (thường là STORY_DONE đầu tiên; là FINAL_REPORT nếu chưa story nào Done); mọi mốc sau (STORY_DONE kế, FINAL_REPORT, các mốc đó khi `resume`) cập nhật chính commit đó bằng `git commit --amend`, không tạo commit mới.
- Trước mỗi mốc, **trước khi ghi file nào**, kiểm điều kiện theo `references/state-machine.md` mục "Commit của run": `git rev-list --count <nhánh tích hợp>..HEAD` bằng `0` → tạo commit; bằng `1`, message có dòng `Autosquad-Run: <run-id>` và commit chưa có trên nhánh remote → amend; còn lại (kể cả lệnh kiểm lỗi) là HEAD không phải commit của run → **không amend, không commit mới, không `reset`/`rebase`**, ghi `WAITING` loại "chưa commit được" (Mục 5), `features.json` giữ `passing`, và sang FINAL_REPORT.
- Stage **đích danh** từng file (không `git add -A` / `git add .`): file của story, file plan + `docs/plans/README.md`, và thư mục `docs/autopilot/<run-id>/` (gồm `state.json`, `hook-state.json`) để `resume` được.
- Message theo quy ước commit của dự án, tóm tắt cả run kèm danh sách story (không riêng story vừa xong), có dòng `Autosquad-Run: <run-id>` trong khối trailer cuối; viết lại ở mỗi mốc.
- Lệnh: `git -C <đường dẫn tuyệt đối của worktree> commit [--amend] -F - <<'EOF' … EOF`. Không ghi file message bằng Bash, không `cd "$VAR"`.
- Story chưa Done ở FINAL_REPORT: file plan của nó vào commit, mã/test ở lại working tree.
- Không ghi hash của commit vào file nào nằm trong commit (mỗi lần amend đổi hash); cần chỉ tới commit thì ghi lệnh `git log`.
- Không push.
```

#### d. `skills/run/SKILL.md` — mục 3.6 FINAL_REPORT

| Bước hiện tại | Sau S1 |
| :--- | :--- |
| 1. Chạy lại CI… | Giữ nguyên |
| 2. Ghi `REPORT.md`… (có "danh sách commit cục bộ") | **Giữ nguyên từng ký tự — thuộc S2-AC4** |
| 3. Đặt pha kết thúc… | Giữ nguyên |
| — | **4 (mới)**: `Đưa \`REPORT.md\`, \`progress.md\` và pha kết thúc vào commit của run (Mục 3.4, "Commit của run"): \`git commit --amend\`, hoặc tạo commit nếu run chưa có commit nào. Không tạo commit riêng cho báo cáo. HEAD không phải commit của run → không commit, pha kết thúc \`WAITING_ALL\`.` |
| — | **5 (mới)**: `Tự kiểm: \`git rev-list --count <nhánh tích hợp>..HEAD\` phải in \`1\` và \`git status --porcelain -- docs/autopilot/<run-id>\` không in ra gì. Không đạt → không tự gộp; ghi kết quả thật vào \`progress.md\` và \`state.json.waiting\`, nêu trong tin nhắn cuối.` |
| 4. Commit cục bộ báo cáo, rồi **trình tóm tắt…** | **6**: `**Trình tóm tắt cho người dùng và dừng hẳn lượt**. Đây là Chốt Chặn 2: không push, không gộp, không gọi lệnh phát hành.` (bỏ vế "Commit cục bộ báo cáo, rồi") |

#### e. `skills/resume/SKILL.md`

- Mục 1, bước 4: nối thêm câu `Chạy \`git rev-list --count <nhánh tích hợp>..HEAD\` và xem message của HEAD để biết commit của run còn nguyên hay không (Mục 6).`
- **Mục 3** ("Mục WAITING đã được trả lời"): bước 2 hiện đưa mọi story về `Ready`, tức lập plan lại. Thêm ngoại lệ ngay sau danh sách 4 bước:

```markdown
**Ngoại lệ — mục WAITING loại "chưa commit được"** (story đã `passing` và Reviewer `APPROVED`, chỉ thiếu commit vì HEAD không phải commit của run): khi người dùng đã trả lời, xóa mục khỏi `state.json.waiting` nhưng **không** đưa story về `Ready` và không áp dụng bước 4. Đặt `current_story` là story đó, `phase: "STORY_DONE"`; giữ nguyên `passing` trong `features.json` và kết quả `APPROVED`. STORY_DONE chỉ chạy lại bước kiểm rồi tạo/cập nhật commit của run (Mục 6). Kiểm vẫn chưa đạt → ghi lại mục WAITING cùng loại kèm hiện trạng mới, không làm gì thêm với story.
```

  Câu cuối Mục 3 (`Sau khi xử lý, còn story Ready → …`) nối thêm: `Có story quay lại STORY_DONE theo ngoại lệ trên thì xử lý nó trước.`
- Mục 5: câu `…kết thúc ở FINAL_REPORT rồi dừng tại Chốt Chặn 2.` nối thêm `Resume không sinh commit mới (Mục 6).`
- Thêm mục mới cuối file:

```markdown
## 6. Commit khi resume

Resume **không sinh commit mới**: run vẫn chỉ có **một commit duy nhất**. Mọi mốc commit trong session resume (STORY_DONE, FINAL_REPORT — kể cả khi resume sau Chốt Chặn 2 để xử lý mục WAITING đã được trả lời) cập nhật commit đó bằng `git commit --amend`, theo `../../references/state-machine.md` mục "Commit của run".

Chỉ amend khi HEAD đúng là commit của run: `git rev-list --count <nhánh tích hợp>..HEAD` in `1`, message của HEAD có dòng `Autosquad-Run: <run-id>` đúng run-id của lệnh resume, và `git branch -r --contains HEAD` không in ra gì. Kết quả `0` (run chưa có commit, hoặc commit cũ đã được gộp vào nhánh tích hợp) → tạo commit. Lệnh kiểm lỗi hoặc không in ra số → không coi là `0`.

HEAD **không phải commit của run** (người dùng đã commit thêm lên nhánh sau Chốt Chặn 2, commit của run đã được push, run được tạo bằng bản playbook cũ nên có nhiều commit không mang dấu, hoặc lệnh kiểm lỗi) → không amend, không tạo commit mới, không `reset`/`rebase`: giữ thay đổi trong working tree, ghi mục `WAITING` loại "chưa commit được" kèm `git log --oneline <nhánh tích hợp>..HEAD`, và yêu cầu người dùng tự đưa nhánh về trạng thái qua được bước kiểm rồi resume lại. Lịch sử người dùng đã tạo hoặc đã đẩy đi không bao giờ bị viết lại trong autopilot.

Mục WAITING "chưa commit được" đã được trả lời → story về thẳng STORY_DONE (Mục 3, ngoại lệ), không lập plan, TEST hay REVIEW lại.

Tại Chốt Chặn 2 working tree sạch (Stop hook không ghi `hook-state.json` khi pha đã kết thúc). Sau khi resume đưa pha về pha đang chạy, `hook-state.json` lại đổi ở mỗi lần dừng; nó được đưa vào commit ở mốc amend kế tiếp.
```

#### f. `references/harness.md`

- Dòng 10: `…\`progress.md\`, commit Git theo story` → `…\`progress.md\`, một commit duy nhất của run trên nhánh \`feat/auto-*\` (cập nhật ở mỗi mốc commit)`
- Dòng 34: `\`state.json\` và \`hook-state.json\` được commit cùng story để \`resume\` được ở session khác.` → `\`state.json\` và \`hook-state.json\` nằm trong commit của run, được cập nhật ở mỗi STORY_DONE và ở FINAL_REPORT, để \`resume\` được ở session khác.`

#### g. `references/roles.md`

- Dòng 7, cột "Được ghi": `…bảng tiến độ plan, commit cục bộ` → `…bảng tiến độ plan, một commit duy nhất của run`
- Dòng 40: `Commit cục bộ ở STORY_DONE.` → `Tạo commit của run ở mốc commit đầu tiên của run, các mốc sau cập nhật chính commit đó (\`git commit --amend\`); không tạo commit thứ hai.`

#### h. `references/loops.md`

- Dòng 26, câu cuối `Việc dở giữ nguyên trong working tree, không commit như thể đã Done.` → `Mã và test của story dở giữ nguyên trong working tree, không stage, không đưa vào commit của run như thể đã Done; thư mục run, \`REPORT.md\` và file plan của story dở vẫn vào commit đó ở FINAL_REPORT (áp dụng cho mọi story chưa Done, xem \`state-machine.md\` mục "Commit của run").`

## 6. Các bước triển khai

1. Sửa `references/state-machine.md` trước (5.1.a, 5.1.b, gồm cả dòng mới ở INTAKE và bước kiểm ở STORY_DONE): đây là nguồn chuẩn, các file khác dẫn về.
2. Sửa `skills/run/SKILL.md` (5.1.c, 5.1.d). Không chạm bước 2 của mục 3.6.
3. Sửa `skills/resume/SKILL.md` (5.1.e: Mục 1, ngoại lệ ở Mục 3, Mục 5, Mục 6 mới).
4. Sửa `references/harness.md`, `references/roles.md`, `references/loops.md` (5.1.f–h).
5. Chạy toàn bộ `verify_cmd` ở Mục 2 và các kịch bản ở Mục 7; đọc lại 6 file để chắc không còn câu nào nói "mỗi story một commit" bằng cách diễn đạt khác (grep không bắt được).
6. Không commit, không push (việc của SM ở STORY_DONE).

Lưu ý cho DEV: sửa các file này bằng công cụ Edit/Write, không bằng script qua Bash (lệnh Bash vừa ghi file vừa chứa chuỗi của dòng duyệt sẽ bị guard chặn).

## 7. Kịch bản kiểm thử

| ID | Phủ tiêu chí | Kịch bản | Lệnh (exit 0 khi đạt) |
| :--- | :--- | :--- | :--- |
| T1 | `S1-AC1` | `run/SKILL.md` và `state-machine.md` có quy tắc và cách cập nhật | `verify_cmd` của `S1-AC1` |
| T2 | `S1-AC2` | Không còn commit báo cáo riêng | `verify_cmd` của `S1-AC2` |
| T3 | `S1-AC3` | Có bước tự kiểm số commit ở FINAL_REPORT | `verify_cmd` của `S1-AC3` |
| T4 | `S1-AC4` | Resume không sinh commit mới | `verify_cmd` của `S1-AC4` |
| T5 | `S1-AC5` | Điều kiện an toàn trước khi amend | `verify_cmd` của `S1-AC5` |
| T6 | `S1-AC6` | `harness.md`, `roles.md` hết mô tả commit theo story | `verify_cmd` của `S1-AC6` |
| T7 | `S1-AC7` | Message tóm tắt cả run | `verify_cmd` của `S1-AC7` |
| T8 | `S1-AC8` | Hook không đổi, CI PASS | `verify_cmd` của `S1-AC8` |
| T9 | Phạm vi | Trong `plugins/autosquad` chỉ 6 file ở Mục 5 thay đổi | `test -z "$(git status --porcelain -- plugins/autosquad \| grep -vE ' plugins/autosquad/(skills/run/SKILL\.md\|skills/resume/SKILL\.md\|references/(state-machine\|harness\|roles\|loops)\.md)$')"` |
| T10 | Ranh giới S2 | Bước 2 mục 3.6 chưa bị S1 đụng tới | `grep -qF "danh sách commit cục bộ" plugins/autosquad/skills/run/SKILL.md` |
| T11 | `S1-AC5` (bổ sung) | Dấu nhận diện có ở cả ba nơi | `grep -qF "Autosquad-Run:" plugins/autosquad/references/state-machine.md && grep -qF "Autosquad-Run:" plugins/autosquad/skills/run/SKILL.md && grep -qF "Autosquad-Run:" plugins/autosquad/skills/resume/SKILL.md` |
| T12 | `S1-AC2`, `S1-AC6` (bổ sung) | S1 không đưa thêm chuỗi cũ mà S2 sẽ kiểm | `! grep -rqE "commit cục bộ từng story\|Mỗi story Done là một commit" plugins/autosquad/skills plugins/autosquad/references` |
| T13 | `S1-AC4`, `S1-AC5` (bổ sung) | Luồng WAITING "chưa commit được" có ở playbook và resume; resume đưa story về STORY_DONE | `grep -qF "chưa commit được" plugins/autosquad/references/state-machine.md && grep -qF "chưa commit được" plugins/autosquad/skills/run/SKILL.md && grep -qF "chưa commit được" plugins/autosquad/skills/resume/SKILL.md && grep -qF "STORY_DONE" plugins/autosquad/skills/resume/SKILL.md` |
| T14 | `S1-AC3` (bổ sung) | Tự kiểm có kiểm thư mục run sạch; cách commit qua stdin được ghi | `grep -qF "git status --porcelain -- docs/autopilot/" plugins/autosquad/references/state-machine.md && grep -qF "commit --amend -F -" plugins/autosquad/references/state-machine.md` |

T9–T14 là kiểm bổ sung của plan, không thay và không nới tiêu chí trong `features.json`. Dấu `\|` trong bảng: khi chạy thay bằng `|` trần. T9 chạy trước STORY_DONE (thay đổi còn trong working tree).

**Kiểm bằng mắt (Reviewer)**: grep chỉ chứng minh chữ có mặt. Reviewer đọc diff và xác nhận (1) ba nơi nêu điều kiện amend không mâu thuẫn nhau; (2) không còn câu nào ngụ ý nhiều commit; (3) thứ tự trong 3.6 là ghi file → commit → tự kiểm → dừng; (4) ở STORY_DONE bước kiểm chỉ-đọc đứng trước bước cập nhật backlog/README; (5) ngoại lệ ở resume Mục 3 không mâu thuẫn với bước 2 và bước 4 của mục đó.

## 8. Trường hợp biên và rủi ro

| Trường hợp / Rủi ro | Xử lý trong plan |
| :--- | :--- |
| Run kết thúc mà chưa story nào Done (toàn WAITING) | `rev-list --count` in `0` ở FINAL_REPORT → FINAL_REPORT là mốc commit đầu tiên; vẫn đúng 1 commit. `<type>` là `docs` |
| Người dùng commit thêm lên nhánh sau Chốt Chặn 2 rồi resume | Count ≥ 2, hoặc HEAD thiếu dấu run-id → không amend, WAITING "chưa commit được" |
| Người dùng push commit của run (ví dụ chạy lệnh phát hành) rồi resume | `git branch -r --contains HEAD` có kết quả → không amend, WAITING. Giới hạn: chỉ thấy theo remote-tracking ref cục bộ; push từ máy khác mà chưa fetch thì không phát hiện được (autopilot không được push nên amend cũng không tự lan ra remote) |
| Người dùng rebase nhánh run lên nhánh tích hợp mới, hoặc tự sửa message nhưng giữ dấu | Count vẫn `1`, dấu còn → vẫn là commit của run, amend được |
| Commit của run đã được gộp vào nhánh tích hợp, người dùng resume | Count `0` → tạo commit mới; không viết lại lịch sử |
| Run tạo theo playbook cũ (nhiều commit, không có dấu) được resume bằng plugin mới | Count ≥ 2 hoặc thiếu dấu → WAITING "chưa commit được" ở mọi mốc commit. An toàn (không viết lại lịch sử); người dùng tự gộp nhánh về 1 commit có dấu nếu muốn chạy tiếp |
| Story đã `passing` + `APPROVED` nhưng chưa commit được, rồi resume | Ngoại lệ ở resume Mục 3: về thẳng STORY_DONE, không lập plan lại; `features.json` giữ `passing` |
| Bước kiểm không đạt sau khi đã ghi `Done` vào backlog/README | Tránh bằng bước 0 chỉ-đọc ở STORY_DONE: kiểm trước, ghi sau |
| Tên nhánh tích hợp không có trong `state.json` | `templates/progress.md` đã có trường "Nhánh tích hợp"; S1 thêm lời nhắc ở INTAKE của `state-machine.md`. `progress.md` thiếu trường này hoặc tên sai → lệnh kiểm lỗi → WAITING (không đoán) |
| `git rev-list --count` lỗi hoặc output rỗng (nhánh tích hợp không có ở local, sai tên) | Không coi là `0`; xử lý như HEAD không phải commit của run → WAITING |
| `hook-state.json` sau commit cuối | Stop hook không ghi file này khi pha đã là pha kết thúc (`stop-continue.mjs:152`), nên tại Chốt Chặn 2 working tree sạch; bước tự kiểm có thêm `git status --porcelain -- docs/autopilot/<run-id>` rỗng. Sau resume file lại đổi và vào commit ở mốc amend kế |
| Story `WAITING`/`Blocked`/dở dang có plan nhưng không Done | File plan (kèm Nhật ký FIX) vào commit ở FINAL_REPORT; mã/test ở lại working tree. Hệ quả: tại Chốt Chặn 2 working tree có thể còn mã dở ngoài thư mục run — đúng ý, tự kiểm chỉ đòi thư mục run sạch |
| Công cụ tự thêm trailer `Co-Authored-By:` vào message | Dấu `Autosquad-Run:` chỉ cần là một dòng nguyên vẹn trong khối trailer, không cần là dòng cuối; kiểm bằng khớp nguyên dòng |
| Message chứa chuỗi của dòng duyệt, hoặc ghi message ra file bằng Bash | Guard chặn (GD-08). Playbook quy định truyền message qua stdin (`-F -` + heredoc) và không chép dòng duyệt vào message |
| Tự kiểm ở FINAL_REPORT không đạt | Không tự sửa bằng `reset`/`rebase`; báo người dùng. Kết quả tự kiểm không thể nằm trong commit nó kiểm → ghi vào file trong working tree và tin nhắn cuối |
| Chỉ là tài liệu, không cưỡng chế tất định | Chấp nhận trong S1; hook cưỡng chế đã ở "Sau run này" |
| Chuỗi mốc bị ngắt dòng hoặc bị chèn `**` → grep trượt | Đã nêu ở Mục 2; QA chạy đủ `verify_cmd` |
| S1 và S2 cùng sửa mục 3.6 của `run/SKILL.md` | S1 không chạm bước 2 (T10); S2 chạy sau S1 và chỉ sửa câu "danh sách commit cục bộ" |
| Amend đổi hash → tài liệu tham chiếu hash cũ bị sai | Quy tắc "không ghi hash". Template còn cột `Commit`/"hash ngắn" là việc của S2; giữa S1 và S2 playbook và template tạm lệch nhau |
| Run này (dogfood) đang chạy bằng bản plugin đã cài, chưa có luật mới | Ngoài phạm vi plan; SM xử lý theo giả định A4 của tầm nhìn |

## 9. Stop-on-Confirm

**Không có** việc nào trong plan chạm danh mục Stop-on-Confirm: không sửa hook, không quyền mới (`git commit --amend` nằm trong quyền `git commit` sẵn có — giả định A5 của tầm nhìn, plan không kiểm chứng được cấu hình quyền của người dùng), không phụ thuộc, không mạng, không bí mật.

Điều kiện để giữ kết luận này: nếu trong BUILD/TEST phát hiện phải sửa file trong `plugins/autosquad/hooks/`, phải dùng `git reset`/`rebase`, hoặc `git commit --amend` bị hệ thống quyền từ chối → dừng, đưa story vào `WAITING`, không tìm đường vòng.

## 10. Giả định và câu hỏi mở

- **Giả định G1**: dấu nhận diện là dòng `Autosquad-Run: <run-id>` trong message. Tên dấu do BA đề xuất, chưa có tiền lệ trong repo.
- **Giả định G2**: cách commit `git -C <worktree tuyệt đối> commit [--amend] -F - <<'EOF' … EOF` qua được guard là theo kết quả thử của SM trong run này; BA không tự chạy lại (BA không được commit). QA không cần chạy lệnh này để nghiệm thu S1.
- **Q1 (đã nhẹ đi)**: tên nhánh tích hợp đã có chỗ ghi trong `templates/progress.md`; S1 không cần trường mới trong `state.json`. Muốn có trường máy đọc được thì là item sau run.
- **Q2 (đã chốt ở vòng duyệt 1)**: khi HEAD không phải commit của run chỉ có một lối ra — người dùng tự đưa nhánh về trạng thái qua được bước kiểm rồi resume. Phương án cho SM tạo thêm commit thứ hai đã bỏ: playbook không có luật cho nhánh từ 2 commit trở lên nên sẽ WAITING mãi.
- **Q3 (đã mở rộng)**: mọi story chưa Done ở FINAL_REPORT (không chỉ `BUDGET_EXHAUSTED`) có file plan trong commit, mã/test ở lại working tree.

## Changelog plan

**Vòng duyệt 1 (2026-12-02) — PO đạt, Reviewer chưa đạt; đã sửa:**
1. Thêm sửa `resume/SKILL.md` Mục 3: mục WAITING "chưa commit được" đã trả lời → story về STORY_DONE, giữ `passing` + `APPROVED`; nêu lại ở `state-machine.md` "Commit của run" và resume Mục 6 (5.1.a, 5.1.b, 5.1.e; T13).
2. STORY_DONE thêm bước 0 kiểm chỉ-đọc trước khi cập nhật backlog/README; không đạt → backlog `WAITING`, README `⏸ Waiting (chưa commit được)`, `features.json` giữ `passing` (5.1.b).
3. Bỏ phương án tạo thêm commit thứ hai khỏi câu hỏi WAITING và Q2.
4. Sửa mô tả `hook-state.json` (Mục 4, Mục 8, resume Mục 6): Stop hook không ghi khi pha đã kết thúc → working tree sạch tại Chốt Chặn 2; tự kiểm thêm `git status --porcelain -- docs/autopilot/<run-id>` (T14).
5. `git rev-list --count` lỗi hoặc output rỗng → coi là HEAD không phải commit của run.
6. Mọi story chưa Done: file plan vào commit ở FINAL_REPORT, mã/test ở lại working tree.
7. Thống nhất cách gọi "mốc commit đầu tiên của run" (Mục 1, 5.1.a, 5.1.c, 5.1.f, 5.1.g).
8. Ghi cách commit qua stdin (`-F -` + heredoc, `git -C` đường dẫn tuyệt đối) vào playbook (5.1.a, 5.1.c).
9. Dấu `Autosquad-Run:` nằm trong khối trailer, không đòi là dòng cuối; kiểm bằng khớp nguyên dòng.
10. Mục 8 thêm ca run cũ resume bằng plugin mới; Q1 làm nhẹ vì `templates/progress.md` đã có trường "Nhánh tích hợp".
11. Thêm một gạch đầu dòng ở INTAKE của `state-machine.md` nhắc ghi tên nhánh tích hợp (5.1.b).

Không đổi: `verify_cmd` của `S1-AC1` … `S1-AC8`; phạm vi vẫn 6 file; T13, T14 là kiểm bổ sung mới.

## Nhật ký FIX

