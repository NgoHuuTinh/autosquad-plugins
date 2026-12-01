# Backlog — Run `r20261202-1`

- **Tầm nhìn**: [vision.md](vision.md)
- **Cập nhật lần cuối**: 2026-12-02 (pha DISCOVERY)

Trạng thái: `Ready` · `In Progress` · `Done` · `WAITING` (chờ người dùng) · `Blocked` (chờ story khác) · `Cancelled`
Điểm: giá trị / rủi ro / công sức, thang 1–5.

## Tổng quan

| ID | Epic | Story | Loại | Giá trị | Rủi ro | Công sức | Phụ thuộc | Trạng thái | Sprint | Plan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| S1 | E1 | Quy tắc "một commit duy nhất của run" trong playbook (run, resume, references) | feat | 5 | 3 | 3 | — | Done | 1 | [plan](../../plans/20261202_single_commit_per_run.md) |
| S2 | E1 | Template, lệnh status và README khớp mô hình một commit | docs | 3 | 1 | 2 | S1 | Done | 1 | [plan](../../plans/20261202_single_commit_templates_readme.md) |
| S3 | E1 | Làm rõ hai câu trong skill `resume` (phát hiện nhẹ của Reviewer khi review S1) | fix | 2 | 1 | 1 | S1 | Done | 1 | [plan](../../plans/20261202_resume_wording_fix.md) |

Quy ước cho mọi `verify_cmd` bên dưới: chạy từ gốc worktree, shell `bash`/`zsh`, exit 0 khi đạt. Viết tắt `P=plugins/autosquad` chỉ để dễ đọc; khi đưa vào `features.json` hãy thay bằng đường dẫn đầy đủ.

Các **chuỗi mốc** mà tiêu chí grep (BA/DEV phải dùng đúng từng ký tự trong tài liệu): `một commit duy nhất`, `git commit --amend`, `git rev-list --count`, `không phải commit của run`, `tóm tắt cả run`.

## Epic E1: Mỗi run chỉ để lại một commit

### S1 — Quy tắc "một commit duy nhất của run" trong playbook
- **User story**: Là người giao ý tưởng cho `autosquad`, tôi muốn playbook buộc Scrum Master gom toàn bộ kết quả của run vào một commit duy nhất trên nhánh `feat/auto-*`, để nhánh của tôi gọn và review được trong một lần.
- **Loại**: feat
- **Hướng sản phẩm** (giả định A2 trong vision): commit cuốn chiếu — STORY_DONE đầu tiên tạo commit, mọi mốc sau (STORY_DONE kế, FINAL_REPORT, resume sau khi trả lời WAITING) cập nhật chính commit đó. Bất biến: tối đa 1 commit mọi lúc, đúng 1 tại Chốt Chặn 2.
- **Tiêu chí chấp nhận** (mỗi tiêu chí kiểm chứng được bằng lệnh; id khớp `features.json`):
  - `S1-AC1`: `skills/run/SKILL.md` và `references/state-machine.md` cùng nêu quy tắc một commit duy nhất của run và cách cập nhật commit đó ở các mốc sau.
    - verify_cmd: `grep -q "một commit duy nhất" plugins/autosquad/skills/run/SKILL.md && grep -qF "git commit --amend" plugins/autosquad/skills/run/SKILL.md && grep -q "một commit duy nhất" plugins/autosquad/references/state-machine.md && grep -qF "git commit --amend" plugins/autosquad/references/state-machine.md`
  - `S1-AC2`: FINAL_REPORT không còn tạo commit báo cáo riêng: `REPORT.md` và pha kết thúc nằm trong chính commit duy nhất.
    - verify_cmd: `! grep -rqE "Commit cục bộ báo cáo|commit cục bộ cuối" plugins/autosquad/skills plugins/autosquad/references`
  - `S1-AC3`: FINAL_REPORT có bước tự kiểm số commit của nhánh so với nhánh tích hợp trước khi dừng ở Chốt Chặn 2.
    - verify_cmd: `grep -qF "git rev-list --count" plugins/autosquad/skills/run/SKILL.md && grep -qF "git rev-list --count" plugins/autosquad/references/state-machine.md`
  - `S1-AC4`: `skills/resume/SKILL.md` nêu rõ resume (kể cả sau khi trả lời WAITING ở Chốt Chặn 2) không sinh commit mới mà cập nhật commit duy nhất của run.
    - verify_cmd: `grep -q "một commit duy nhất" plugins/autosquad/skills/resume/SKILL.md && grep -qF -- "--amend" plugins/autosquad/skills/resume/SKILL.md`
  - `S1-AC5`: Playbook nêu điều kiện an toàn trước khi amend: nếu HEAD không phải commit của run (người dùng đã commit thêm lên nhánh, hoặc commit của run đã được push) thì không amend, không viết lại lịch sử, đưa vào WAITING/báo cáo.
    - verify_cmd: `grep -q "không phải commit của run" plugins/autosquad/references/state-machine.md && grep -q "không phải commit của run" plugins/autosquad/skills/resume/SKILL.md`
  - `S1-AC6`: `references/harness.md` và `references/roles.md` không còn mô tả commit theo từng story.
    - verify_cmd: `! grep -rqE "commit Git theo story|được commit cùng story" plugins/autosquad/references && grep -q "một commit duy nhất" plugins/autosquad/references/harness.md && grep -q "một commit duy nhất" plugins/autosquad/references/roles.md`
  - `S1-AC7`: Message của commit duy nhất theo quy ước commit của dự án và tóm tắt cả run kèm danh sách story.
    - verify_cmd: `grep -q "tóm tắt cả run" plugins/autosquad/skills/run/SKILL.md`
  - `S1-AC8`: Không sửa mã hook; CI của dự án vẫn PASS.
    - verify_cmd: `git diff --quiet develop -- plugins/autosquad/hooks/guard.mjs plugins/autosquad/hooks/stop-continue.mjs plugins/autosquad/hooks/session-start.mjs plugins/autosquad/hooks/lib.mjs plugins/autosquad/hooks/hooks.json && node --test plugins/autosquad/hooks/*.test.mjs && bash -n plugins/autosquad/bin/autosquad-run`
- **Vùng mã dự kiến chạm**: `plugins/autosquad/skills/run/SKILL.md` (bảng 3.4 dòng STORY_DONE, đoạn "Commit ở STORY_DONE", mục 3.6), `plugins/autosquad/skills/resume/SKILL.md`, `plugins/autosquad/references/state-machine.md` (STORY_DONE, FINAL_REPORT), `references/harness.md` (dòng 10, 34), `references/roles.md` (dòng 7, 40), `references/loops.md` nếu cần cho nhất quán; plan trong `docs/plans/`.
- **Phụ thuộc**: —
- **Ghi chú Stop-on-Confirm**: không có, với điều kiện giữ nguyên mọi file `plugins/autosquad/hooks/*` không phải test (S1-AC8). Nếu trong PLAN/BUILD phát hiện bắt buộc sửa hook, đổi quyền, hoặc cần `git reset`/lệnh ngoài phạm vi guard cho phép → dừng, chuyển WAITING.
- **Ghi chú cho BA**: (1) cách nhận diện "commit của run" trước khi amend do BA đề xuất (ví dụ số commit so với nhánh tích hợp + dấu run-id trong message); (2) hash của commit không thể ghi vào file nằm trong chính commit đó — đừng yêu cầu SM ghi hash vào `state.json`/`REPORT.md`; (3) trường hợp `BUDGET_EXHAUSTED` giữa story: việc dở vẫn không được commit như thể Done (`loops.md:26`) — nêu rõ nó có vào commit duy nhất hay ở lại working tree.
- **Plan**: `docs/plans/20261202_single_commit_per_run.md`

### S2 — Template, lệnh status và README khớp mô hình một commit
- **User story**: Là người đọc báo cáo nghiệm thu và README của `autosquad`, tôi muốn template, lệnh status và README mô tả đúng mô hình một commit, để không bị dẫn sai rằng mỗi story có một commit riêng.
- **Loại**: docs
- **Tiêu chí chấp nhận**:
  - `S2-AC1`: `README.md` của plugin không còn mô tả "commit từng story"/"danh sách commit", và nêu run trả về một commit duy nhất.
    - verify_cmd: `! grep -qE "commit cục bộ từng story|Mỗi story Done là một commit|danh sách commit cục bộ" plugins/autosquad/README.md && grep -q "một commit duy nhất" plugins/autosquad/README.md`
  - `S2-AC2`: `templates/report.md` không còn cột `Commit` theo từng story; mục "Thay đổi trong Git" mô tả một commit duy nhất.
    - verify_cmd: `! grep -qE "\| Commit \|" plugins/autosquad/templates/report.md && grep -q "một commit duy nhất" plugins/autosquad/templates/report.md`
  - `S2-AC3`: `templates/sprint.md` và `templates/progress.md` không còn yêu cầu ghi hash commit theo story.
    - verify_cmd: `! grep -qF "hash ngắn" plugins/autosquad/templates/sprint.md && ! grep -qE "\| Commit \|" plugins/autosquad/templates/progress.md`
  - `S2-AC4`: `skills/run/SKILL.md` (mô tả nội dung `REPORT.md`) và `skills/status/SKILL.md` nói về commit duy nhất của run thay cho "danh sách commit".
    - verify_cmd: `! grep -rqF "danh sách commit cục bộ" plugins/autosquad && grep -q "commit duy nhất" plugins/autosquad/skills/status/SKILL.md`
  - `S2-AC5`: Không còn chỗ nào trong tài liệu plugin (ngoài thư mục `hooks/`) mâu thuẫn với các chuỗi cũ đã liệt kê; không sửa mã hook; CI vẫn PASS.
    - verify_cmd: `! grep -rqE "commit cục bộ từng story|Mỗi story Done là một commit|commit Git theo story|được commit cùng story|Commit cục bộ báo cáo|commit cục bộ cuối|danh sách commit cục bộ" plugins/autosquad/README.md plugins/autosquad/skills plugins/autosquad/references plugins/autosquad/templates plugins/autosquad/agents && git diff --quiet develop -- plugins/autosquad/hooks/guard.mjs plugins/autosquad/hooks/stop-continue.mjs plugins/autosquad/hooks/session-start.mjs plugins/autosquad/hooks/lib.mjs plugins/autosquad/hooks/hooks.json && node --test plugins/autosquad/hooks/*.test.mjs && bash -n plugins/autosquad/bin/autosquad-run`
- **Vùng mã dự kiến chạm**: `plugins/autosquad/README.md` (dòng 3, 60, 143, 173), `plugins/autosquad/templates/report.md` (bảng mục 2, mục 7), `templates/sprint.md` (dòng STORY_DONE), `templates/progress.md` (bảng tiến độ), `plugins/autosquad/skills/status/SKILL.md` (dòng 28), `plugins/autosquad/skills/run/SKILL.md` (mục 3.6 bước 2); plan trong `docs/plans/`.
- **Phụ thuộc**: S1 (dùng đúng thuật ngữ và cơ chế S1 đã chốt)
- **Ghi chú Stop-on-Confirm**: không có (chỉ tài liệu và template của plugin; không chạm hook, quyền, phụ thuộc).
- **Plan**: `docs/plans/20261202_single_commit_templates_readme.md`

### S3 — Làm rõ hai câu trong skill `resume`
- **Nguồn**: phát hiện không chặn của Reviewer khi REVIEW diff S1 (2026-12-02), SM ghi thành item `fix`.
- **User story**: Là Scrum Master chạy `resume`, tôi muốn skill `resume` nói đúng thứ tự khi xử lý mục WAITING "chưa commit được" và đúng phạm vi "sạch" tại Chốt Chặn 2, để không commit backlog/README ở trạng thái WAITING và không hiểu sai rằng mã dở cũng đã vào commit.
- **Loại**: fix
- **Tiêu chí chấp nhận**:
  - `S3-AC1`: Ngoại lệ "chưa commit được" ở `skills/resume/SKILL.md` Mục 3 nói STORY_DONE chạy lại từ bước 0 (kiểm → cập nhật backlog/README → commit), không lập plan/TEST/REVIEW lại; bỏ câu "STORY_DONE chỉ chạy lại bước kiểm rồi tạo/cập nhật commit".
    - verify_cmd: `grep -q "chạy lại từ bước 0" plugins/autosquad/skills/resume/SKILL.md && ! grep -qF "STORY_DONE chỉ chạy lại bước kiểm" plugins/autosquad/skills/resume/SKILL.md`
  - `S3-AC2`: Câu cuối Mục 6 của `skills/resume/SKILL.md` chỉ khẳng định thư mục `docs/autopilot/<run-id>/` sạch tại Chốt Chặn 2 (khi commit được), không khẳng định cả working tree sạch; không sửa mã hook; CI vẫn PASS.
    - verify_cmd: `! grep -qF "Tại Chốt Chặn 2 working tree sạch" plugins/autosquad/skills/resume/SKILL.md && grep -qF "docs/autopilot/<run-id>/" plugins/autosquad/skills/resume/SKILL.md && git diff --quiet develop -- plugins/autosquad/hooks/guard.mjs plugins/autosquad/hooks/stop-continue.mjs plugins/autosquad/hooks/session-start.mjs plugins/autosquad/hooks/lib.mjs plugins/autosquad/hooks/hooks.json && node --test plugins/autosquad/hooks/*.test.mjs && bash -n plugins/autosquad/bin/autosquad-run`
- **Vùng mã dự kiến chạm**: `plugins/autosquad/skills/resume/SKILL.md` (Mục 3 đoạn "Ngoại lệ", câu cuối Mục 6); plan trong `docs/plans/`.
- **Phụ thuộc**: S1
- **Ghi chú Stop-on-Confirm**: không có.
- **Plan**: `docs/plans/20261202_resume_wording_fix.md`

## WAITING — cần người dùng quyết định

Không có mục nào ở pha DISCOVERY: không story nào bắt buộc sửa mã hook.

## Sau run này
- **Cưỡng chế tất định bằng hook**: `guard.mjs` từ chối `git commit` không có `--amend` khi nhánh run đã có 1 commit so với nhánh tích hợp; hoặc Stop hook kiểm `git rev-list --count` ở FINAL_REPORT. Cần sửa mã hook → Stop-on-Confirm, người dùng quyết định/áp dụng.
- **Chỉnh chuỗi gợi ý pha STORY_DONE** ở `hooks/stop-continue.mjs:53` cho sát chữ "cập nhật commit duy nhất của run" (hiện vẫn đúng nghĩa, không bắt buộc). Cần sửa mã hook.
- **Tùy chọn cấu hình** chọn chế độ commit (một commit / theo story) nếu sau này có người dùng cần lịch sử theo story.
- **Mẫu quyền cho lệnh commit dạng `git -C <worktree> commit`** (BA S2 nêu, chưa kiểm chứng): README gợi ý `Bash(git commit:*)` cho headless, nhưng playbook mới dùng `git -C <worktree tuyệt đối> commit [--amend] -F -`; mẫu tiền tố có thể không khớp → commit bị từ chối khi chạy headless. Cần kiểm và cập nhật hướng dẫn quyền.
- **Thêm trường nhánh tích hợp vào `templates/state.json`** (Q1 plan S1): hiện ghi ở `progress.md`.
- **Siết vế khẳng định của `S3-AC2`** (BA S3 nêu): `grep -qF "docs/autopilot/<run-id>/"` đã khớp sẵn ở dòng khác; plan S3 bù bằng kịch bản T3/T4.
- **Cùng kiểu mơ hồ như S3 ở `references/state-machine.md`** (PO nêu khi duyệt plan S3): bước 5 của "Khi HEAD không phải commit của run" vẫn viết "chạy lại bước kiểm, đạt thì tạo/cập nhật commit" — nên đổi thành "chạy lại STORY_DONE từ bước 0".
- **Câu vướng ngữ pháp ở `plugins/autosquad/README.md` (~dòng 149)** (Reviewer nêu khi review S2): "Run chạy bằng bản plugin trước (...) nếu `resume` bằng plugin mới sẽ vào WAITING" → "…(...), nếu `resume` bằng plugin mới thì sẽ vào WAITING…".
- **Squash nhánh của các run cũ** (ví dụ `feat/auto-plan-folder-history`, 11 commit): người dùng tự làm khi phát hành.
- **Tăng phiên bản plugin / cập nhật bản cài** để các run sau dùng playbook mới: người dùng tự quyết khi phát hành.
