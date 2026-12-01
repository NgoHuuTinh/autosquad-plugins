# Loop Engineering: Các Vòng Lặp Có Điểm Dừng

Agent tự động là các vòng lặp lồng nhau. Mỗi vòng phải có đủ: **điều kiện ra**, **bộ kiểm chứng**, **ngân sách**, **phát hiện kẹt**, **đường leo thang**. Thiếu một yếu tố thì vòng lặp hoặc chạy vô hạn, hoặc dừng sớm với kết quả "xanh giả".

## 1. Các tầng

| Tầng | Vòng lặp | Điều kiện ra | Bộ kiểm chứng | Ngân sách | Khi kẹt |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **L0** | Subagent: gọi tool → quan sát → hành động | Subagent trả kết quả | — | Giới hạn của subagent | — |
| **L1, story** | PLAN → BUILD → TEST ⇄ FIX → REVIEW | Mọi tiêu chí `passing` + CI PASS + Reviewer APPROVED | `verify_cmd`, CI, Reviewer | FIX ≤ `max_fix_rounds` (+1 sau leo thang) | Leo thang model → WAITING |
| **L2, sprint** | Planning → các story → Review & Retro | Story của sprint đều Done/WAITING | SM đối chiếu `features.json` | ≤ 3 story/sprint | Chuyển story sang sprint sau |
| **L3, run** | Discovery → các sprint → Final report | Hết item Ready / tất cả WAITING / hết ngân sách | `state.json` | Mục 2 | `BUDGET_EXHAUSTED` / `STALLED`, báo cáo |
| **L4, meta** | Run → Retro → đề xuất harness → người dùng áp dụng → run sau | Người dùng quyết định | Người dùng | — | — |

## 2. Ngân sách của run

| Giới hạn | Trường | Mặc định | Tham số |
| :--- | :--- | :--- | :--- |
| Sprint tối đa | `max_sprints` | 3 | `--max-sprints N` |
| Story tối đa / run | `max_stories` | 6 | `--max-stories N` |
| Giờ chạy tối đa | `max_hours` | 4 | `--max-hours H` (nhận số thập phân) |
| Số lần nối tiếp | `max_continuations` | 60 | — |
| Vòng FIX / story | `max_fix_rounds` | 2 (+1 sau leo thang) | — |

- SM kiểm tra trước mỗi story và mỗi sprint; Stop hook kiểm tra giờ và số lần nối tiếp ở mỗi lần dừng.
- Chạm giới hạn giữa một story: **không** bắt đầu pha mới; ghi hiện trạng story vào `progress.md`, sang FINAL_REPORT với `BUDGET_EXHAUSTED`. Mã và test của story dở giữ nguyên trong working tree, không stage, không đưa vào commit của run như thể đã Done; thư mục run, `REPORT.md` và file plan của story dở vẫn vào commit đó ở FINAL_REPORT (áp dụng cho mọi story chưa Done, xem `state-machine.md` mục "Commit của run").
- Ngân sách chỉ được nới bởi người dùng (tham số lệnh, hoặc nói rõ khi `resume`). Đội không tự nới.

## 3. Vòng L3 được nối như thế nào

Claude Code tự buộc dừng sau **8 lần Stop hook nối tiếp liên tiếp**. Vì vậy L3 dùng hai tầng:

1. **Stop hook** (trong session): mỗi lần agent định dừng mà run chưa xong → chặn dừng, nêu pha kế tiếp.
2. **Vòng ngoài**: khi Claude Code buộc dừng,
   - tương tác: người dùng gõ `/autosquad:resume <run-id> <ý tưởng nguyên văn>` (lý do dừng có ghi lệnh này; thiếu ý tưởng thì story cần plan mới vào WAITING);
   - headless: `bin/autosquad-run` lặp `claude -p "/autosquad:resume <run-id> <idea>"` cho tới khi `state.json` ở pha kết thúc.

`max_continuations` tính chung cả hai tầng.

**Hệ quả cho SM: mỗi lần nối tiếp phải làm trọn một pha lớn.** Đơn vị hợp lý cho một lượt:

| Lượt | Nội dung |
| :--- | :--- |
| 1 | INTAKE + DISCOVERY + SPRINT_PLANNING |
| Mỗi story | PLAN → INTERNAL_APPROVAL → BUILD → TEST ⇄ FIX → REVIEW → STORY_DONE |
| Cuối sprint | RETRO (+ SPRINT_PLANNING của sprint kế) |
| Cuối run | FINAL_REPORT |

Kết thúc lượt giữa một story (ví dụ dừng sau PLAN để "báo cáo tiến độ") làm cạn 8 lần nối tiếp rất nhanh. Không dừng để hỏi "có tiếp tục không": câu trả lời nằm trong `state.json`.

## 4. Phát hiện kẹt

| Dấu hiệu | Ai phát hiện | Ngưỡng | Hành động |
| :--- | :--- | :--- | :--- |
| **Không tiến triển** | Stop hook | 3 lần nối tiếp liên tiếp không đổi dấu vân tay | Run dừng với `STALLED` |
| **Lặp cùng lỗi** | SM ghi, Stop hook đọc | Cùng hash trong `last_errors` 3 lần | Story vào WAITING, không thử tiếp |
| **Dao động** | Stop hook (lịch sử tiêu chí) + SM | Một tiêu chí `passing → failing` quá 2 lần | Story vào WAITING |

- **Dấu vân tay** = sha1 của (`git diff --stat HEAD` + `git rev-parse HEAD` + nội dung `features.json` + `phase`). Tiến triển thật luôn đổi ít nhất một thành phần. Không sửa file trạng thái chỉ để đổi dấu vân tay.
- **Hash lỗi**: sha1 của thông báo lỗi đã chuẩn hóa (bỏ thời gian, đường dẫn tạm, số dòng dao động; giữ tên test/lỗi và thông điệp chính). SM thêm vào `state.json.last_errors` sau mỗi lần CI/verify thất bại; giữ danh sách ngắn (vài chục mục gần nhất). Khi story vào WAITING hoặc Done, có thể xóa hash của story đó.
- Khi lý do nối tiếp của Stop hook yêu cầu chuyển story sang WAITING: làm đúng như vậy rồi sang story độc lập kế tiếp.
- Thấy `phase: "STALLED"` khi nối tiếp: không làm tiếp việc cũ; ghi nguyên nhân quan sát được vào `progress.md` và `REPORT.md`, dừng.

## 5. Đường leo thang trong L1

```
TEST thất bại
  → FIX vòng 1 (model mặc định)
  → FIX vòng 2
  → leo thang model (model-routing.md) + đúng 1 vòng nữa
  → WAITING (mục Nhật ký FIX cuối trong plan story: output lỗi, giả thuyết còn mở)
```

Mỗi vòng FIX ghi một mục vào phần `## Nhật ký FIX` của **plan story** trong `docs/plans/` (mẫu `templates/fix-plan.md`; không tạo plan mới, R8.5), và phải có **giả thuyết mới**. DEV đọc các mục cũ của nhật ký trước khi sửa. Thử lại cùng cách sửa không phải một vòng hợp lệ; cùng lỗi 3 lần cắt vòng lặp bất kể còn bao nhiêu vòng.

## 6. Chống "xanh giả"

- Điều kiện ra của L1 do lệnh xác nhận, không do lời của DEV.
- Không bỏ qua test, không nới assert, không sửa `verify_cmd` cho dễ qua, không đánh dấu `passing` khi chưa chạy.
- Reviewer kiểm tra riêng dấu hiệu làm yếu test trong diff.
- Kiểm thử cần thao tác tay ghi **CHƯA THỰC HIỆN**, không ghi PASS.
- Baseline đỏ được ghi nhận ở INTAKE, không được dùng làm cớ bỏ qua lỗi mới.
