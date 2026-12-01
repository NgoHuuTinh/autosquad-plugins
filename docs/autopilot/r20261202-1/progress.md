# Sổ Bàn Giao — Run `r20261202-1`

> Đọc file này **đầu mỗi lần nối tiếp**; cập nhật **cuối mỗi pha**. Giữ ngắn: chi tiết nằm trong plan, sprint, commit.

## Hiện trạng
- **Pha**: DONE   **Sprint**: 1   **Story**: —
- **Cập nhật**: 2026-12-02T02:40+07:00 (giờ thật theo `date`; các mốc giờ cũ hơn bên dưới là ước lượng)
- **Việc kế tiếp (cụ thể)**: không có — chờ người dùng ở Chốt Chặn 2 (REPORT.md)
- **Đang dở trong working tree**: không có

## Bối cảnh cố định (ghi ở INTAKE)
- **Ý tưởng**: chỉ nhận lại 1 commit duy nhất cho mỗi lần giao ý tưởng (run), thay vì nhiều commit làm rối nhánh; nguyên văn trong state.json
- **Worktree / nhánh**: `/Users/tonyngo/antigravity/autosquad-plugins-auto-single-commit-per-run` / `feat/auto-single-commit-per-run`   **Nhánh tích hợp**: `develop`
- **Ghi chú công cụ**: session bị cô lập trong worktree — lệnh git phải tách đơn giản, dùng `git -C <worktree tuyệt đối>`; không ghi file chứa dòng duyệt qua Bash (guard GD-08) → dùng Edit
- **Lệnh CI của dự án**: `node --test plugins/autosquad/hooks/*.test.mjs && bash -n plugins/autosquad/bin/autosquad-run` (dự án không ghi CI; suy ra từ test có sẵn. Lưu ý: `node --test plugins/autosquad/hooks/` dạng thư mục không chạy được trên Node 22)   **Kiểm tra phạm vi**: không có
- **Quy ước commit**: Conventional Commits `type(scope): mô tả` (suy ra từ `git log`; repo không có CLAUDE.md/AGENTS.md/.claude/rules)
- **Baseline CI**: PASS — 51/51 test hook (11 suite)

## Bảng ghép vai
| Vai | Agent dùng | Nguồn |
| :--- | :--- | :--- |
| PO | autosquad:product-owner | plugin |
| BA | autosquad:ba | plugin (dự án không có .claude/agents) |
| Architect | autosquad:architect | plugin |
| Developer | autosquad:developer | plugin |
| QA | autosquad:qa | plugin |
| Reviewer | autosquad:reviewer | plugin |

## Stop-on-Confirm của dự án (bổ sung danh mục chung)
- Dự án không liệt kê riêng. Theo tiền lệ run r20261201-1 (W1): sửa mã hook của plugin (`plugins/autosquad/hooks/**`) → WAITING, chuẩn bị patch để người dùng tự áp dụng.

## Quyết định đã chốt
| Ngày | Quyết định | Vì sao |
| :--- | :--- | :--- |
| 2026-12-02 | Chính run này giữ **1 commit duy nhất** trên nhánh: commit đầu ở STORY_DONE đầu tiên, các mốc sau dùng `git commit --amend` (guard cho phép trên `feat/auto-*`) | Làm đúng ý người dùng ngay trong run, vẫn có commit ở mỗi STORY_DONE để resume |

## Tiến độ story
| Story | Trạng thái | Tiêu chí passing | Vòng FIX | Commit |
| :--- | :--- | :--- | :--- | :--- |
| S1 | Done | 8/8 | 0 | trong commit của run |
| S2 | Done | 5/5 | 0 | trong commit của run |
| S3 | Done | 2/2 | 0 | trong commit của run |

## WAITING
- (chưa có)

## Nhật ký pha (mới nhất ở trên, giữ ~10 dòng)
- 2026-12-02T02:40 — FINAL_REPORT — CI 51/51, 15/15 verify exit 0, REPORT.md; pha DONE; amend commit của run, tự kiểm count = 1
- 2026-12-02T02:37 — RETRO — sprint 1 đạt 15/15; harness-proposals H1–H7; không còn Ready
- 2026-12-02T02:56 — STORY_DONE S2+S3 — QA 15/15 + CI 51/51, Reviewer APPROVED ×2; amend commit của run (bước 0: count 1, có dấu, chưa trên remote)
- 2026-12-02T02:40 — PLAN/APPROVAL/BUILD S2+S3 — song song (khác file), duyệt 0 vòng sửa
- 2026-12-02T02:28 — STORY_DONE S1 — QA 8/8 + CI 51/51, Reviewer APPROVED; tạo commit của run (count 0→1); thêm S3 (fix) từ 2 phát hiện nhẹ
- 2026-12-02T02:10 — INTERNAL_APPROVAL — vòng 1: PO ĐẠT, Reviewer REJECTED (3 chặn); BA sửa; vòng 2: PO ĐẠT, Reviewer APPROVED → dòng duyệt ghi, README ⏳ In Progress
- 2026-12-02T01:50 — PLAN — BA viết plan S1 (6 file, dấu `Autosquad-Run:`)
- 2026-12-02T01:45 — SPRINT_PLANNING — sprint 1 = S1 → S2 (tuần tự)
- 2026-12-02T01:44 — DISCOVERY — vision + backlog (2 story, 13 tiêu chí, 0 WAITING), features.json 13 mục failing
- 2026-12-02T01:38 — INTAKE — tạo worktree từ develop@a6398ab, baseline CI 51/51 PASS, tạo docs/plans/README.md
