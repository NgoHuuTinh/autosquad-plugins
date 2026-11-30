# Chọn Model Cho Từng Việc

Mục tiêu: tối ưu token mà không giảm chất lượng. Definition of Done không đổi theo model: CI PASS, `verify_cmd` exit 0, Reviewer APPROVED.

## 1. Nguồn chuẩn

1. **Bảng định tuyến của dự án** nếu có (thường là một mục "điều phối model" trong `CLAUDE.md` hoặc `AGENTS.md`): dùng nguyên, kể cả bảng theo loại tác vụ.
2. Không có → dùng **bảng mặc định** ở Mục 2.
3. Agent khai báo `model` cố định trong frontmatter thì theo frontmatter; agent `model: inherit` thì SM truyền tham số `model` khi gọi.

## 2. Bảng mặc định của plugin

| Model | Dùng cho |
| :--- | :--- |
| **haiku** | Khảo sát/tìm file, đọc log và diff, chạy CI và tóm tắt lỗi dài, boilerplate, đổi tên, format, soạn commit message |
| **sonnet** | Cài đặt tính năng, giao diện, refactor, viết test, debug thông thường, phân tích lỗi QA |
| **fable** | Tầm nhìn, backlog, plan, đặc tả, hợp đồng dữ liệu, ADR, tài liệu dài |
| **opus** | Kiến trúc, thay đổi liên module, đồng thời, parser định dạng ngoài, quyền/bảo mật, debug mơ hồ, thẩm định plan và diff |

| Pha | Việc | Model |
| :--- | :--- | :--- |
| DISCOVERY | Khảo sát codebase | haiku |
| DISCOVERY | Tầm nhìn + backlog (PO) | fable |
| PLAN | Soạn plan (BA) | fable |
| PLAN | Thiết kế (Architect) | fable; opus nếu rủi ro cao |
| INTERNAL_APPROVAL | PO xác nhận | fable |
| INTERNAL_APPROVAL | Reviewer thẩm định plan | opus |
| BUILD | Logic | sonnet |
| BUILD | Việc cơ học | haiku |
| TEST | Chạy CI, tóm tắt log | haiku |
| FIX | Phân tích + sửa lỗi | sonnet |
| REVIEW | Thẩm định diff | opus |

Model không khả dụng trong môi trường (ví dụ alias không tồn tại) → dùng bậc gần nhất còn lại và ghi chú trong `model-log.md`.

## 3. Quy trình chọn cho một story

1. **Phân loại** theo danh sách file/module trong plan: giao diện/văn bản/hằng số; logic nghiệp vụ; module lõi (đồng thời, parser dữ liệu ngoài, quyền, cài đặt hệ thống); tài liệu.
2. **Tra bảng** (dự án hoặc mặc định) → model cho Design / Code / Test / Review.
3. **Điều chỉnh**:
   - Chạm ≥ 2 module lõi → Design dùng opus.
   - Chỉ giao diện nhỏ hoặc tài liệu → REVIEW diff có thể hạ xuống sonnet; bước thẩm định plan vẫn giữ.
   - Khảo sát và tóm tắt log **luôn** haiku.
4. **Leo thang** khi thất bại:
   - haiku → sonnet → opus sau **2 lần thất bại cùng lỗi** ở cùng một việc.
   - Chưa rõ nguyên nhân gốc sau 2 lần sửa → opus chẩn đoán trước, sonnet sửa theo chẩn đoán.
   - opus thất bại → story vào WAITING. Không có bậc nào cao hơn; không thử lại vô hạn.
   - Leo thang cho DEV ở vòng FIX cấp thêm đúng **1** vòng FIX.
5. **Ghi log**: mỗi lần gọi subagent thêm một dòng vào `model-log.md`.

## 4. `model-log.md`

```
| Thời điểm | Sprint/Story | Pha | Vai | Agent | Model | Lý do chọn | Kết quả | Token ước tính |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-11-30T09:12 | 1/S1 | BUILD | DEV | autosquad:developer | sonnet | logic 1 module | OK | ~40k |
| 2026-11-30T09:40 | 1/S1 | FIX | DEV | autosquad:developer | opus | leo thang: cùng lỗi 2 lần | OK | ~25k |
```

- "Kết quả": `OK` / `FAIL(<tóm tắt>)` / `REJECTED` / `WAITING`.
- Token là **ước tính** (từ số liệu subagent trả về nếu có); không có số thì ghi `n/a`, không bịa.
- RETRO dùng log này để đề xuất chỉnh định tuyến (ghi vào `harness-proposals.md`); FINAL_REPORT tổng hợp theo model.

## 5. Tiết kiệm ngữ cảnh

- Subagent chỉ nhận đường dẫn + ràng buộc, trả tóm tắt ngắn.
- Log CI dài: giao haiku đọc và trả 10–20 dòng lỗi chính; SM không tự đọc toàn bộ.
- SM không nạp `references/` chưa cần cho pha hiện tại.
