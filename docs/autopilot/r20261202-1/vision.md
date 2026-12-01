# Tầm Nhìn: Mỗi run autosquad chỉ để lại một commit duy nhất

- **Run**: `r20261202-1`   **Ngày**: 2026-12-02   **Người viết**: Product Owner (autosquad)
- **Ý tưởng gốc (nguyên văn người dùng)**:
  > tôi muốn khi giao ý tưởng thì chỉ nhận lại 1 commit duy nhất khi hoàn thành, hiện tại khi sử dụng `autosquad` trả về rất nhiều commit làm cho branch của anh rất rối

## 1. Vấn đề
Người dùng giao một ý tưởng cho `autosquad` và nhận lại nhánh `feat/auto-*` chứa rất nhiều commit: playbook hiện bắt Scrum Master commit ở **mỗi** STORY_DONE, thêm một commit báo cáo ở FINAL_REPORT, và mỗi lần resume sau khi trả lời WAITING lại sinh thêm commit. Run `r20261201-1` để lại 11 commit trên `feat/auto-plan-folder-history` (4 commit tính năng, 1 fix, 6 commit `docs(autopilot)` chỉ ghi sổ sách). Nhánh rối, khó review và khó phát hành; người dùng phải tự squash.

## 2. Người dùng mục tiêu
| Nhóm | Nhu cầu chính | Hiện đang xoay xở thế nào |
| :--- | :--- | :--- |
| Người giao ý tưởng cho `autosquad` (chủ repo dùng plugin) | Nhận lại đúng 1 commit cho cả run để review và phát hành | Tự squash thủ công, hoặc chịu nhánh nhiều commit |
| Scrum Master (agent chính chạy skill `run` / `resume`) | Quy tắc commit rõ ràng, không mâu thuẫn giữa các tài liệu | Làm theo playbook hiện tại: commit từng story + commit báo cáo |

## 3. Mục tiêu đo được
| # | Mục tiêu | Cách đo (lệnh, số liệu, quan sát) |
| :--- | :--- | :--- |
| G1 | Playbook quy định: tại Chốt Chặn 2 (kể cả sau mỗi lần resume), nhánh của run có **đúng 1 commit** so với nhánh tích hợp, chứa toàn bộ mã + plan + thư mục run + `REPORT.md` | Các tiêu chí `S1-AC*` (grep trên `skills/run`, `skills/resume`, `references/`) exit 0 |
| G2 | Không còn tài liệu nào của plugin mô tả mô hình "mỗi story một commit" hay "commit báo cáo riêng" | Các tiêu chí `S1-AC6`, `S2-AC*` (grep phủ định) exit 0 |
| G3 | Đạt được mà **không sửa mã hook** và không làm hỏng CI | `git diff --quiet develop -- <các file hook không phải test>` exit 0; `node --test plugins/autosquad/hooks/*.test.mjs && bash -n plugins/autosquad/bin/autosquad-run` PASS (baseline 51/51) |
| G4 | (Vận hành, không phải tiêu chí story) Chính run này cũng giao lại 1 commit | Tại Chốt Chặn 2: `test "$(git rev-list --count develop..HEAD)" -eq 1` — xem giả định A4 |

## 4. Ngoài phạm vi
- **Sửa mã hook** (`plugins/autosquad/hooks/*.mjs` không phải test): `guard.mjs` đã cho phép `git commit` (kể cả `--amend`) trên `feat/auto-*`; chuỗi gợi ý STORY_DONE ở `stop-continue.mjs:53` vẫn đúng. Sửa hạ tầng agent thuộc Stop-on-Confirm.
- **Hook cưỡng chế "tối đa 1 commit"** (chặn tất định commit thứ hai): cần sửa `guard.mjs` → ghi ở "Sau run này".
- **Squash lại các nhánh của run cũ** (ví dụ `feat/auto-plan-folder-history`): viết lại lịch sử nhánh người dùng đang giữ, không thuộc ý tưởng.
- **Tùy chọn cấu hình** để chọn giữa "1 commit" và "commit theo story": người dùng không yêu cầu; hành vi mới là mặc định duy nhất.
- Push, gộp, phát hành: vẫn là việc của người dùng sau Chốt Chặn 2.

## 5. Ràng buộc từ dự án
- Repo không có `CLAUDE.md` / `AGENTS.md` / `.claude/rules`; luật lấy từ chính playbook của plugin (`plugins/autosquad/skills/run/SKILL.md`, `references/`).
- CI: `node --test plugins/autosquad/hooks/*.test.mjs && bash -n plugins/autosquad/bin/autosquad-run` (nguồn: khảo sát của SM, baseline 51/51).
- Quy ước commit: Conventional Commits (nguồn: `git log`).
- Mọi story (kể cả chỉ ra tài liệu) có một file plan trong `docs/plans/` + một dòng trong `docs/plans/README.md` (nguồn: `skills/run/SKILL.md`, quy tắc R8).
- Chỉ SM commit, chỉ trên `feat/auto-*`, stage đích danh từng file, không push (nguồn: `skills/run/SKILL.md`, `references/state-machine.md`, `hooks/guard.mjs`).
- Sửa hook/rules/settings của plugin là việc không bao giờ tự làm trong run (nguồn: `skills/resume/SKILL.md` mục 3, `references/stop-on-confirm.md`).

## 6. Giả định
| # | Giả định | Nếu sai thì ảnh hưởng gì |
| :--- | :--- | :--- |
| A1 | "1 commit duy nhất khi hoàn thành" = tại mỗi lần run dừng ở Chốt Chặn 2, `git rev-list --count <nhánh tích hợp>..<nhánh run>` bằng 1; người dùng không cần lịch sử theo từng story trong Git (chi tiết từng story đã có trong plan, `sprint_<n>.md`, `REPORT.md`) | Nếu người dùng muốn giữ lịch sử story ở đâu đó (tag, nhánh phụ) thì cần thêm story |
| A2 | Hướng sản phẩm: **commit cuốn chiếu** — tạo commit ở STORY_DONE đầu tiên, các mốc sau (STORY_DONE kế, FINAL_REPORT, resume sau WAITING) cập nhật chính commit đó bằng `git commit --amend`, nên mọi lúc nhánh có tối đa 1 commit và vẫn giữ lưới an toàn khi session chết. BA được chi tiết hóa cơ chế, miễn giữ bất biến "tối đa 1 commit mọi lúc, đúng 1 tại Chốt Chặn 2" và không cần sửa hook | Nếu chọn phương án khác (gộp bằng `reset --soft` ở cuối, hoặc không commit tới cuối) thì các chuỗi mốc trong tiêu chí S1 phải đổi theo |
| A3 | Commit duy nhất mang message Conventional Commits tóm tắt cả run kèm danh sách story; hash của nó **không** ghi vào file nằm trong chính commit đó (không thể tự tham chiếu) — báo cáo dùng lệnh `git log` thay cho hash | Nếu người dùng cần hash trong `REPORT.md` thì phải để file đó ngoài commit, trái mục tiêu "1 commit chứa tất cả" |
| A4 | Run này (dogfood) cũng nên kết thúc với 1 commit: `git commit --amend` trên `feat/auto-*` đã được guard cho phép và vẫn là "commit cục bộ ở STORY_DONE" theo playbook đang cài | Nếu SM phải theo đúng chữ playbook cũ thì run này vẫn ra nhiều commit; người dùng tự squash lần cuối |
| A5 | Quyền `Bash(git commit:*)` đã bao phủ `git commit --amend`; không cần quyền mới | Nếu cần quyền mới thì thuộc Stop-on-Confirm → WAITING |

> Giả định chạm danh mục Stop-on-Confirm không được ghi ở đây: story liên quan phải vào WAITING.

## 7. Rủi ro
| Rủi ro | Mức | Giảm thiểu |
| :--- | :--- | :--- |
| Amend nhầm commit không phải của run (người dùng tự commit thêm lên nhánh sau Chốt Chặn 2, hoặc đã push commit của run rồi mới resume) → viết lại lịch sử của người dùng | Cao | `S1-AC5`: playbook phải nêu rõ điều kiện trước khi amend và hướng xử lý khi HEAD không phải commit của run (không amend, ghi WAITING) |
| Chỉ đổi tài liệu, không có cưỡng chế tất định: SM vẫn có thể lỡ tạo commit thứ hai | Trung bình | `S1-AC3`: FINAL_REPORT có bước tự kiểm bằng `git rev-list --count`; hook cưỡng chế ghi ở "Sau run này" |
| Tài liệu mâu thuẫn nhau (chỗ nói 1 commit, chỗ nói commit theo story) | Trung bình | Grep phủ định trên toàn `plugins/autosquad` (`S1-AC6`, `S2-AC1`) |
| Tiêu chí bằng grep chỉ chứng minh chữ có mặt, không chứng minh hành vi | Trung bình | Reviewer đọc diff theo ngữ nghĩa; G4 kiểm hành vi thật ngay trong run này |
| Mất lưới an toàn khi session chết giữa chừng | Thấp | Phương án cuốn chiếu vẫn commit ở mỗi STORY_DONE; `state.json` trên đĩa trong worktree vẫn đủ để resume |
