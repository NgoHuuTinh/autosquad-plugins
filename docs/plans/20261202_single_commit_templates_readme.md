# Kế Hoạch: S2 — Template, lệnh status và README khớp mô hình một commit

> **Chốt Chặn 1**: ✅ ĐÃ DUYỆT (AUTOPILOT r20261202-1) — "trả về rất nhiều commit làm cho branch của anh rất rối"

- **Run**: `r20261202-1`   **Story**: `S2` (loại `docs`, Epic E1)   **Ngày tạo**: 2026-12-02
- **Nhánh**: `feat/auto-single-commit-per-run`
- **Worktree**: `/Users/tonyngo/antigravity/autosquad-plugins-auto-single-commit-per-run`
- **Tầm nhìn**: [`docs/autopilot/r20261202-1/vision.md`](../autopilot/r20261202-1/vision.md)
- **Backlog**: [`docs/autopilot/r20261202-1/backlog.md`](../autopilot/r20261202-1/backlog.md) (mục S2)
- **Tiêu chí máy đọc**: `docs/autopilot/r20261202-1/features.json` (`S2-AC1` … `S2-AC5`)
- **Phụ thuộc**: S1 (đã commit) — plan [`20261202_single_commit_per_run.md`](20261202_single_commit_per_run.md)
- **Định tuyến gợi ý**: `[Phase: PLAN] Explore(haiku) -> Code(sonnet: sửa tài liệu và template) -> Test(haiku: grep + node --test) -> Review(sonnet: đọc diff, đối chiếu thuật ngữ với S1)`

---

## 1. Mục tiêu

S1 đã đổi luật trong playbook: mỗi run chỉ để lại **một commit duy nhất**, tạo ở mốc commit đầu tiên rồi cuốn chiếu bằng `git commit --amend`. Các tài liệu hướng ra người dùng và các template SM chép theo vẫn mô tả mô hình cũ (mỗi story một commit, cột `Commit` ghi hash theo story, "danh sách commit cục bộ"). Story này sửa cho khớp:

- `plugins/autosquad/README.md`
- `plugins/autosquad/templates/report.md`, `templates/sprint.md`, `templates/progress.md`
- `plugins/autosquad/skills/status/SKILL.md`
- `plugins/autosquad/skills/run/SKILL.md` — **chỉ** mục 3.6 bước 2 (S1 cố ý để nguyên cho S2)

Kèm theo góp ý của PO: README nêu cách plugin mới xử lý run tạo bằng playbook cũ (mục 5.1.e).

Story chỉ sửa tài liệu và template. Không sửa mã hook, không thêm quyền, không thêm phụ thuộc.

### Thuật ngữ bắt buộc (lấy từ S1, không đặt tên khác)

Nguồn chuẩn: `plugins/autosquad/references/state-machine.md` mục `## Commit của run` và `plugins/autosquad/skills/run/SKILL.md` đoạn "Commit của run".

| Khái niệm | Cách viết |
| :--- | :--- |
| Commit mà run để lại | "commit của run", "một commit duy nhất" |
| Cách cập nhật | cuốn chiếu bằng `git commit --amend` |
| Dấu nhận diện | dòng `Autosquad-Run: <run-id>` trong message |
| Chỉ tới commit | lệnh `git log --oneline <nhánh tích hợp>..<nhánh của run>` — **không ghi hash** vào file nằm trong commit |
| Trường hợp không commit được | "HEAD không phải commit của run", mục WAITING loại "chưa commit được" |

## 2. Tiêu chí chấp nhận

`verify_cmd` chép nguyên từ `features.json`, chạy từ gốc worktree, exit 0 khi đạt. Không được nới. Nguồn chuẩn là `features.json`; nếu lệch thì `features.json` thắng.

- **`S2-AC1`** — `README.md` của plugin không còn mô tả "commit từng story"/"danh sách commit", và nêu run trả về một commit duy nhất.
  ```
  ! grep -qE "commit cục bộ từng story|Mỗi story Done là một commit|danh sách commit cục bộ" plugins/autosquad/README.md && grep -q "một commit duy nhất" plugins/autosquad/README.md
  ```
- **`S2-AC2`** — `templates/report.md` không còn cột `Commit` theo từng story; mục "Thay đổi trong Git" mô tả một commit duy nhất.
  ```
  ! grep -qE "\| Commit \|" plugins/autosquad/templates/report.md && grep -q "một commit duy nhất" plugins/autosquad/templates/report.md
  ```
- **`S2-AC3`** — `templates/sprint.md` và `templates/progress.md` không còn yêu cầu ghi hash commit theo story.
  ```
  ! grep -qF "hash ngắn" plugins/autosquad/templates/sprint.md && ! grep -qE "\| Commit \|" plugins/autosquad/templates/progress.md
  ```
- **`S2-AC4`** — `skills/run/SKILL.md` (mô tả nội dung `REPORT.md`) và `skills/status/SKILL.md` nói về commit duy nhất của run thay cho "danh sách commit".
  ```
  ! grep -rqF "danh sách commit cục bộ" plugins/autosquad && grep -q "commit duy nhất" plugins/autosquad/skills/status/SKILL.md
  ```
- **`S2-AC5`** — Không còn chỗ nào trong tài liệu plugin (ngoài thư mục `hooks/`) mâu thuẫn với các chuỗi cũ đã liệt kê; không sửa mã hook; CI vẫn PASS.
  ```
  ! grep -rqE "commit cục bộ từng story|Mỗi story Done là một commit|commit Git theo story|được commit cùng story|Commit cục bộ báo cáo|commit cục bộ cuối|danh sách commit cục bộ" plugins/autosquad/README.md plugins/autosquad/skills plugins/autosquad/references plugins/autosquad/templates plugins/autosquad/agents && git diff --quiet develop -- plugins/autosquad/hooks/guard.mjs plugins/autosquad/hooks/stop-continue.mjs plugins/autosquad/hooks/session-start.mjs plugins/autosquad/hooks/lib.mjs plugins/autosquad/hooks/hooks.json && node --test plugins/autosquad/hooks/*.test.mjs && bash -n plugins/autosquad/bin/autosquad-run
  ```

**Chuỗi mốc** (đúng từng ký tự, **nằm trọn trên một dòng**, không chèn `**`, `` ` `` hay xuống dòng vào giữa chuỗi):

| Chuỗi | Phải có ở |
| :--- | :--- |
| `một commit duy nhất` | `plugins/autosquad/README.md`, `plugins/autosquad/templates/report.md` |
| `commit duy nhất` | `plugins/autosquad/skills/status/SKILL.md` |

**Chuỗi cũ phải biến mất**:

| Chuỗi | Hiện ở | Phạm vi kiểm |
| :--- | :--- | :--- |
| `commit cục bộ từng story` | `README.md:3` | README, `skills`, `references`, `templates`, `agents` |
| `Mỗi story Done là một commit` | `README.md:60` (hiện viết "Mỗi story Done là một commit **cục bộ**") | như trên |
| `danh sách commit cục bộ` | `README.md:143`, `skills/run/SKILL.md:148` | **toàn bộ** `plugins/autosquad` (kể cả `hooks/`; hiện `hooks/` không chứa chuỗi này) |
| `hash ngắn` | `templates/sprint.md:30` | `templates/sprint.md` |
| cột `\| Commit \|` | `templates/report.md:17`, `templates/progress.md:37` | hai file đó |

## 3. Ngoài phạm vi

- **`plugins/autosquad/skills/resume/SKILL.md`**: thuộc story S3, đang làm song song. S2 **không mở để sửa** file này.
- Mọi file trong `plugins/autosquad/hooks/` (kể cả chuỗi gợi ý `commit cục bộ trên nhánh feat/auto-*` ở `stop-continue.mjs:53` và thông báo ở `guard.mjs:286`): vẫn đúng nghĩa, đã ghi ở "Sau run này" của backlog.
- `plugins/autosquad/references/**`, `plugins/autosquad/agents/**`: S1 đã xử lý hoặc không cần đổi.
- Phần còn lại của `skills/run/SKILL.md` ngoài mục 3.6 bước 2 (kể cả cụm "commit cục bộ" chung ở dòng 12: vẫn đúng, không nằm trong chuỗi cũ nào).
- `templates/fix-plan.md` (chữ "hash" ở đó là hash lỗi, không liên quan commit), `templates/state.json`, các template khác.
- Thêm cột/trường mới về commit vào `progress.md` hay `state.json`; tăng phiên bản plugin; squash nhánh run cũ.

## 4. Kết quả khảo sát

Đã mở và đọc từng file dưới đây ở trạng thái hiện tại của nhánh (sau commit S1). Số dòng chỉ để định vị; DEV định vị bằng nội dung.

| File | Dòng | Nội dung hiện tại (rút gọn) | Vấn đề |
| :--- | :--- | :--- | :--- |
| `README.md` | 3 | "…review theo sprint, commit cục bộ từng story, rồi **dừng ở báo cáo nghiệm thu**…" | Mô hình cũ |
| `README.md` | 60 | "- Mỗi story Done là một commit **cục bộ** trên nhánh `feat/auto-*`." | Mô hình cũ |
| `README.md` | 143 | "…chi phí ước tính, danh sách commit cục bộ. Phát hành là việc của bạn…" | Mô hình cũ |
| `README.md` | 173 | "…commit ở STORY_DONE bị từ chối…" | Không sai nhưng thiếu: commit của run còn được amend ở các mốc sau |
| `README.md` | 131 | Mô tả hook `guard` ("`git commit` ngoài nhánh `feat/auto-*`") | Vẫn đúng, **không sửa** |
| `templates/report.md` | 3 | "…trên nhánh `<feat/auto-slug>` dưới dạng commit cục bộ, chờ bạn quyết định." | Nên nói rõ một commit |
| `templates/report.md` | 17–19 | Bảng story có cột `Commit`, dòng mẫu có `` `<hash>` `` | Hash theo story không còn tồn tại; hash không được ghi vào file trong commit |
| `templates/report.md` | 60–67 | Mục 7: "Commit cục bộ trên … :" + khối mã `<git log --oneline>` | Dán output `git log --oneline` là ghi hash vào `REPORT.md` (file nằm trong chính commit đó; amend đổi hash) |
| `templates/sprint.md` | 30 | `\| STORY_DONE \| commit `<hash ngắn>` \| \|` | Yêu cầu ghi hash |
| `templates/progress.md` | 37–39 | Bảng "Tiến độ story" có cột `Commit` | Yêu cầu ghi hash theo story |
| `templates/progress.md` | 3, 15 | "chi tiết nằm trong plan, sprint, commit"; "Quy ước commit" | Vẫn đúng, **không sửa** |
| `skills/status/SKILL.md` | 28 | "`git log --oneline <nhánh tích hợp>..<nhánh của run>`: commit cục bộ của run…" | Chưa nói đó là commit duy nhất, chưa nói cách đọc khi số dòng khác 1 |
| `skills/run/SKILL.md` | 148 | Mục 3.6 bước 2: "…chi phí ước tính, danh sách commit cục bộ, câu hỏi `WAITING`…" | Mô hình cũ; S1 để nguyên cho S2 |

Kiểm chứng khác:
- `plugins/autosquad/agents/` tồn tại và hiện không chứa chuỗi cũ nào trong danh sách `S2-AC5`.
- Trong `plugins/autosquad`, chuỗi `danh sách commit cục bộ` chỉ còn ở hai chỗ nêu trên (grep toàn thư mục).
- Thứ tự ở FINAL_REPORT (theo `skills/run/SKILL.md` mục 3.6): bước 2 ghi `REPORT.md` → bước 4 commit → bước 5 tự kiểm `git rev-list --count`. Vì `REPORT.md` được ghi **trước** khi commit và nằm **trong** commit, template không được đòi SM điền kết quả của bước tự kiểm sau commit (ghi thêm sẽ làm bẩn thư mục run); chỉ điền được kết quả của bước **kiểm trước mốc commit**.

## 5. Danh sách file và thay đổi

| File | Thay đổi |
| :--- | :--- |
| `plugins/autosquad/README.md` | Sửa dòng 3, 60, 143, 173; thêm hai đoạn vào Mục 5 ("Một commit mỗi run", "Run tạo bằng playbook cũ") |
| `plugins/autosquad/templates/report.md` | Sửa dòng 3; bỏ cột `Commit` ở bảng mục 2; viết lại mục 7 "Thay đổi trong Git" |
| `plugins/autosquad/templates/sprint.md` | Sửa dòng STORY_DONE của bảng nhật ký story |
| `plugins/autosquad/templates/progress.md` | Bỏ cột `Commit` ở bảng "Tiến độ story" |
| `plugins/autosquad/skills/status/SKILL.md` | Sửa dòng 28 |
| `plugins/autosquad/skills/run/SKILL.md` | Sửa mục 3.6 bước 2 (thay một cụm trong một câu) |

Không tạo file mới trong `plugins/`. Không file nào khác bị chạm.

### 5.1. Nội dung đề xuất

DEV được chỉnh câu chữ cho khớp giọng văn từng file, **miễn giữ đủ ý, đủ chuỗi mốc trên một dòng, và không đưa lại chuỗi cũ**.

#### a. `README.md` dòng 3 (đoạn mở đầu)

Thay cụm `commit cục bộ từng story,` bằng:

```
gom toàn bộ thay đổi vào một commit duy nhất (cục bộ) trên nhánh của run,
```

Phần còn lại của câu giữ nguyên.

#### b. `README.md` dòng 60 (danh sách dưới sơ đồ pha)

Thay nguyên gạch đầu dòng bằng (một dòng):

```markdown
- Cả run chỉ để lại một commit duy nhất, **cục bộ**, trên nhánh `feat/auto-*`: tạo ở mốc commit đầu tiên (thường là story Done đầu tiên), các mốc sau (story Done kế, báo cáo cuối, mỗi lần `resume`) cập nhật chính commit đó bằng `git commit --amend`. Xem bằng `git log --oneline <nhánh tích hợp>..<nhánh của run>`.
```

#### c. `README.md` dòng 143 (Mục 5, "Chốt Chặn 2 là điểm dừng duy nhất")

Thay cụm `danh sách commit cục bộ.` bằng:

```
commit duy nhất của run (kèm lệnh `git log` để xem).
```

#### d. `README.md` dòng 173 (Mục 6, "Giới hạn đã biết", mục Headless)

Thay cụm `commit ở STORY_DONE bị từ chối` bằng:

```
lệnh commit của run (tạo ở mốc commit đầu tiên, `git commit --amend` ở các mốc sau) bị từ chối
```

Phần còn lại của mục giữ nguyên (xem câu hỏi mở Q2).

#### e. `README.md` Mục 5 — thêm hai đoạn ngay sau đoạn "Chốt Chặn 2 là điểm dừng duy nhất."

```markdown
**Một commit mỗi run.** Khi dừng ở Chốt Chặn 2, nhánh của run có đúng một commit duy nhất so với nhánh tích hợp, chứa mã, test, plan, thư mục run và `REPORT.md`; message tóm tắt cả run và có dòng `Autosquad-Run: <run-id>`. Trước mỗi lần tạo hoặc cập nhật commit, đội kiểm HEAD. Nếu HEAD không phải commit của run (bạn đã commit thêm lên nhánh, commit đã được push, nhánh có từ 2 commit trở lên…), đội không amend, không tạo commit mới, không viết lại lịch sử: thay đổi ở lại working tree và run vào WAITING loại "chưa commit được" để bạn quyết định.

**Run tạo bằng playbook cũ.** Run chạy bằng bản plugin trước (nhiều commit, không có dòng `Autosquad-Run:`) nếu `resume` bằng plugin mới sẽ vào WAITING ở mốc commit kế tiếp. Việc này an toàn: lịch sử nhánh cũ không bị viết lại, thay đổi mới ở lại working tree. Đội không tự gộp nhánh cũ; bạn tự gộp khi phát hành. Muốn run đó chạy tiếp theo mô hình mới thì bạn tự đưa nhánh (ngoài autopilot) về đúng 1 commit có dòng `Autosquad-Run: <run-id>` và chưa push, rồi gõ `/autosquad:resume <run-id>`.
```

Ghi chú cho DEV: chuỗi `một commit duy nhất` trong đoạn đầu nằm trong cụm "đúng một commit duy nhất"; giữ cả cụm trên một dòng, không bôi đậm giữa chừng.

#### f. `templates/report.md` dòng 3

Thay cụm `dưới dạng commit cục bộ, chờ bạn quyết định.` bằng:

```
trong một commit duy nhất của run (cục bộ, chưa push), chờ bạn quyết định. Trường hợp chưa commit được: xem Mục 7.
```

#### g. `templates/report.md` mục 2 — bỏ cột `Commit`

```markdown
| Story | Trạng thái | Tiêu chí passing | Vòng FIX | Plan (`docs/plans/…`) |
| :--- | :--- | :--- | :--- | :--- |
| S1 — <tên> | Done | 2/2 | 1 | `docs/plans/<YYYYMMDD_slug>.md` |
```

#### h. `templates/report.md` mục 7 "Thay đổi trong Git" — thay ba gạch đầu dòng hiện tại bằng

```markdown
- Cả run nằm trong một commit duy nhất trên `<feat/auto-slug>` so với `<nhánh tích hợp>`, message có dòng `Autosquad-Run: <run-id>`. Xem bằng lệnh:
  ```
  git -C <worktree> log --oneline <nhánh tích hợp>..<feat/auto-slug>
  ```
  File này nằm trong chính commit đó và commit được cập nhật bằng `git commit --amend` (hash đổi mỗi lần), nên không ghi hash ở đây.
- Kết quả bước kiểm trước mốc commit: <tạo commit mới | cập nhật commit của run | chưa commit được — HEAD không phải commit của run: hiện trạng + việc cần bạn làm (xem Mục 3)>
- Thay đổi chưa commit còn trong working tree: <không có | danh sách + lý do, ví dụ mã/test của story chưa Done>
- Đã xác nhận: không có push; nhánh tích hợp không đổi.
```

Tiêu đề `## 7. Thay đổi trong Git` giữ nguyên. Khối mã chứa **lệnh**, không phải chỗ dán output.

#### i. `templates/sprint.md` dòng STORY_DONE

```markdown
| STORY_DONE | commit của run: đã tạo / đã cập nhật (`git commit --amend`) / chưa commit được | không ghi hash; xem `git log --oneline <nhánh tích hợp>..<nhánh của run>` |
```

Dùng dấu `/` để tách lựa chọn (không dùng `|` trong ô bảng).

#### j. `templates/progress.md` bảng "Tiến độ story" — bỏ cột `Commit`

```markdown
| Story | Trạng thái | Tiêu chí passing | Vòng FIX |
| :--- | :--- | :--- | :--- |
| | | | |
```

Không thêm trường thay thế: tên nhánh tích hợp đã có ở "Bối cảnh cố định", và trạng thái commit suy ra được bằng lệnh `git log` (S1 quy định không ghi hash vào `progress.md`).

#### k. `skills/status/SKILL.md` dòng 28

Thay nguyên gạch đầu dòng bằng (một dòng):

```markdown
- `git log --oneline <nhánh tích hợp>..<nhánh của run>`: commit duy nhất của run (nhánh nhìn thấy được từ mọi worktree, không cần đổi thư mục). Không có dòng nào: run chưa tới mốc commit đầu tiên. Từ 2 dòng trở lên: nhánh không còn đúng mô hình (run tạo bằng playbook cũ, hoặc có commit thêm ngoài run); báo đúng số dòng đọc được, không sửa gì.
```

Lệnh `status` vẫn chỉ đọc; không thêm lệnh git mới, không đổi Mục 3 (trình bày).

#### l. `skills/run/SKILL.md` mục 3.6 bước 2

Trong câu của bước 2, thay cụm `danh sách commit cục bộ,` bằng:

```
commit duy nhất của run (ghi lệnh `git log --oneline <nhánh tích hợp>..<nhánh của run>`, không ghi hash),
```

Không sửa ký tự nào khác của mục 3.6 và của file (các bước 1, 3–6 do S1 viết; mọi `verify_cmd` của S1 phải vẫn exit 0).

## 6. Các bước triển khai

1. Đọc `references/state-machine.md` mục `## Commit của run` để nắm thuật ngữ; không sửa file này.
2. Sửa `plugins/autosquad/README.md` theo 5.1.a–e.
3. Sửa `plugins/autosquad/templates/report.md` theo 5.1.f–h.
4. Sửa `plugins/autosquad/templates/sprint.md` theo 5.1.i và `templates/progress.md` theo 5.1.j.
5. Sửa `plugins/autosquad/skills/status/SKILL.md` theo 5.1.k.
6. Sửa `plugins/autosquad/skills/run/SKILL.md` theo 5.1.l.
7. Chạy toàn bộ kịch bản ở Mục 7. Không commit, không push (SM commit ở STORY_DONE).

Dùng công cụ sửa file (Edit), không sửa bằng script Bash. Không mở `skills/resume/SKILL.md` để sửa.

## 7. Kịch bản kiểm thử

Mọi lệnh chạy từ gốc worktree. Lệnh git của kịch bản bổ sung viết dạng `git -C <worktree tuyệt đối> …`.

### 7.1. Theo tiêu chí chấp nhận

| Kịch bản | Tiêu chí | Kiểm gì | Lệnh |
| :--- | :--- | :--- | :--- |
| T1 | `S2-AC1` | README hết chuỗi cũ, có chuỗi mốc trên một dòng | `verify_cmd` của `S2-AC1` (Mục 2) |
| T2 | `S2-AC2` | `report.md` hết cột `Commit`, có chuỗi mốc | `verify_cmd` của `S2-AC2` |
| T3 | `S2-AC3` | `sprint.md` hết "hash ngắn"; `progress.md` hết cột `Commit` | `verify_cmd` của `S2-AC3` |
| T4 | `S2-AC4` | Hết "danh sách commit cục bộ" trong cả `plugins/autosquad`; `status` có "commit duy nhất" | `verify_cmd` của `S2-AC4` |
| T5 | `S2-AC5` | Hết mọi chuỗi cũ trong tài liệu plugin; hook không đổi so với `develop`; CI PASS | `verify_cmd` của `S2-AC5` |

### 7.2. Kịch bản bổ sung (không thay cho `verify_cmd`, không nới tiêu chí)

- **T6 — Hồi quy S1**: chạy lại `verify_cmd` của `S1-AC1` … `S1-AC8` trong `features.json`; tất cả phải vẫn exit 0 (S2 có sửa một câu trong `skills/run/SKILL.md`).
- **T7 — Template không còn chỗ điền hash commit**:
  ```
  ! grep -nE "<hash>|<hash ngắn>|<git log --oneline>" plugins/autosquad/templates/report.md plugins/autosquad/templates/sprint.md plugins/autosquad/templates/progress.md
  ```
- **T8 — README có ghi chú run tạo bằng playbook cũ** (góp ý PO):
  ```
  grep -q "playbook cũ" plugins/autosquad/README.md && grep -qF "Autosquad-Run:" plugins/autosquad/README.md && grep -q "chưa commit được" plugins/autosquad/README.md
  ```
- **T9 — Lệnh chỉ tới commit đúng dạng S1 đã chốt**:
  ```
  grep -qF "git log --oneline <nhánh tích hợp>..<nhánh của run>" plugins/autosquad/README.md && grep -qF "git log --oneline <nhánh tích hợp>..<nhánh của run>" plugins/autosquad/skills/status/SKILL.md && grep -qF "git log --oneline <nhánh tích hợp>..<nhánh của run>" plugins/autosquad/skills/run/SKILL.md
  ```
- **T10 — Kiểm phạm vi**: thay đổi chưa commit dưới `plugins/` chỉ nằm trong các file của S2; `skills/resume/SKILL.md` được phép xuất hiện **chỉ vì S3 đang sửa song song trong cùng worktree**, S2 không được là bên sửa nó.
  ```
  test -z "$(git -C /Users/tonyngo/antigravity/autosquad-plugins-auto-single-commit-per-run status --porcelain -- plugins | grep -vE ' plugins/autosquad/(README\.md|templates/(report|sprint|progress)\.md|skills/(status|run|resume)/SKILL\.md)$')"
  ```
  và diff của `skills/run/SKILL.md` chỉ có đúng một dòng đổi (bước 2 mục 3.6):
  ```
  test "$(git -C /Users/tonyngo/antigravity/autosquad-plugins-auto-single-commit-per-run diff --numstat HEAD -- plugins/autosquad/skills/run/SKILL.md | cut -f1,2 | tr '\t' ' ')" = "1 1"
  ```
  Reviewer đọc `git diff HEAD -- plugins/autosquad/skills/resume/SKILL.md` (nếu có) để xác nhận nội dung thuộc S3, không thuộc S2.
- **T11 — Đọc bằng mắt (Reviewer)**: bảng Markdown ở `report.md`, `sprint.md`, `progress.md` còn cân cột (số ô ở dòng tiêu đề, dòng căn lề và dòng mẫu bằng nhau); mục 7 của `report.md` không còn chỗ nào bảo dán output có hash.

## 8. Trường hợp biên và rủi ro

| # | Rủi ro / trường hợp biên | Xử lý |
| :--- | :--- | :--- |
| R1 | Chuỗi mốc bị ngắt dòng hoặc bị chèn `**` vào giữa → `grep` không khớp | Giữ `một commit duy nhất` / `commit duy nhất` nguyên vẹn trên một dòng; T1, T2, T4 bắt lỗi này |
| R2 | Viết lại câu ở README nhưng vô tình giữ cụm cũ (ví dụ "Mỗi story Done là một commit") | Dùng câu ở 5.1.b; T1 và T5 bắt |
| R3 | Bỏ cột ở dòng tiêu đề nhưng quên dòng căn lề hoặc dòng mẫu → bảng vỡ | 5.1.g và 5.1.j nêu đủ ba dòng; T11 |
| R4 | Ô bảng mới vô tình tạo lại chuỗi `\| Commit \|` (ô chỉ chứa chữ `Commit` viết hoa) | Không đặt ô nào chỉ có chữ `Commit`; dòng `sprint.md` dùng "commit của run: …" (chữ thường, không đứng một mình) |
| R5 | Mục 7 của `report.md` vẫn bảo dán output `git log --oneline` → ghi hash vào file trong commit, trái S1 | Khối mã chứa lệnh; có câu "không ghi hash ở đây"; T7 |
| R6 | Template đòi điền kết quả tự kiểm sau commit → SM phải ghi `REPORT.md` sau khi commit, làm bẩn thư mục run tại Chốt Chặn 2 | Template chỉ hỏi kết quả bước kiểm **trước** mốc commit (xem Mục 4) |
| R7 | S3 sửa `skills/resume/SKILL.md` cùng lúc trong cùng worktree | S2 không chạm file đó; T10 mô tả cách phân biệt. Hai story không có file chung trong `plugins/` |
| R8 | Sửa `skills/run/SKILL.md` làm hỏng tiêu chí S1 | Chỉ thay một cụm trong bước 2; T6 và T10 |
| R9 | README mô tả run cũ lệch với playbook | Đoạn 5.1.e bám `state-machine.md` mục "Khi HEAD không phải commit của run" (bước 1–2): không amend, không viết lại lịch sử, WAITING loại "chưa commit được", người dùng tự đưa nhánh về trạng thái qua được bước kiểm |
| R10 | Run đang chạy (chính run này) đã chép template cũ vào `progress.md`/`sprint_1.md` | Ngoài phạm vi: story chỉ sửa template; file của run hiện tại do SM tự quản |

## 9. Stop-on-Confirm

**Không có.** Story chỉ sửa tài liệu và template của plugin: không phụ thuộc mới, không quyền hay bề mặt giao tiếp mới, không mạng, không thay đổi hệ thống, không bí mật, không chạm `plugins/autosquad/hooks/**` hay `.claude/**`, không đổi kiến trúc.

## 10. Điểm lệch so với backlog và câu hỏi mở

**Điểm lệch (bổ sung, không nới tiêu chí)**:
- D1: README thêm hai đoạn ở Mục 5 (5.1.e). Đoạn "Run tạo bằng playbook cũ" theo góp ý của PO, không có trong "vùng mã dự kiến chạm" của backlog (backlog chỉ nêu dòng 3, 60, 143, 173).
- D2: `templates/report.md` sửa thêm dòng 3 (câu mở đầu về Chốt Chặn 2), ngoài "bảng mục 2, mục 7" nêu trong backlog, để câu mở đầu không lệch với mục 7.
- D3: Kịch bản T6–T11 là kiểm bổ sung; chỉ `verify_cmd` trong `features.json` quyết định `passing`.

**Câu hỏi mở**:
- Q1: Lệnh `status` có nên thêm một dòng "Commit của run" vào phần chi tiết ở Mục 3 (trình bày) không? Plan này **không** thêm (backlog chỉ nêu dòng 28). Đề xuất ghi thành item sau run nếu PO muốn.
- Q2 (giả định chưa kiểm chứng, không thuộc S2): README dòng 173 gợi ý quyền `Bash(git commit:*)`, trong khi playbook S1 dùng lệnh dạng `git -C <worktree> commit …`. Chưa xác minh mẫu quyền đó có khớp lệnh có `-C` hay không. Plan này không đổi lời khuyên về quyền; đề xuất ghi thành item kiểm chứng riêng.

## Nhật ký FIX

