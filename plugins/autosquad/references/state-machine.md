# Máy Trạng Thái Autopilot

Chi tiết từng pha của một run `autosquad`. Scrum Master (agent chính) đọc mục tương ứng khi **vào** pha. Giá trị `phase` trong `state.json` đúng bằng tên pha viết hoa ở đây.

```
INTAKE → DISCOVERY → SPRINT_PLANNING → [ PLAN → INTERNAL_APPROVAL → BUILD → TEST ⇄ FIX → REVIEW → STORY_DONE ] → RETRO → (sprint mới | FINAL_REPORT)
```

Pha kết thúc (Stop hook cho dừng): `DONE`, `WAITING_ALL`, `BUDGET_EXHAUSTED`, `STALLED`.

Một **run** = 1 worktree + 1 nhánh `feat/auto-<slug>` + N plan (một plan mỗi story, luôn trong `docs/plans/` của dự án — R8). Mọi hiện vật của run nằm trong `<worktree>/docs/autopilot/<run-id>/`.

**Vòng đời trạng thái trong `docs/plans/README.md`** (đúng 1 dòng mỗi plan; SM cập nhật): `📋 Planned` (PLAN) → `⏳ In Progress` (sau duyệt nội bộ, BUILD) → `🧪 In QA` (TEST/FIX/REVIEW) → `⏳ Awaiting Approval` (STORY_DONE; chờ Chốt Chặn 2 của người dùng). Story vào WAITING → `⏸ Waiting` kèm lý do ngắn.

**Quy tắc chung cho mọi pha**
1. Đầu pha: đọc `state.json` + `progress.md`.
2. Cuối pha: ghi `state.json` (pha kế tiếp) rồi `progress.md`. Ghi `state.json` nguyên khối (đọc, sửa trường, ghi lại toàn bộ JSON hợp lệ); không bao giờ ghi `hook-state.json`.
3. Kiểm tra ngân sách trước khi bắt đầu story hoặc sprint mới.
4. Gặp việc thuộc Stop-on-Confirm: ghi WAITING, bỏ qua, làm việc độc lập khác (`stop-on-confirm.md`).

---

## INTAKE

| | |
| :--- | :--- |
| **Ai** | SM |
| **Vào** | Người dùng gõ `/autosquad:run "<ý tưởng>" [cờ]` |
| **Ra** | Worktree + nhánh, `state.json`, `progress.md`, `model-log.md`, baseline CI |
| **Kế tiếp** | `DISCOVERY` |

- `run-id` = `r<YYYYMMDD>-<n>`; `slug` kebab-case, chỉ `a-z0-9-`, ≤ 40 ký tự.
- Worktree theo quy ước của dự án nếu có (`.claude/rules/WORKTREE_WORKFLOW.md` hoặc tương đương), rẽ từ nhánh tích hợp, **không** rẽ từ HEAD đang bẩn.
- Ghi tên nhánh tích hợp (nhánh mà worktree rẽ ra) vào trường "Nhánh tích hợp" của `progress.md`; mọi mốc commit dùng lại tên này (mục "Commit của run").
- `state.json.idea` = nguyên văn tham số của lệnh (đã trim). Hook so khớp chuỗi này với tin nhắn người dùng để gắn session ↔ run.
- Cờ ngân sách không hợp lệ (không phải số dương) → dùng mặc định và ghi chú trong `progress.md`.
- Chuẩn bị `docs/plans/` ở gốc worktree (R8.2): chưa có → tạo thư mục + `docs/plans/README.md` với bảng chuẩn `Ngày tạo | Chức năng / Tên Plan | Nhánh Git | Kế hoạch Chi tiết | Trạng thái | Pull Request`. Dự án đã có chuẩn riêng trong `docs/plans/` → theo chuẩn đó, nhưng thư mục luôn là `docs/plans/`.
- Baseline CI: chạy bộ kiểm tra chuẩn của dự án một lần. Đỏ sẵn → ghi danh sách lỗi có sẵn; các lỗi này không tính cho story nào, nhưng báo cáo cuối phải nêu.
- Dừng ngay (không tạo run) khi: ý tưởng rỗng/quá ngắn, không phải repo git, session đã chạy lệnh lập kế hoạch thủ công của dự án.

## DISCOVERY

| | |
| :--- | :--- |
| **Ai** | PO (`autosquad:product-owner`), có agent khảo sát hỗ trợ |
| **Ra** | `vision.md`, `backlog.md`, `features.json` |
| **Kế tiếp** | `SPRINT_PLANNING` |

- Khảo sát codebase trước (model rẻ), chỉ chuyển tóm tắt cho PO: cấu trúc module, điểm chạm khả dĩ, lệnh CI, ràng buộc phạm vi.
- `vision.md`: vấn đề, người dùng, mục tiêu **đo được**, ngoài phạm vi, giả định.
- `backlog.md`: epic → story; mỗi story có user story, tiêu chí chấp nhận kiểm chứng được, điểm giá trị / rủi ro / công sức, phụ thuộc, loại (`feat|fix|refactor|docs`), trạng thái.
- Trạng thái story: `Ready` → `In Progress` → `Done`; nhánh rẽ: `WAITING` (chờ người dùng), `Blocked` (phụ thuộc story chưa xong), `Cancelled`.
- SM sinh `features.json`: mỗi tiêu chí chấp nhận một mục, `status: "failing"`. `id` dạng `<story>-AC<n>`.
- Giả định PO phải đặt ra để đi tiếp được ghi vào mục Giả định của `vision.md`. Giả định chạm danh mục Stop-on-Confirm → story liên quan vào WAITING thay vì giả định.
- Ý tưởng quá lớn so với ngân sách: PO vẫn viết backlog đầy đủ, đánh dấu phần vượt ngân sách là "sau run này".

## SPRINT_PLANNING

| | |
| :--- | :--- |
| **Ai** | SM/PM |
| **Ra** | `sprint_<n>.md` |
| **Kế tiếp** | `PLAN` (story đầu) hoặc `FINAL_REPORT` (không còn Ready) |

- Chọn ≤ 3 story Ready. Thứ tự ưu tiên: gỡ phụ thuộc trước, rồi giá trị cao / rủi ro thấp / công sức nhỏ.
- Không chọn hai story cùng sửa một vùng mã có nguy cơ xung đột trong một sprint, trừ khi xếp tuần tự.
- Ghi mục tiêu sprint một câu, đo được.
- Số story đã làm + số chọn không vượt `max_stories`.

## PLAN

| | |
| :--- | :--- |
| **Ai** | BA; thêm Architect khi story chạm kiến trúc, định dạng dữ liệu ngoài, đồng thời, quyền/bảo mật, hợp đồng giữa các module |
| **Ra** | File plan `docs/plans/YYYYMMDD_<slug_snake_case>.md` của story, trạng thái chưa duyệt; `stories.<id>.plan_path` trong `state.json`; 1 dòng `📋 Planned` trong `docs/plans/README.md` |
| **Kế tiếp** | `INTERNAL_APPROVAL` |

- BA nhận: story + tiêu chí chấp nhận (id trong `features.json`), `vision.md`, đường dẫn worktree, chuẩn plan của dự án (skill/tài liệu lập kế hoạch nếu có).
- **Mọi story đều có plan** (R8.1), mọi loại `feat|fix|refactor|docs`, kể cả task chỉ ra tài liệu (wishlist, báo cáo, đặc tả) và item `fix` mới phát sinh giữa run. Plan luôn nằm ở `docs/plans/`, không đặt ở `docs/wishlist/` hay nơi khác.
- Plan phải có (R8.3): dòng `> **Chốt Chặn 1**: ⏳ CHƯA DUYỆT` ngay dưới tiêu đề; phần đầu gồm run-id, story ID, nhánh, worktree, đường dẫn `vision.md`/`backlog.md`; mục tiêu, danh sách file chạm tới, các bước, kịch bản kiểm thử ánh xạ từng tiêu chí, `verify_cmd` cụ thể cho từng tiêu chí (khớp `features.json`), rủi ro, mục Stop-on-Confirm phát hiện được.
- BA luôn để plan ở trạng thái chưa duyệt (`⏳ CHƯA DUYỆT`). BA không tự duyệt.
- SM ghi `state.json.stories.<id>.plan_path` (đường dẫn tương đối từ gốc worktree) và cột `Plan` của `backlog.md`; cập nhật `verify_cmd` trong `features.json` theo plan.
- **Stop hook kiểm tra** (R8.7) từ pha kế tiếp trở đi: thiếu `plan_path`, file không tồn tại, ngoài `docs/plans/`, hoặc không có `Chốt Chặn 1` trong 20 dòng đầu → chặn dừng, yêu cầu tạo/sửa plan.
- BA báo story chạm Stop-on-Confirm → WAITING, chuyển story kế.

## INTERNAL_APPROVAL

| | |
| :--- | :--- |
| **Ai** | PO + Reviewer, hai lần gọi độc lập |
| **Ra** | Dòng duyệt AUTOPILOT trong plan, hoặc góp ý |
| **Kế tiếp** | `BUILD`; không đạt sau 2 vòng sửa → WAITING |

- PO trả lời: plan có khớp `vision.md` và tiêu chí chấp nhận của story không; có vượt phạm vi không.
- Reviewer trả lời: plan có khả thi, đủ test, tuân thủ luật dự án, có rủi ro chưa nêu không. Kết luận `APPROVED` / `REJECTED` kèm lý do.
- Cả hai đạt → SM ghi:
  ```
  > **Chốt Chặn 1**: ✅ ĐÃ DUYỆT (AUTOPILOT <run-id>) — "<trích ≥ 20 ký tự nguyên văn từ ý tưởng>"
  ```
  Dự án không dùng dấu Chốt Chặn → vẫn ghi dòng này ngay dưới tiêu đề plan làm bằng chứng. Sau đó đổi dòng README của plan sang `⏳ In Progress`.
- Một bên không đạt → BA sửa theo góp ý (tối đa 2 vòng), duyệt lại từ đầu cả hai bên.
- Với story chỉ chạm giao diện nhỏ hoặc tài liệu, bảng định tuyến có thể cho Reviewer dùng model thấp hơn, nhưng **không bỏ** bước duyệt plan.

## BUILD

| | |
| :--- | :--- |
| **Ai** | DEV |
| **Ra** | Mã + test trong worktree, chưa commit |
| **Kế tiếp** | `TEST` |

- Prompt cho DEV: worktree, nhánh, đường dẫn plan, **nguyên dòng duyệt**, danh sách tiêu chí + `verify_cmd`, lệnh tự kiểm.
- DEV không commit, không push, không thêm phụ thuộc/quyền ngoài plan; điểm lệch plan trả về trong báo cáo.
- DEV báo cần thứ ngoài plan thuộc Stop-on-Confirm → WAITING; phần đã code giữ nguyên trong working tree nếu vô hại, ngược lại SM yêu cầu DEV hoàn tác **đúng các file DEV đã sửa** (không `reset --hard`).

## TEST ⇄ FIX

| | |
| :--- | :--- |
| **Ai** | QA ↔ DEV |
| **Ra** | `features.json` cập nhật, kết quả CI |
| **Kế tiếp** | `REVIEW`; hết vòng FIX → leo thang model → WAITING |

- QA chạy: CI chuẩn của dự án, kiểm tra phạm vi của dự án (nếu có), rồi từng `verify_cmd` của story. QA không sửa mã sản phẩm, không sửa test.
- QA chỉ đọc và chạy lệnh, trả bảng kết quả kèm exit code. SM đổi `status` thành `passing` dựa trên output đó, và chỉ khi lệnh exit 0.
- Vào TEST: README plan → `🧪 In QA` (giữ nguyên qua FIX và REVIEW).
- Thất bại → `phase: "FIX"`: SM ghi hash lỗi vào `last_errors`, thêm một mục vào phần `## Nhật ký FIX` của **chính plan story** (mẫu `templates/fix-plan.md`; không tạo plan mới — R8.5) rồi giao DEV. Sau khi DEV sửa → quay lại `TEST`.
- Đếm vòng FIX theo story. Hết `max_fix_rounds` → leo thang model cho DEV (xem `model-routing.md`) và thêm đúng 1 vòng. Vẫn thất bại → WAITING.
- Lỗi không thuộc story (lỗi có sẵn ở baseline, lỗi môi trường) → không tính vòng FIX; ghi thành item `fix` mới trong backlog nếu sửa được, hoặc ghi vào báo cáo.
- Kiểm thử cần thao tác tay (giao diện, cài đặt) mà agent không làm được → ghi **CHƯA THỰC HIỆN — cần kiểm tra thủ công** kèm checklist; không ghi PASS.

## REVIEW

| | |
| :--- | :--- |
| **Ai** | Reviewer (chỉ đọc) |
| **Ra** | `APPROVED` / `REJECTED` + danh sách phát hiện |
| **Kế tiếp** | `STORY_DONE` hoặc `FIX` |

- Reviewer đối chiếu diff với plan, luật phạm vi của dự án, chất lượng test (có làm yếu test không), rủi ro bảo mật/đồng thời.
- `REJECTED` → về `FIX`, tính vào số vòng FIX của story.
- Phát hiện mức nhẹ không chặn → ghi thành item mới trong backlog.

## STORY_DONE

| | |
| :--- | :--- |
| **Ai** | SM |
| **Ra** | Commit của run trên `feat/auto-*` được tạo (mốc commit đầu tiên của run) hoặc cập nhật (các mốc sau) — luôn là một commit duy nhất |
| **Kế tiếp** | `PLAN` (story kế trong sprint) hoặc `RETRO` |

Điều kiện vào: mọi tiêu chí của story `passing` + CI PASS + Reviewer `APPROVED`.

0. Kiểm chỉ-đọc theo mục "Commit của run", trước khi ghi file nào: `git rev-list --count <nhánh tích hợp>..HEAD`, dấu `Autosquad-Run: <run-id>` trong message của HEAD, `git branch -r --contains HEAD`. Kết quả là HEAD không phải commit của run (kể cả lệnh kiểm lỗi) → không làm các bước dưới: story ghi `WAITING` loại "chưa commit được" trong `backlog.md` và `state.json.waiting`, dòng plan trong `docs/plans/README.md` → `⏸ Waiting (chưa commit được)`, `features.json` giữ `passing`; sang FINAL_REPORT với `WAITING_ALL`.
1. (Chỉ chạy khi bước 0 đạt) Cập nhật `backlog.md` (story → Done), `sprint_<n>.md`, và dòng của plan trong `docs/plans/README.md` → `⏳ Awaiting Approval` (chờ Chốt Chặn 2 của người dùng).
2. `git status` → stage **đích danh** từng file của story (gồm file plan và `docs/plans/README.md`) + thư mục `docs/autopilot/<run-id>/`, theo mục "Commit của run". Không `git add -A`, không `git add .`. Không stage file bí mật (`.env`, khóa).
3. Tạo hoặc cập nhật commit của run theo kết quả bước kiểm: chưa có commit → `git commit`; đã có → `git commit --amend`. Lệnh và message theo mục "Commit của run".
4. Không push.

Vào STORY_DONE từ `resume` sau khi mục WAITING "chưa commit được" được trả lời: không lập plan, TEST hay REVIEW lại; chạy từ bước 0.

## RETRO

| | |
| :--- | :--- |
| **Ai** | SM/PM |
| **Ra** | Mục Review & Retro trong `sprint_<n>.md`, `harness-proposals.md` |
| **Kế tiếp** | `SPRINT_PLANNING` (sprint mới) hoặc `FINAL_REPORT` |

- Sprint review: story Done / WAITING / chuyển sprint sau; mục tiêu sprint đạt chưa.
- Retro: điều gì tốn vòng FIX, model nào hay thất bại ở loại việc nào (từ `model-log.md`), tiêu chí nào khó kiểm chứng.
- Đề xuất cải tiến harness ghi vào `harness-proposals.md`. **Không tự áp dụng**: không sửa hook, rules, settings, bảng định tuyến của dự án.
- Lỗi phát sinh ngoài story thành item `fix` mới trong backlog.

## FINAL_REPORT

| | |
| :--- | :--- |
| **Ai** | SM |
| **Ra** | `REPORT.md` và pha kết thúc trong `state.json`, nằm trong chính commit của run (không có commit báo cáo riêng) |
| **Kế tiếp** | Dừng hẳn (Chốt Chặn 2) |

- Chạy lại CI toàn bộ; số liệu lấy từ output thật.
- Chọn pha kết thúc: `DONE` (không còn Ready, không có WAITING), `WAITING_ALL` (chỉ còn item chờ người dùng), `BUDGET_EXHAUSTED` (chạm giới hạn khi còn việc).
- Trước khi ghi `REPORT.md`, chạy cùng bước kiểm chỉ-đọc như STORY_DONE. HEAD không phải commit của run → vẫn viết `REPORT.md` nhưng không commit, pha kết thúc `WAITING_ALL`.
- Sau khi ghi `REPORT.md`, `progress.md` và pha kết thúc: đưa chúng vào commit của run theo mục "Commit của run" (`git commit --amend`; run chưa có commit nào thì đây là lần tạo commit). Không tạo commit riêng cho báo cáo.
- Story chưa Done: file plan của nó vào commit, mã/test ở lại working tree (mục "Commit của run").
- Tự kiểm trước khi dừng: `git rev-list --count <nhánh tích hợp>..HEAD` phải in `1`, và `git -C <đường dẫn tuyệt đối của worktree> status --porcelain -- docs/autopilot/<run-id>` không in ra gì. Không đạt (kể cả lệnh lỗi) → không tự gộp, không `reset`/`rebase`; ghi kết quả thật vào `progress.md` và `state.json.waiting` (để lại trong working tree), nêu trong tin nhắn cuối để người dùng quyết định.
- Tin nhắn cuối cho người dùng: tóm tắt ngắn, đường dẫn `REPORT.md`, câu hỏi WAITING, lệnh phát hành để người dùng tự chạy. Sau đó không gọi thêm tool nào.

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
- Các lệnh git của bước kiểm và bước tự kiểm (ví dụ `git status --porcelain -- docs/autopilot/<run-id>`) viết với `git -C <đường dẫn tuyệt đối của worktree>` ở đầu, đồng bộ với lệnh commit.

**Khi HEAD không phải commit của run** (người dùng đã commit thêm lên nhánh, commit của run đã được push, run được tạo bằng bản playbook cũ, hoặc lệnh kiểm lỗi):
1. Giữ nguyên mọi thay đổi trong working tree, không stage.
2. Ghi một mục loại **"chưa commit được"** vào `state.json.waiting` và `backlog.md`: hiện trạng (`git log --oneline <nhánh tích hợp>..HEAD`, hoặc thông báo lỗi của lệnh kiểm) và yêu cầu duy nhất cho người dùng — tự đưa nhánh, ngoài autopilot, về trạng thái qua được bước kiểm (đúng 1 commit có dòng `Autosquad-Run: <run-id>` và chưa có trên nhánh remote; hoặc 0 commit so với nhánh tích hợp) rồi gõ `/autosquad:resume <run-id>`.
3. Ở STORY_DONE: story vừa xong ghi `WAITING` trong `backlog.md`, dòng plan trong `docs/plans/README.md` → `⏸ Waiting (chưa commit được)`; các tiêu chí trong `features.json` **giữ `passing`**, kết quả `APPROVED` của Reviewer giữ nguyên (story đã qua TEST và REVIEW, chỉ thiếu commit). Không bắt đầu story mới; sang FINAL_REPORT với `WAITING_ALL`.
4. Ở FINAL_REPORT: vẫn viết `REPORT.md` và đặt pha kết thúc, để trong working tree, không commit; nêu rõ trong `REPORT.md` và tin nhắn cuối.
5. Khi `resume` và mục này đã được người dùng trả lời: story **không** về `Ready`, không lập plan lại, không TEST/REVIEW lại; vào thẳng STORY_DONE, chạy lại bước kiểm, đạt thì tạo/cập nhật commit của run, chưa đạt thì giữ `WAITING` và trình lại hiện trạng. Mục WAITING loại này phát sinh ở FINAL_REPORT thì không gắn story nào: `resume` đặt `phase: "FINAL_REPORT"` và chạy lại bước kiểm (xem `skills/resume/SKILL.md` Mục 3).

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

---

## Bảng chuyển pha rút gọn

| Từ | Sự kiện | Tới |
| :--- | :--- | :--- |
| INTAKE | Tạo xong state + baseline | DISCOVERY |
| DISCOVERY | Có vision, backlog, features | SPRINT_PLANNING |
| SPRINT_PLANNING | Chọn được story | PLAN |
| SPRINT_PLANNING | Không còn Ready | FINAL_REPORT |
| PLAN | Có plan trong `docs/plans/` + `plan_path` | INTERNAL_APPROVAL |
| INTERNAL_APPROVAL | PO + Reviewer đạt | BUILD |
| INTERNAL_APPROVAL | Không đạt sau 2 vòng | WAITING → story kế / RETRO |
| BUILD | DEV xong | TEST |
| TEST | Tất cả PASS | REVIEW |
| TEST | Có lỗi, còn vòng | FIX |
| FIX | DEV sửa xong | TEST |
| TEST/FIX | Hết vòng sau leo thang, cùng lỗi 3 lần, dao động | WAITING → story kế / RETRO |
| REVIEW | APPROVED | STORY_DONE |
| REVIEW | REJECTED | FIX |
| STORY_DONE | Còn story trong sprint | PLAN |
| STORY_DONE | Hết story trong sprint | RETRO |
| STORY_DONE | HEAD không phải commit của run | WAITING → FINAL_REPORT (`WAITING_ALL`) |
| RETRO | Còn Ready + còn ngân sách | SPRINT_PLANNING |
| RETRO | Ngược lại | FINAL_REPORT |
| Bất kỳ | Chạm ngân sách | FINAL_REPORT (`BUDGET_EXHAUSTED`) |
| FINAL_REPORT | Báo cáo xong | DONE / WAITING_ALL / BUDGET_EXHAUSTED |
