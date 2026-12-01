# Kế Hoạch: S3 — Làm rõ hai câu trong skill `resume`

> **Chốt Chặn 1**: ✅ ĐÃ DUYỆT (AUTOPILOT r20261202-1) — "chỉ nhận lại 1 commit duy nhất khi hoàn thành"

- **Run**: `r20261202-1`   **Story**: `S3` (loại `fix`, Epic E1)   **Ngày tạo**: 2026-12-02
- **Nhánh**: `feat/auto-single-commit-per-run`
- **Worktree**: `/Users/tonyngo/antigravity/autosquad-plugins-auto-single-commit-per-run`
- **Tầm nhìn**: [`docs/autopilot/r20261202-1/vision.md`](../autopilot/r20261202-1/vision.md)
- **Backlog**: [`docs/autopilot/r20261202-1/backlog.md`](../autopilot/r20261202-1/backlog.md) (mục S3)
- **Tiêu chí máy đọc**: `docs/autopilot/r20261202-1/features.json` (`S3-AC1`, `S3-AC2`)
- **Nguồn**: hai phát hiện không chặn của Reviewer khi REVIEW diff S1 (2026-12-02)
- **Định tuyến gợi ý**: loại việc **tài liệu** — `Code(haiku/sonnet: thay 2 dòng) -> Test(haiku: grep + node --test) -> Review(sonnet: đối chiếu với state-machine.md)`

---

## 1. Mục tiêu

Sửa đúng hai câu trong `plugins/autosquad/skills/resume/SKILL.md` để khớp nguồn chuẩn `plugins/autosquad/references/state-machine.md` (mục STORY_DONE bước 0–4 và mục "Commit của run"):

1. **Mục 3, đoạn "Ngoại lệ — mục WAITING loại "chưa commit được""**: câu hiện tại "STORY_DONE chỉ chạy lại bước kiểm rồi tạo/cập nhật commit của run (Mục 6)" có thể bị hiểu là bỏ qua bước 1 của STORY_DONE (cập nhật `backlog.md`, `sprint_<n>.md`, dòng plan trong `docs/plans/README.md`). Hậu quả nếu hiểu sai: commit của run chứa backlog còn `WAITING` và README còn `⏸ Waiting (chưa commit được)` dù story đã vào commit. Nguồn chuẩn (`state-machine.md` dòng cuối mục STORY_DONE) đã ghi "chạy từ bước 0"; câu trong `resume` phải nói đúng như vậy.
2. **Mục 6, câu cuối**: "Tại Chốt Chặn 2 working tree sạch" khẳng định quá rộng. Theo nguồn chuẩn: mã/test của story chưa Done ở lại working tree (FINAL_REPORT, gạch đầu dòng "Story chưa Done"); khi HEAD không phải commit của run thì `REPORT.md` và pha kết thúc cũng nằm ngoài commit ("Commit của run", bước 4). Bước tự kiểm của FINAL_REPORT chỉ đòi `status --porcelain -- docs/autopilot/<run-id>` không in ra gì. Câu trong `resume` chỉ được khẳng định đúng phạm vi đó.

Story chỉ sửa **chữ trong tài liệu**, không đổi cơ chế nào S1 đã chốt.

## 2. Tiêu chí chấp nhận

`verify_cmd` chép nguyên từ `features.json`, chạy từ gốc worktree, exit 0 khi đạt. Không được nới. Nguồn chuẩn là `features.json`.

| ID | Tiêu chí | `verify_cmd` |
| :--- | :--- | :--- |
| `S3-AC1` | Ngoại lệ "chưa commit được" ở `skills/resume/SKILL.md` Mục 3 nói STORY_DONE chạy lại từ bước 0 (kiểm → cập nhật backlog/README → commit), không lập plan/TEST/REVIEW lại; bỏ câu "STORY_DONE chỉ chạy lại bước kiểm rồi tạo/cập nhật commit" | `grep -q "chạy lại từ bước 0" plugins/autosquad/skills/resume/SKILL.md && ! grep -qF "STORY_DONE chỉ chạy lại bước kiểm" plugins/autosquad/skills/resume/SKILL.md` |
| `S3-AC2` | Câu cuối Mục 6 của `skills/resume/SKILL.md` chỉ khẳng định thư mục `docs/autopilot/<run-id>/` sạch tại Chốt Chặn 2 (khi commit được), không khẳng định cả working tree sạch; không sửa mã hook; CI vẫn PASS | `! grep -qF "Tại Chốt Chặn 2 working tree sạch" plugins/autosquad/skills/resume/SKILL.md && grep -qF "docs/autopilot/<run-id>/" plugins/autosquad/skills/resume/SKILL.md && git diff --quiet develop -- plugins/autosquad/hooks/guard.mjs plugins/autosquad/hooks/stop-continue.mjs plugins/autosquad/hooks/session-start.mjs plugins/autosquad/hooks/lib.mjs plugins/autosquad/hooks/hooks.json && node --test plugins/autosquad/hooks/*.test.mjs && bash -n plugins/autosquad/bin/autosquad-run` |

**Chuỗi mốc** (phải có mặt đúng từng ký tự, **trọn trên một dòng**, không chèn `**` hay xuống dòng vào giữa chuỗi): `chạy lại từ bước 0`, `docs/autopilot/<run-id>/`.

**Hiện trạng trước khi sửa** (đã chạy khi khảo sát): `chạy lại từ bước 0` có 0 dòng khớp; `STORY_DONE chỉ chạy lại bước kiểm` có 1 dòng (dòng 44); `Tại Chốt Chặn 2 working tree sạch` có 1 dòng (dòng 70). Cả hai tiêu chí đang `failing` đúng như `features.json`.

> **Lưu ý cho QA/Reviewer**: vế `grep -qF "docs/autopilot/<run-id>/"` của `S3-AC2` **đã khớp sẵn** trước khi sửa (dòng 17 có `docs/autopilot/<run-id>/state.json`), nên riêng vế này không chứng minh câu cuối Mục 6 đã đúng. Plan không đổi `verify_cmd` (không được nới, cũng không tự siết `features.json`); thay vào đó thêm kịch bản bổ sung `T3`, `T4` ở Mục 6 để kiểm đúng dòng cần sửa.

## 3. Ngoài phạm vi

- Mọi file khác ngoài `plugins/autosquad/skills/resume/SKILL.md`. Story S2 (chạy song song) lo `plugins/autosquad/README.md`, `templates/`, `skills/status/SKILL.md`, `skills/run/SKILL.md` — **S3 không chạm các file đó**.
- `plugins/autosquad/references/state-machine.md`: là nguồn chuẩn, đã đúng, không sửa.
- Mã hook (`plugins/autosquad/hooks/*`), quyền, cấu hình, `features.json`, `backlog.md`.
- Các câu khác trong `resume/SKILL.md` (kể cả dòng 68 Mục 6 "story về thẳng STORY_DONE … không lập plan, TEST hay REVIEW lại" — đã nhất quán với câu mới, giữ nguyên).

## 4. Danh sách file và thay đổi

Đúng **1 file**: `plugins/autosquad/skills/resume/SKILL.md` — thay 2 câu, mỗi câu nằm trọn trong một dòng hiện có (kết quả mong đợi: 2 dòng thêm, 2 dòng bớt).

### 4.1. Mục 3, đoạn "Ngoại lệ" (dòng 44)

Chỉ thay **một câu** trong đoạn; các câu trước và sau nó trong cùng dòng giữ nguyên từng ký tự.

Câu cũ (bỏ):

```
STORY_DONE chỉ chạy lại bước kiểm rồi tạo/cập nhật commit của run (Mục 6).
```

Câu mới (nguyên văn, một dòng):

```
STORY_DONE chạy lại từ bước 0 theo `../../references/state-machine.md` mục "STORY_DONE" (kiểm → cập nhật `backlog.md`, `sprint_<n>.md` và dòng plan trong `docs/plans/README.md` → tạo/cập nhật commit của run, Mục 6), không lập plan, TEST hay REVIEW lại.
```

Câu ngay sau ("Kiểm vẫn chưa đạt → ghi lại mục WAITING cùng loại kèm hiện trạng mới, không làm gì thêm với story.") giữ nguyên: nó khớp bước 0 của STORY_DONE (bước 0 không đạt thì không làm bước 1–4).

### 4.2. Mục 6, câu cuối (dòng 70)

Chỉ thay **câu đầu** của dòng 70; câu thứ hai ("Sau khi resume đưa pha về pha đang chạy, `hook-state.json` lại đổi ở mỗi lần dừng; nó được đưa vào commit ở mốc amend kế tiếp.") giữ nguyên.

Câu cũ (bỏ):

```
Tại Chốt Chặn 2 working tree sạch (Stop hook không ghi `hook-state.json` khi pha đã kết thúc).
```

Câu mới (nguyên văn, một dòng, đứng trước câu thứ hai trên cùng dòng 70):

```
Tại Chốt Chặn 2, khi commit được, thư mục `docs/autopilot/<run-id>/` sạch (Stop hook không ghi `hook-state.json` khi pha đã kết thúc); phần còn lại của working tree có thể chưa sạch: mã và test dở của story chưa Done ở lại working tree, và khi HEAD không phải commit của run thì `REPORT.md` cùng các file của mốc đó cũng chưa được commit.
```

Ghi chú soạn câu:
- Không được để lại cụm `Tại Chốt Chặn 2 working tree sạch` (vế phủ định của `S3-AC2`); câu mới có dấu phẩy ngay sau "Chốt Chặn 2" nên không khớp cụm đó.
- Cụm "không phải commit của run" trong câu mới là chuỗi mốc của `S1-AC5`; thêm một lần xuất hiện không ảnh hưởng tiêu chí đó.

## 5. Các bước triển khai

1. Mở `plugins/autosquad/skills/resume/SKILL.md`, xác nhận dòng 44 và dòng 70 còn đúng câu cũ ở Mục 4 (file có thể đã lệch số dòng; tìm theo nội dung câu, không theo số dòng).
2. Thay câu ở 4.1 bằng thao tác thay chuỗi chính xác (Edit), không viết lại cả đoạn.
3. Thay câu ở 4.2 bằng thao tác thay chuỗi chính xác (Edit).
4. Chạy `T1`–`T6` ở Mục 6. Không sửa file nào khác để làm kiểm thử đạt.

## 6. Kịch bản kiểm thử

Mọi lệnh chạy từ gốc worktree, exit 0 khi đạt.

| ID | Phủ | Kịch bản | Lệnh |
| :--- | :--- | :--- | :--- |
| `T1` | `S3-AC1` | Câu mới có mặt, câu cũ đã bỏ | `verify_cmd` của `S3-AC1` (chép từ `features.json`) |
| `T2` | `S3-AC2` | Không còn khẳng định cả working tree sạch; hook không đổi; CI PASS | `verify_cmd` của `S3-AC2` (chép từ `features.json`) |
| `T3` | `S3-AC1` (bổ sung) | Cụm mốc nằm cùng dòng với đoạn "Ngoại lệ" và cùng dòng nêu việc cập nhật backlog/README | `grep -F "chạy lại từ bước 0" plugins/autosquad/skills/resume/SKILL.md \| grep -F "Ngoại lệ" \| grep -F "backlog.md" \| grep -qF "docs/plans/README.md"` |
| `T4` | `S3-AC2` (bổ sung) | Chính dòng nói về Chốt Chặn 2 giới hạn ở thư mục run và có điều kiện "khi commit được" | `grep -F "Tại Chốt Chặn 2" plugins/autosquad/skills/resume/SKILL.md \| grep -F "khi commit được" \| grep -qF "docs/autopilot/<run-id>/"` |
| `T5` | Phạm vi | Diff của file đúng 2 dòng thêm, 2 dòng bớt so với commit của run | `test "$(git diff HEAD --numstat -- plugins/autosquad/skills/resume/SKILL.md \| cut -f1,2 \| tr '\t' ' ')" = "2 2"` |
| `T6` | Hồi quy S1 | Các tiêu chí S1 liên quan `resume/SKILL.md` vẫn đạt | `grep -q "một commit duy nhất" plugins/autosquad/skills/resume/SKILL.md && grep -qF -- "--amend" plugins/autosquad/skills/resume/SKILL.md && grep -q "không phải commit của run" plugins/autosquad/skills/resume/SKILL.md` |

> Trong ô bảng, dấu `|` của pipe được viết `\|` để không vỡ cột; khi chạy dùng `|` trần.

Kiểm phạm vi bằng mắt (Reviewer): `git status --short` chỉ được có, do story S3, file `plugins/autosquad/skills/resume/SKILL.md`, file plan này và `docs/plans/README.md` (cùng thư mục `docs/autopilot/r20261202-1/` do SM ghi). File của S2 xuất hiện trong `git status` là do S2 chạy song song, không tính cho S3 — vì vậy `T5` chỉ đo riêng file của S3 thay vì đếm toàn bộ working tree.

Reviewer đối chiếu ngữ nghĩa: câu 4.1 với `state-machine.md` mục STORY_DONE (bước 0–4 và dòng "Vào STORY_DONE từ `resume` …"); câu 4.2 với mục FINAL_REPORT (gạch đầu dòng "Story chưa Done", "Tự kiểm trước khi dừng") và mục "Commit của run" (bước 4 của "Khi HEAD không phải commit của run").

## 7. Trường hợp biên và rủi ro

| Rủi ro | Mức | Xử lý |
| :--- | :--- | :--- |
| Chuỗi mốc bị ngắt dòng hoặc bị chèn `**`/`` ` `` ở giữa → `grep` không khớp | Thấp | Chép nguyên văn câu ở Mục 4; `T1`, `T3`, `T4` bắt được |
| DEV viết lại cả đoạn thay vì thay một câu → lệch chữ đã được Reviewer duyệt ở S1 | Thấp | Bước 2–3 yêu cầu thay chuỗi chính xác; `T5` đòi đúng 2 dòng đổi; `T6` kiểm hồi quy S1 |
| Để sót cụm "Tại Chốt Chặn 2 working tree sạch" (ví dụ giữ câu cũ rồi thêm câu mới) | Thấp | Vế phủ định của `S3-AC2` bắt được |
| Vế khẳng định của `S3-AC2` đã khớp sẵn nên không phát hiện được câu mới thiếu đường dẫn thư mục run | Thấp | `T4` kiểm đúng dòng |
| S2 chạy song song sửa file khác trong cùng worktree → kiểm phạm vi toàn cục báo nhầm | Thấp | `T5` chỉ đo file của S3; hai story không có file chung trong `plugins/` |
| `T5` giả định commit của run (HEAD) chưa chứa thay đổi của S3 khi TEST chạy | Thấp | Đúng theo trình tự pha (commit chỉ ở STORY_DONE, sau TEST/REVIEW). Chạy lại `T5` sau STORY_DONE của S3 sẽ không còn ý nghĩa — đây là giả định, ghi rõ |
| `verify_cmd` của `S3-AC2` cần nhánh `develop` ở local | Thấp | Đã kiểm khi khảo sát: `develop` tồn tại ở local |

Trường hợp biên về nội dung: câu 4.2 nói "khi commit được" để loại ca HEAD không phải commit của run (khi đó cả `docs/autopilot/<run-id>/` cũng chưa sạch vì `REPORT.md`, `state.json`, `progress.md` nằm ngoài commit).

## 8. Stop-on-Confirm

Không có. Không phụ thuộc mới, không quyền mới, không mạng, không sửa hook/rules/settings, không đổi kiến trúc; chỉ thay 2 câu trong một file tài liệu của plugin.

## 9. Giả định và câu hỏi mở

- **Giả định**: `resume/SKILL.md` giữ nguyên nội dung dòng 44 và 70 như lúc khảo sát (S2 không chạm file này theo phạm vi trong `backlog.md`).
- **Câu hỏi mở**: không có.
- **Đề xuất item mới (không làm trong S3)**: siết `verify_cmd` của `S3-AC2` trong `features.json` theo kiểu `T4` để vế khẳng định không khớp sẵn. PO/SM quyết định; BA không sửa `features.json`.

## Nhật ký FIX

