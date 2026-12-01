# Sprint 1 — Run `r20261202-1`

- **Bắt đầu**: 2026-12-02T01:45+07:00   **Kết thúc**: đang chạy
- **Mục tiêu sprint**: 13/13 tiêu chí của S1 + S2 `passing`, CI 51/51 PASS, không đổi file hook nào (không phải test).

## 1. Story đã chọn (tối đa 3)

| Thứ tự | Story | Lý do chọn | Phụ thuộc | Plan | Kết quả |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | S1 — Quy tắc "một commit duy nhất của run" trong playbook | giá trị 5 / rủi ro 3 / công sức 3; gỡ phụ thuộc cho S2 | — | `docs/plans/20261202_single_commit_per_run.md` | Done |
| 2 | S2 — Template, lệnh status và README khớp mô hình một commit | giá trị 3 / rủi ro 1 / công sức 2 | S1 (tuần tự; cùng chạm `skills/run/SKILL.md` nên không làm song song) | `docs/plans/20261202_single_commit_templates_readme.md` | Done |
| 3 | S3 — Làm rõ hai câu trong skill `resume` (thêm giữa sprint từ phát hiện nhẹ khi review S1) | giá trị 2 / rủi ro 1 / công sức 1 | S1 | `docs/plans/20261202_resume_wording_fix.md` | Done |

## 2. Ngân sách khi bắt đầu sprint

| Giới hạn | Đã dùng | Tối đa |
| :--- | :--- | :--- |
| Sprint | 1 | 3 |
| Story | 0 | 6 |
| Giờ | ~0,1 | 4 |

## 3. Nhật ký story

### S1 — Quy tắc "một commit duy nhất của run" trong playbook
| Pha | Kết quả | Ghi chú |
| :--- | :--- | :--- |
| PLAN | BA (fable) viết plan 6 file | dấu nhận diện `Autosquad-Run: <run-id>` |
| INTERNAL_APPROVAL | PO: ĐẠT ×2 / Reviewer: REJECTED → APPROVED | 1 vòng sửa plan (3 điểm chặn: luồng WAITING khi resume, bước 0 trước khi ghi backlog, bỏ phương án xếp thêm commit) |
| BUILD | DEV (sonnet) sửa 6 file | tự kiểm 8/8 |
| TEST ⇄ FIX | QA (haiku): CI 51/51, S1-AC1..AC8 exit 0, T9–T14 exit 0 | 0 vòng FIX |
| REVIEW | APPROVED | 2 phát hiện nhẹ → S3 |
| STORY_DONE | tạo commit của run (lần đầu, `rev-list --count` = 0) | không ghi hash (amend đổi hash); xem `git log --oneline develop..feat/auto-single-commit-per-run` |

### S2 — Template, lệnh status và README khớp mô hình một commit
| Pha | Kết quả | Ghi chú |
| :--- | :--- | :--- |
| PLAN | BA (fable), 6 file | soạn song song plan S3 (khác file) |
| INTERNAL_APPROVAL | PO: ĐẠT / Reviewer (sonnet): APPROVED | 0 vòng sửa; duyệt chung một lượt với S3 |
| BUILD | DEV (sonnet) | tự kiểm 5/5 + hồi quy S1 8/8 |
| TEST ⇄ FIX | QA (haiku): CI 51/51, S2-AC1..AC5 exit 0 | 0 vòng FIX |
| REVIEW | APPROVED | 1 câu vướng ngữ pháp README → "Sau run này" |
| STORY_DONE | commit của run: đã cập nhật (`git commit --amend`, cùng mốc với S3) | không ghi hash |

### S3 — Làm rõ hai câu trong skill `resume`
| Pha | Kết quả | Ghi chú |
| :--- | :--- | :--- |
| PLAN | BA (fable), 1 file | item `fix` thêm giữa sprint từ review S1 |
| INTERNAL_APPROVAL | PO: ĐẠT / Reviewer (sonnet): APPROVED | 0 vòng sửa |
| BUILD | DEV (haiku, việc cơ học) | numstat 2 2 |
| TEST ⇄ FIX | QA (haiku): S3-AC1..AC2 exit 0, T3–T6 exit 0 | 0 vòng FIX |
| REVIEW | APPROVED | |
| STORY_DONE | commit của run: đã cập nhật (`git commit --amend`, cùng mốc với S2) | không ghi hash |

## 4. Sprint Review
- **Mục tiêu sprint**: đạt — 15/15 tiêu chí `passing` (S1 8, S2 5, S3 2), CI 51/51, không file hook nào đổi; nhánh có đúng 1 commit
- **Done**: S1, S2, S3 (S3 là item `fix` thêm giữa sprint từ review S1)
- **WAITING**: không có
- **Chuyển sprint sau**: không có (các việc còn lại nằm ở "Sau run này" của backlog, đa số cần sửa hook → người dùng quyết định)
- **Tiêu chí**: 15/15

## 5. Retro
- **Tốt**: 0 vòng FIX cho cả 3 story; Reviewer opus bắt được 3 lỗi thiết kế thật ở plan S1 trước khi code; lập plan song song S2/S3 rút ngắn thời gian; run tự giao đúng 1 commit (dogfood).
- **Chưa tốt**: nhiều lệnh git gộp bị môi trường cô lập worktree từ chối, agent phải chạy lại; vế khẳng định của `S3-AC2` khớp sẵn trước khi sửa; mốc giờ trong log là ước lượng.
- **Định tuyến model**: fable ×8 (PO/BA), opus ×3 (Reviewer S1), sonnet ×4 (DEV S1/S2, Reviewer S2+S3), haiku ×3 (QA ×2, DEV S3). Không lần nào phải leo thang.
- **Đề xuất** (đã ghi vào `harness-proposals.md`): H1–H7.
- **Item mới phát sinh** (đã thêm vào backlog, "Sau run này"): mẫu quyền cho `git -C … commit`, trường nhánh tích hợp trong `state.json`, siết `S3-AC2`, câu mơ hồ ở `state-machine.md` bước 5, câu vướng ngữ pháp README ~dòng 149.
