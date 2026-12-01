# Báo Cáo Nghiệm Thu — Run `r20261202-1`

> **Chốt Chặn 2**: run đã dừng ở đây. Đội **không** push, **không** gộp vào nhánh tích hợp, **không** phát hành. Mọi thay đổi nằm trên nhánh `feat/auto-single-commit-per-run` trong một commit duy nhất của run (cục bộ, chưa push), chờ bạn quyết định.

- **Ý tưởng gốc**: > tôi muốn khi giao ý tưởng thì chỉ nhận lại 1 commit duy nhất khi hoàn thành, hiện tại khi sử dụng `autosquad` trả về rất nhiều commit làm cho branch của anh rất rối
- **Kết thúc với pha**: `DONE` — 3/3 story Done, không còn story Ready, không có mục WAITING.
- **Worktree**: `/Users/tonyngo/antigravity/autosquad-plugins-auto-single-commit-per-run`   **Nhánh**: `feat/auto-single-commit-per-run`
- **Thời gian**: 2026-12-02T01:37+07:00 → 2026-12-02T02:40+07:00 (~1,05 giờ)

## 1. Tóm tắt
Playbook của plugin giờ quy định **một commit duy nhất cho mỗi run**: mốc commit đầu tiên tạo commit, mọi mốc sau (STORY_DONE kế, FINAL_REPORT, kể cả khi `resume` sau Chốt Chặn 2) cập nhật chính commit đó bằng `git commit --amend`. Trước mỗi mốc, SM kiểm chỉ-đọc: `git rev-list --count <nhánh tích hợp>..HEAD`, dòng `Autosquad-Run: <run-id>` trong message, và commit chưa có trên remote. Không đạt (người dùng đã commit thêm, đã push, hoặc lệnh kiểm lỗi) thì không amend, không viết lại lịch sử, đưa vào WAITING. FINAL_REPORT không còn commit báo cáo riêng và có bước tự kiểm count = 1. Template, `status`, README đã khớp mô hình mới. Không sửa hook nào; chính run này cũng giao lại đúng 1 commit.

## 2. Kết quả theo story

| Story | Trạng thái | Tiêu chí passing | Vòng FIX | Plan (`docs/plans/…`) |
| :--- | :--- | :--- | :--- | :--- |
| S1 — Quy tắc "một commit duy nhất của run" trong playbook (feat) | Done | 8/8 | 0 | `docs/plans/20261202_single_commit_per_run.md` |
| S2 — Template, lệnh status và README khớp mô hình một commit (docs) | Done | 5/5 | 0 | `docs/plans/20261202_single_commit_templates_readme.md` |
| S3 — Làm rõ hai câu trong skill `resume` (fix, phát sinh từ review S1) | Done | 2/2 | 0 | `docs/plans/20261202_resume_wording_fix.md` |

## 3. Cần bạn quyết định (WAITING)

Không có mục WAITING. Các việc **cần sửa mã hook** (không tự làm trong autopilot) nằm ở mục "Sau run này" của [backlog.md](backlog.md) và [harness-proposals.md](harness-proposals.md):
- H1: cưỡng chế tất định "tối đa 1 commit" trong `guard.mjs` (hiện quy tắc chỉ nằm ở tài liệu playbook).
- H2: đổi chuỗi gợi ý STORY_DONE ở `hooks/stop-continue.mjs:53` cho nhắc `--amend`.

## 4. Kiểm thử

| Bước | Lệnh | Kết quả | Số liệu từ output |
| :--- | :--- | :--- | :--- |
| Baseline (trước run) | `node --test plugins/autosquad/hooks/*.test.mjs && bash -n plugins/autosquad/bin/autosquad-run` | PASS | 51 pass, 0 fail (11 suite) |
| CI cuối run | như trên | PASS | 51 pass, 0 fail, 0 skipped; `bash -n` exit 0 |
| `verify_cmd` mọi tiêu chí | `features.json` (15 mục) | PASS | 15/15 exit 0, chạy lại ở FINAL_REPORT |
| Kiểm tra phạm vi | `git diff --stat develop -- plugins` | PASS | 11 file tài liệu/template, +120/−33; 0 file trong `hooks/` |
| Kiểm thử thủ công | — | **CHƯA THỰC HIỆN — cần kiểm tra thủ công** | checklist bên dưới |

**Checklist cần bạn kiểm tra tay** (tiêu chí bằng grep chỉ chứng minh chữ có mặt; Reviewer đã đọc diff theo ngữ nghĩa):
- [ ] Cài bản plugin mới rồi chạy một run thử có ≥ 2 story: cuối run `git rev-list --count <nhánh tích hợp>..HEAD` phải in `1`.
- [ ] Thử `resume` sau Chốt Chặn 2: vẫn 1 commit (amend), không sinh commit mới.
- [ ] Thử ca an toàn: tự commit thêm lên nhánh run rồi `resume` → đội phải vào WAITING, không amend.
- [ ] Chạy headless (`bin/autosquad-run`) với quyền `Bash(git commit:*)`: lệnh `git -C <worktree> commit --amend -F -` có bị từ chối không (H4).

**Lỗi có sẵn từ baseline**: không có.

## 5. Ngân sách đã dùng

| Giới hạn | Đã dùng | Tối đa |
| :--- | :--- | :--- |
| Sprint | 1 | 3 |
| Story | 3 | 6 |
| Giờ | ~1,05 | 4 |
| Số lần nối tiếp (Stop hook) | 2 | 60 |

## 6. Model & chi phí (ước tính)

| Model | Số lần gọi | Token ước tính | Việc chính |
| :--- | :--- | :--- | :--- |
| fable | 8 | ~505k | PO (tầm nhìn, backlog, 3 lần duyệt plan), BA (4 plan/sửa plan) |
| opus | 3 | ~396k | Reviewer: thẩm định plan S1 (2 lần), diff S1 |
| sonnet | 4 | ~259k | DEV S1, DEV S2; Reviewer plan + diff S2/S3 |
| haiku | 3 | ~96k | QA ×2, DEV S3 (việc cơ học) |
| **Tổng** | **18** | **~1,26M** | |

Chi phí là **ước tính** từ số token subagent trả về (ghi trong [model-log.md](model-log.md)), không phải hóa đơn; chưa gồm token của phiên chính (SM). Mốc giờ trong `model-log.md` là SM ước lượng khi ghi, lệch so với giờ thật; thời lượng ở đầu báo cáo lấy từ `date`.

## 7. Thay đổi trong Git

- Cả run nằm trong một commit duy nhất trên `feat/auto-single-commit-per-run` so với `develop`, message có dòng `Autosquad-Run: r20261202-1`. Xem bằng lệnh:
  ```
  git -C /Users/tonyngo/antigravity/autosquad-plugins-auto-single-commit-per-run log --oneline develop..feat/auto-single-commit-per-run
  ```
  File này nằm trong chính commit đó và commit được cập nhật bằng `git commit --amend` (hash đổi mỗi lần), nên không ghi hash ở đây.
- Kết quả bước kiểm trước mốc commit: cập nhật commit của run (count = 1, có dấu run-id, chưa có trên remote). Lịch sử mốc: STORY_DONE S1 tạo commit; STORY_DONE S2+S3 amend; FINAL_REPORT amend.
- Thay đổi chưa commit còn trong working tree: không có.
- Đã xác nhận: không có push; nhánh tích hợp `develop` không đổi.

## 8. Điểm lệch & rủi ro còn lại
- **Bản plugin đang cài chưa có luật mới**: run này chạy bằng bản cài `0.1.0` (playbook cũ). SM vẫn giao 1 commit bằng cách áp dụng luật mới ngay trong run (quyết định ghi ở `progress.md`; được guard cho phép). Các run sau chỉ theo luật mới khi bạn cài lại plugin từ nhánh này; `plugin.json` vẫn là `0.1.0`, chưa tăng phiên bản (ngoài phạm vi).
- **Chỉ có lớp tài liệu, chưa có cưỡng chế tất định** (H1): SM vẫn có thể lỡ tạo commit thứ hai; bước tự kiểm ở FINAL_REPORT sẽ phát hiện và báo, nhưng không tự gộp.
- **Xung đột khả dĩ khi gộp**: hai nhánh run cũ `feat/auto-plan-folder-history`, `feat/auto-release-defer-to-project` cũng sửa `skills/run/SKILL.md`, `references/state-machine.md`, `README.md`, templates. Gộp các nhánh đó cùng nhánh này có thể cần giải xung đột tay.
- **Run cũ resume bằng plugin mới** (nhiều commit, không có dấu `Autosquad-Run:`) sẽ vào WAITING ở mốc commit — hành vi an toàn có chủ đích, đã ghi trong README.
- Phát hiện nhẹ chưa xử lý (đã ghi "Sau run này"): câu mơ hồ ở `state-machine.md` bước 5 ("Khi HEAD không phải commit của run"); câu vướng ngữ pháp README ~dòng 149; vế khẳng định của `S3-AC2` khớp sẵn (đã bù bằng kiểm T4 của plan S3).
- Plan S1 cần 1 vòng sửa ở duyệt nội bộ (Reviewer REJECTED 3 điểm chặn), sau đó APPROVED.

## 9. Đề xuất cải tiến
Xem [harness-proposals.md](harness-proposals.md) (H1–H7). Đội không tự áp dụng.

## 10. Bước tiếp theo (bạn tự chạy)

1. Xem diff: `git -C /Users/tonyngo/antigravity/autosquad-plugins-auto-single-commit-per-run diff develop...HEAD`
2. Chấp nhận → push nhánh và mở PR theo quy trình của bạn (repo không có lệnh phát hành riêng), sau đó cài lại plugin để các run sau dùng luật mới.
3. Chưa chấp nhận → góp ý rồi `/autosquad:resume r20261202-1 <ý tưởng nguyên văn>`, hoặc bỏ nhánh.
