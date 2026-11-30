# Kế Hoạch: Plugin `autosquad` — Đội Agent Scrum Tự Vận Hành Từ Một Ý Tưởng

> **Chốt Chặn 1**: ✅ ĐÃ DUYỆT 2026-12-01 — "Proceed, sửa R8 tại repo claude-plugins"

> **Lưu trữ (2026-12-01)**: plan này được chuyển từ repo `agent-radar` sang đây làm hồ sơ thiết kế của plugin `autosquad`. Mọi thay đổi phía `agent-radar` (luật D của `plan-gate`, rules, `marketplace.json`) đã bị **bỏ, không gộp**; plugin chỉ sống ở repo `claude-plugins`. Đường dẫn và quyết định "đặt plugin trong repo này" bên dưới là lịch sử.

- **Ngày tạo**: 2026-11-30 (bản 5, sửa 2026-12-01 — bản 4 được người dùng chấp thuận ngày 2026-11-30; bản 5 thêm R8 nên chờ chấp thuận lại, xem Changelog)
- **Nhánh**: `feat/agile-team-skill`
- **Worktree**: `/Users/tonyngo/antigravity/agent-radar/.claude/worktrees/agile-team-skill`
- **Định tuyến**: `[Phase: PLAN] Routing: Explore(Haiku) -> Design(Opus: hook, Stop-loop, ủy quyền autopilot; Fable: tài liệu vai trò/skill) -> Code(Sonnet) -> Test(Haiku: node --test) -> Review(Opus)`

---

## 1. Mục Tiêu & Yêu Cầu Nghiệp Vụ

Đóng gói một **plugin Claude Code** `autosquad`. Người dùng chỉ gõ **một ý tưởng ban đầu**, ví dụ:

```
/autosquad:run "Thêm cảnh báo khi một phiên Claude Code idle quá 10 phút"
```

Sau đó đội agent **tự vận hành tới khi xong**: PO tự viết tầm nhìn sản phẩm và backlog (không cần wishlist/backlog có sẵn), BA viết plan, Architect thiết kế, DEV code, QA test, Reviewer thẩm định, Scrum Master điều phối các sprint, tự chọn model cho từng việc, tự sửa lỗi QA phát hiện. Người dùng **chỉ xuất hiện ở cuối**: xem báo cáo nghiệm thu rồi tự quyết định `/release-pr`.

### 1.1. Yêu cầu
| ID | Yêu cầu | Cách đáp ứng |
| :--- | :--- | :--- |
| R1 | Đủ vai PO, SM, PM, BA, Architect, DEV, QA, Reviewer, Release | Bảng vai trò Mục 3.3 |
| R2 | Chỉ nhập ý tưởng, mọi thứ còn lại do đội tự định nghĩa | Pha **Discovery**: PO sinh `vision.md` + `backlog.md` từ ý tưởng + khảo sát codebase (Mục 3.2) |
| R3 | Tự lên quy trình, kế hoạch, sprint | Máy trạng thái autopilot (Mục 3.2), SM tự chia sprint |
| R4 | Tự chọn model | Thuật toán định tuyến Mục 3.5, ghi log lý do |
| R5 | Tự phát triển, cập nhật, sửa lỗi, tạo chức năng mới | Item `feat/fix/refactor/docs` cùng pipeline; lỗi QA tự đẩy lại DEV; lỗi phát sinh thành item `fix` mới |
| R6 | **Tự động hoàn toàn**, không cần người dùng gõ tiếp giữa chừng | Stop hook tự nối vòng lặp + ủy quyền autopilot (Mục 3.4, 3.6) |
| R7 | Dùng được ở dự án khác | Plugin tổng quát; ở mỗi dự án tự đọc `CLAUDE.md`/rules/agents và **ưu tiên subagent của dự án** (ở repo này: `req-analyst`, `rust-dev`, …) |

### 1.2. Tự động hoàn toàn thì làm gì với 2 Chốt Chặn?

Lệnh `/autosquad:run "<ý tưởng>"` do **chính người dùng gõ** được coi là **ủy quyền có phạm vi** (giống tiền lệ `/overnight` trong `PLAN_APPROVAL_GATE.md` §5):

| Chốt chặn | Chế độ thường | Chế độ autopilot |
| :--- | :--- | :--- |
| **Chốt Chặn 1** (duyệt plan) | Người dùng nhắn duyệt | Thay bằng **duyệt nội bộ**: PO xác nhận khớp tầm nhìn + Reviewer (Opus) thẩm định plan → ghi dòng `✅ ĐÃ DUYỆT (AUTOPILOT <run-id>) — "<trích nguyên văn ý tưởng người dùng>"`. Hook kiểm tra câu trích có trong tin nhắn thật của người dùng (luật C vẫn đúng) |
| **Tách session plan/code** | Bắt buộc | Thay bằng **tách ngữ cảnh**: BA và DEV là subagent riêng, ngữ cảnh độc lập; agent chính không tự code |
| **Chốt Chặn 2** (nghiệm thu) | Giữ nguyên | **Giữ nguyên, là điểm dừng duy nhất**: không push, không cherry-pick vào `develop`, không `/release-pr` |

**Không bao giờ tự làm, kể cả autopilot**: push, merge/cherry-pick vào `develop`/`main`, force-push, xóa worktree/nhánh, sửa hook/`settings.json`/rules để né luật, ghi `~/.claude/**`.

**Stop-on-Confirm** (đội ghi vào mục `WAITING`, bỏ qua item đó, làm tiếp item độc lập; không tự chọn): thêm crate mới, thêm Tauri command/quyền/capability, đổi CSP, chạm `launcher.rs`/LaunchAgent, chạm mạng, sửa `.claude/hooks|rules|settings*`, mâu thuẫn yêu cầu, hoặc thay đổi kiến trúc lớn.

### 1.3. Ngoài phạm vi
- Không chạy theo lịch/cron, không đẩy lên cloud (`/schedule`, `RemoteTrigger`) — có thể làm plan sau.
- Không tích hợp Jira/GitHub Issues; không tự mở PR.
- Không đổi mã app (`src-tauri/`, `src/`) trong plan này.
- Không phát hành plugin lên marketplace công khai; chỉ marketplace cục bộ trong repo.

---

## 2. Nhánh Git & Worktree

- Nhánh `feat/agile-team-skill` rẽ từ `origin/develop` (`f9a6f88`). Giữ slug cũ để khỏi tạo lại worktree (quy ước Git của repo là kebab-case; tên sản phẩm là `autosquad`).
- **Tên gọi**: sản phẩm là `autosquad` (thư mục `plugins/autosquad`, lệnh `/autosquad:*`).
- Worktree song song: `attention-liveness`, `feature-wishlist` — không chạm `.claude/hooks/`.
- **Rủi ro xung đột**: `docs/plans/README.md` (giữ cả hai bên), `CLAUDE.md`, `.claude/agents/README.md`, `.claude/skills/README.md`, `.claude/rules/PLAN_APPROVAL_GATE.md`.
- Wishlist **không còn là đầu vào**: autopilot không cần wishlist/backlog có sẵn. Nếu có file `docs/wishlist/*.md`, PO chỉ đọc để tham khảo.

---

## 3. Kiến Trúc & Danh Sách Files

### 3.1. Vì sao là plugin, và plugin "tự chạy" theo nghĩa nào

Plugin Claude Code đóng gói được **skill + command + subagent + hook** thành một gói cài bằng `/plugin`. Plugin không tự chạy khi chưa có session Claude Code; "tự động hoàn toàn" ở đây nghĩa là: **sau một lệnh khởi động, session tự chạy tiếp tới khi xong hoặc hết ngân sách**, không cần người dùng gõ thêm. Có hai cơ chế, plan dùng cả hai:

| Cơ chế | Vai trò | Ghi chú |
| :--- | :--- | :--- |
| **Stop hook** (`hooks/hooks.json` của plugin) | Khi agent định kết thúc lượt mà `state.json` chưa ở `DONE`/`WAITING_ALL`/`BUDGET_EXHAUSTED`, hook trả `decision: block` kèm lý do "tiếp pha X" → agent chạy tiếp | Có trần số vòng + thời gian (Mục 3.6) chống lặp vô hạn; hook kiểm tra cờ `stop_hook_active` |
| **Trình chạy headless** `bin/autosquad-run` (script shell) | `claude -p "/autosquad:run …"` để chạy không cần mở cửa sổ/VS Code (để chạy qua đêm) | Tùy chọn; quyền tool lấy từ `settings.json` dự án; không dùng `--dangerously-skip-permissions` |

> Cú pháp chính xác của manifest plugin, `hooks.json`, đầu ra Stop hook và namespacing lệnh sẽ được **đối chiếu tài liệu Claude Code chính thức ở pha DESIGN** (agent `claude-code-guide`) trước khi code. Plan chỉ chốt hành vi.

### 3.2. Máy trạng thái autopilot (đội tự định nghĩa mọi thứ)

```
INTAKE ─► DISCOVERY ─► SPRINT_PLANNING ─► [ cho mỗi story: PLAN ─► INTERNAL_APPROVAL ─► BUILD ─► TEST ⇄ FIX(≤2) ─► REVIEW ─► STORY_DONE ]
                                ▲                                                                                     │
                                └──────────────── SPRINT_REVIEW & RETRO ◄─────────────────────────────────────────────┘
                                                      │ backlog còn item Ready & còn ngân sách → sprint mới
                                                      ▼
                                          FINAL_REPORT  ─►  🛑 CHỐT CHẶN 2 (dừng hẳn)
```

| Pha | Ai | Đầu ra (trong `docs/autopilot/<run-id>/`) |
| :--- | :--- | :--- |
| INTAKE | SM | `state.json` (run-id, ý tưởng nguyên văn, ngân sách), worktree + nhánh `feat/auto-<slug>` |
| DISCOVERY | PO (+ Explore/Haiku khảo sát code) | `vision.md`: vấn đề, người dùng, mục tiêu đo được, ngoài phạm vi; `backlog.md`: epic → story (user story + tiêu chí chấp nhận + điểm giá trị/rủi ro/công sức), **tự sinh, không cần wishlist** |
| SPRINT_PLANNING | SM/PM | `sprint_<n>.md`: mục tiêu sprint, story chọn (≤ 3), thứ tự, phụ thuộc |
| PLAN | BA (`req-analyst`), Architect (`spec-writer`) nếu cần | `docs/plans/YYYYMMDD_<slug>.md` theo skill `plan` |
| INTERNAL_APPROVAL | PO + Reviewer (Opus) | Đạt → dòng duyệt AUTOPILOT; không đạt → BA sửa (≤ 2 vòng) rồi WAITING |
| BUILD | DEV (`rust-dev`) | Mã + test trong worktree |
| TEST ⇄ FIX | QA (`qa-tester`) ↔ DEV | `/ci`, `/scope-check` PASS; lỗi → DEV sửa ≤ 2 vòng, rồi leo thang model, rồi WAITING |
| REVIEW | Reviewer (`opus-supervisor`) | APPROVED / REJECTED (REJECTED → về FIX) |
| STORY_DONE | SM | Commit **cục bộ** trên nhánh autopilot (nếu Câu hỏi 2 = có), cập nhật backlog |
| RETRO | SM/PM | Velocity, bài học, đề xuất chỉnh định tuyến model (chỉ ghi vào docs của run) |
| FINAL_REPORT | SM | `REPORT.md`: tầm nhìn, story Done/Waiting/Blocked, kết quả CI, nhật ký model, chi phí ước tính, lệnh `/release-pr` để người dùng chạy |

Một **run** = 1 worktree + 1 nhánh + N plan (1 plan/story). Đây là ngoại lệ có văn bản của "1 plan = 1 worktree", để cuối run chỉ nghiệm thu một lần.

### 3.3. Bảng vai trò

| Vai | Thực thể | Model mặc định | Ghi được |
| :--- | :--- | :--- | :--- |
| **Scrum Master + PM** | Agent chính (skill `auto`) | phiên chính | `docs/autopilot/<run>/`, `docs/plans/README.md` |
| **Product Owner** | subagent plugin `product-owner` (mới) | `fable` | `vision.md`, `backlog.md` |
| **Business Analyst** | `req-analyst` của dự án, nếu không có thì `ba` của plugin | `fable` | `docs/plans/` |
| **Architect** | `spec-writer` của dự án / `architect` của plugin; Opus khi rủi ro | `fable`/`opus` | `docs/plans/` |
| **Developer** | `rust-dev` của dự án / `developer` của plugin | Sonnet (Haiku cho việc cơ học) | worktree run |
| **QA** | `qa-tester` của dự án / `qa` của plugin | Haiku chạy CI, Sonnet phân tích | trạng thái |
| **Reviewer** | `opus-supervisor` của dự án / `reviewer` của plugin | `opus` | — (chỉ đọc) |
| **Release** | không chạy trong autopilot; người dùng gọi `/release-pr` | — | — |

SM/PM phải là agent chính vì chỉ agent chính gọi được subagent. Plugin mang bộ subagent tổng quát làm **dự phòng** cho dự án không có sẵn; ở repo này luôn dùng agent của dự án.

### 3.4. Cưỡng chế bằng hook

**Hook dự án `plan-gate.mjs`** (bắt buộc sửa, vì hiện nó chặn autopilot ở luật B/C):
- **Luật D (mới), autopilot**: session có tin nhắn người dùng thật bắt đầu bằng lệnh `/autosquad:run` thì:
  - được ghi dòng `✅ ĐÃ DUYỆT (AUTOPILOT <run-id>) — "<câu>"` khi `<câu>` là trích đoạn **≥ 20 ký tự** của chính tin nhắn `/autosquad:run` đó (siết hơn luật C);
  - plan mang dấu AUTOPILOT được coi là đã duyệt cho luật B (cho ghi code, gọi `rust-dev`) **chỉ trong session có ủy quyền đó**. Session khác thấy dấu AUTOPILOT → coi như `⏳ CHƯA DUYỆT` (ủy quyền không lan sang session khác);
  - vẫn chặn ghi `.claude/hooks/**`, `.claude/settings*.json`, `.claude/rules/**` (hiện thực hóa Stop-on-Confirm cho các file này).
- Luật A giữ nguyên: session từng chạy `/plan` thì không được bật autopilot để code.

**Hook của plugin** (`hooks/hooks.json`):
- `Stop` → `stop-continue.mjs`: đọc `state.json` của run đang chạy (tìm qua worktree hiện tại), quyết định chạy tiếp hay cho dừng; tôn trọng ngân sách; fail-safe là **cho dừng** (ngược với plan-gate, vì lỗi ở đây mà cố chạy tiếp thì nguy hiểm hơn).
- `PreToolUse` (Bash) → `guard.mjs`: chặn `git push`, `git merge`/`cherry-pick` vào `develop|main`, `git reset --hard`, `git worktree remove`, `--force`, `rm -rf` ngoài worktree khi đang ở autopilot. Bổ sung lớp `deny` sẵn có trong `settings.json`.

### 3.5. Thuật toán chọn model
Nguồn chuẩn: `CLAUDE.md` §9 của dự án (không có thì dùng bảng mặc định trong plugin). Quy trình:
1. Phân loại việc theo file/module trong mục "Danh sách Files" của plan.
2. Tra bảng §9.3 → model cho Design/Code/Test/Review.
3. Điều chỉnh: chạm ≥ 2 module lõi → Design dùng Opus; chỉ UI nhỏ → bỏ bước Opus review; khảo sát và tóm tắt log luôn dùng Haiku.
4. Leo thang: Haiku → Sonnet → Opus sau 2 lần thất bại cùng lỗi; Opus thất bại → WAITING.
5. Ghi `model-log.md`: vai · việc · model · lý do · kết quả · token ước tính. RETRO dùng log này để đề xuất chỉnh.

### 3.6. Ngân sách & điều kiện dừng
`state.json.budget` (mặc định, chỉnh được bằng tham số `--max-sprints`, `--max-hours`, `--max-stories`):

| Giới hạn | Mặc định |
| :--- | :--- |
| Sprint tối đa | 3 |
| Story tối đa / run | 6 |
| Giờ chạy tối đa | 4 h |
| Số lần Stop hook nối tiếp | 60 |
| Vòng FIX / story | 2 (+1 sau leo thang) |

Dừng khi: backlog hết item Ready, tất cả item còn lại đang WAITING, hoặc chạm một giới hạn → FINAL_REPORT.

### 3.7. Danh sách files

**Tạo mới — plugin** (trong repo, cài bằng marketplace cục bộ):
| File | Nội dung |
| :--- | :--- |
| `.claude-plugin/marketplace.json` | Marketplace cục bộ trỏ tới `plugins/autosquad` |
| `plugins/autosquad/.claude-plugin/plugin.json` | Manifest: tên, phiên bản, mô tả |
| `plugins/autosquad/skills/auto/SKILL.md` | Playbook Scrum Master: INTAKE → FINAL_REPORT, guardrail §1.2, ngân sách |
| `plugins/autosquad/skills/status/SKILL.md` | `/autosquad:status`: đọc run đang chạy, chỉ đọc |
| `plugins/autosquad/skills/resume/SKILL.md` | `/autosquad:resume <run-id>`: chạy tiếp run dở, sau khi người dùng trả lời WAITING |
| `plugins/autosquad/references/{roles,state-machine,model-routing,stop-on-confirm}.md` | Chi tiết các mục 3.2–3.6 |
| `plugins/autosquad/templates/{vision,backlog,sprint,report,fix-plan}.md` | Mẫu hiện vật |
| `plugins/autosquad/agents/{product-owner,ba,architect,developer,qa,reviewer}.md` | `product-owner` dùng ở mọi dự án; các agent còn lại chỉ là dự phòng |
| `plugins/autosquad/hooks/hooks.json`, `hooks/stop-continue.mjs`, `hooks/guard.mjs` + `*.test.mjs` | Mục 3.4 |
| `plugins/autosquad/bin/autosquad-run` | Trình chạy headless |
| `plugins/autosquad/README.md` | Cài đặt (`/plugin marketplace add ./` → `/plugin install autosquad`), cách dùng, giới hạn |

**Sửa — dự án**
| File | Thay đổi |
| :--- | :--- |
| `.claude/hooks/plan-gate.mjs` + `.test.mjs` | Luật D (Mục 3.4), test PG-21… |
| `.claude/rules/PLAN_APPROVAL_GATE.md` | §5 thêm ngoại lệ có văn bản `/autosquad:run`; §7 thêm luật D |
| `.claude/rules/WORKTREE_WORKFLOW.md` | Ngoại lệ "1 run autopilot = 1 worktree + N plan" |
| `.claude/rules/SCOPE_RULES.md` §8 | Autopilot: commit cục bộ trên nhánh `feat/auto-*` (nếu Câu hỏi 2 = có), cấm push |
| `.gitignore` | (nếu cần) bỏ qua `docs/autopilot/*/state.json` lúc đang chạy — chốt ở DESIGN |
| `CLAUDE.md`, `AGENTS.md`, `.claude/skills/README.md`, `.claude/agents/README.md` | Mục lục + một đoạn về autopilot |
| `.claude/settings.json` | **Không sửa** trong plan này. Người dùng tự cài plugin bằng `/plugin` |
| `docs/plans/README.md` | Dòng của plan này |

Không crate mới, không đụng `src-tauri/`/`src/`, không có Tauri command/quyền mới, không dùng mạng (plugin chạy cục bộ).

**Bổ sung từ Mục 3.8–3.9** (harness & loop):
| File | Nội dung |
| :--- | :--- |
| `plugins/autosquad/references/harness.md` | Mô hình "agent = model + harness": các thành phần ở Mục 3.8, file nào giữ vai trò gì |
| `plugins/autosquad/references/loops.md` | Bốn tầng vòng lặp, tiêu chí ra, phát hiện kẹt (Mục 3.9) |
| `plugins/autosquad/templates/features.json` | Danh sách tiêu chí chấp nhận dạng máy đọc được: `{id, story, criterion, verify_cmd, status: failing\|passing}` |
| `plugins/autosquad/templates/progress.md` | Sổ bàn giao ngắn, cập nhật cuối mỗi pha, đọc đầu mỗi vòng |
| `plugins/autosquad/hooks/session-start.mjs` (+ test) | Hook `SessionStart`: khi có run đang chạy, tự nạp `progress.md` + `state.json` vào ngữ cảnh (sau khi nén ngữ cảnh / `resume`) |
| `plugins/autosquad/templates/harness-proposals.md` | Đề xuất cải tiến harness do RETRO sinh ra; **chỉ người dùng áp dụng** |

### 3.8. Harness engineering: plugin chính là "bộ yên cương" của đội

**Khái niệm.** *Agent = model + harness.* Harness là mọi thứ bao quanh model: ngữ cảnh được nạp, công cụ và quyền, hook cưỡng chế, cảm biến phản hồi (test, lint), bộ nhớ/trạng thái ngoài ngữ cảnh, cấu trúc subagent. Cùng một model, harness tốt cho kết quả ổn định hơn nhiều so với chỉnh prompt. `autosquad` áp dụng nguyên tắc này bằng cách **chuyển phán đoán của LLM sang kiểm tra tất định ở mọi chỗ làm được**.

| Thành phần harness | Hiện thực trong `autosquad` | Tác động |
| :--- | :--- | :--- |
| **Ngữ cảnh (context)** | `SKILL.md` ngắn + `references/` nạp khi cần (progressive disclosure); subagent chỉ nhận đường dẫn plan/worktree, trả tóm tắt ngắn | Agent chính không phình ngữ cảnh qua nhiều sprint; ít token hơn |
| **Trạng thái ngoài ngữ cảnh** | `state.json` (pha, ngân sách), `features.json` (tiêu chí pass/fail), `progress.md` (bàn giao), commit Git theo story | Nén ngữ cảnh hay chết session vẫn chạy tiếp được (`resume`); không "quên" đã làm gì |
| **Cảm biến phản hồi (sensors)** | `/ci`, `/scope-check`, `verify_cmd` của từng tiêu chí trong `features.json`, Reviewer Opus | Story chỉ `Done` khi **lệnh** xác nhận PASS, không phải khi agent "thấy ổn" |
| **Cưỡng chế (guardrails)** | `plan-gate` (luật D), `guard.mjs`, `deny` trong `settings.json` | Ranh giới cứng, không phụ thuộc agent có nhớ luật hay không |
| **Công cụ & quyền** | Mỗi subagent chỉ có tool cần thiết (PO, Reviewer không có quyền ghi code) | Giảm phạm vi sai sót |
| **Khởi tạo (initializer)** | Pha INTAKE/DISCOVERY sinh `vision.md`, `backlog.md`, `features.json` (toàn bộ `failing`), CI baseline | Mỗi vòng sau chỉ việc "biến một tiêu chí failing thành passing", mục tiêu rõ và đo được |
| **Quan sát (observability)** | `model-log.md` + chính **Agent Radar** hiển thị real-time subagent, model, token, chi phí của run | Người dùng nhìn thấy đội đang làm gì mà không phải can thiệp |
| **Tự cải tiến harness** | RETRO ghi `harness-proposals.md` (chỉnh định tuyến model, thêm checklist, thêm test mẫu) | Harness tốt dần qua từng run, nhưng **không tự sửa** hook/rules (người dùng duyệt) |

### 3.9. Loop engineering: thiết kế các vòng lặp có điểm dừng

**Khái niệm.** Agent tự động là các vòng lặp lồng nhau. Loop engineering là thiết kế cho mỗi vòng: **điều kiện ra** (khi nào xong), **bộ kiểm chứng** (ai xác nhận), **ngân sách** (tối đa bao nhiêu lần), **phát hiện kẹt** và **đường leo thang**. Thiếu bất kỳ yếu tố nào thì vòng lặp hoặc chạy vô hạn, tốn token, hoặc dừng sớm với kết quả "xanh giả".

| Tầng | Vòng lặp | Điều kiện ra | Bộ kiểm chứng | Ngân sách | Khi kẹt |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **L0, trong** | Agent: gọi tool → quan sát → hành động (Claude Code tự lo) | Subagent trả kết quả | — | Giới hạn của subagent | — |
| **L1, story** | PLAN → BUILD → TEST ⇄ FIX → REVIEW | Mọi tiêu chí của story `passing` + CI PASS + Reviewer APPROVED | `verify_cmd`, `/ci`, Opus | FIX ≤ 2 (+1 sau leo thang) | Leo thang model → WAITING |
| **L2, sprint** | Planning → các story → Review & Retro | Story của sprint đều Done/WAITING | SM đối chiếu `features.json` | ≤ 3 story/sprint | Chuyển story sang sprint sau |
| **L3, run** | Discovery → các sprint → Final report (do **Stop hook** nối vòng) | Backlog hết item Ready / tất cả WAITING / hết ngân sách | `state.json` | Mục 3.6 | `BUDGET_EXHAUSTED`, báo cáo |
| **L4, meta** | Run → Retro → đề xuất harness → **người dùng** áp dụng → run sau | Người dùng quyết định | Người dùng | — | — |

**Phát hiện kẹt** (trong `stop-continue.mjs`, bổ sung ngân sách):
- **Không tiến triển**: N = 3 lần nối tiếp liên tiếp mà `git diff --stat` của worktree, `features.json` và `state.phase` đều không đổi → dừng run với `STALLED`.
- **Lặp cùng lỗi**: SM ghi hash của thông báo lỗi CI vào `state.json.last_errors`; cùng hash 3 lần → story vào WAITING, không thử tiếp.
- **Dao động**: một tiêu chí chuyển passing → failing quá 2 lần → WAITING (dấu hiệu sửa chỗ này hỏng chỗ kia).

**Tác động tổng thể**: chất lượng tăng vì "Done" được đo bằng lệnh; chi phí có trần; run tự phục hồi sau nén ngữ cảnh; người dùng nhận một báo cáo cuối có số liệu thay vì phải trông chừng. Đánh đổi: thêm một số file trạng thái, và token cho bước Reviewer Opus ở mỗi story (có thể tắt cho story chỉ chạm UI nhỏ, theo Mục 3.5).

### 3.10. Thiết kế chốt ở pha DESIGN (2026-11-30, session `/dev`)

Đối chiếu tài liệu chính thức (`code.claude.com/docs/en/plugins-reference`, `plugin-marketplaces`, `hooks`, `skills`, `sub-agents`, `headless`):

- **Manifest**: `plugins/autosquad/.claude-plugin/plugin.json` chỉ bắt buộc `name`; skill `skills/<x>/SKILL.md` gọi bằng `/autosquad:<x>`. Marketplace gốc `.claude-plugin/marketplace.json` (`name`, `owner.name`, `plugins[{name, source: "./plugins/autosquad"}]`). Cài: `/plugin marketplace add ./` → `/plugin install autosquad@<tên marketplace>`. Kiểm hợp lệ: `claude plugin validate`.
- **Hook plugin** (`hooks/hooks.json`, lệnh `node "${CLAUDE_PLUGIN_ROOT}/hooks/x.mjs"`): Stop không matcher; SessionStart matcher `startup|resume|clear|compact`; PreToolUse matcher `Bash`. Stop chặn bằng stdout `{"decision":"block","reason":…}` exit 0; SessionStart bơm ngữ cảnh bằng `hookSpecificOutput.additionalContext`; PreToolUse từ chối bằng `hookSpecificOutput.permissionDecision: "deny"` (exit 0).

**ADR-1 — Vòng lặp L3: Stop hook + headless, không chỉ Stop hook.** Claude Code tự buộc dừng sau **8 lần Stop hook nối tiếp liên tiếp**. Vì vậy: (a) mỗi lần nối tiếp SM phải hoàn tất trọn một pha lớn (cả một story), (b) `bin/autosquad-run` là vòng ngoài: chạy `claude -p "/autosquad:run …"`, sau đó lặp `claude -p "/autosquad:resume <run-id>"` khi `state.json` chưa ở trạng thái kết thúc (trần = `budget.max_continuations`, mặc định 60, tính chung cả hai tầng), (c) trong VS Code/CLI tương tác, khi Claude buộc dừng, người dùng gõ `/autosquad:resume` (được ghi trong lý do dừng). Loại bỏ: chỉ Stop hook (không đạt 60 vòng); chỉ headless (mất trải nghiệm trong cửa sổ).

**ADR-2 — Chỗ lưu trạng thái**: `<worktree run>/docs/autopilot/<run-id>/` gồm `state.json` (SM ghi), `hook-state.json` (chỉ Stop hook ghi: `continuations`, `stall_count`, `last_fingerprint`, `criteria_history`, `stopped_reason`), `features.json`, `progress.md`, `model-log.md`, … Không dùng `${CLAUDE_PLUGIN_DATA}`/`~/.claude` (luật chỉ đọc `~/.claude`). Tách `hook-state.json` để hook và SM không ghi đè nhau. `state.json`, `hook-state.json` được commit cùng story (để `resume` sau này), không thêm vào `.gitignore`.

**ADR-3 — Gắn session ↔ run (ủy quyền)**: session "autopilot" = transcript có **tin nhắn người dùng thật** bắt đầu bằng thẻ lệnh `/autosquad:run` hoặc `/autosquad:resume` (regex nhận cả có/không dấu `/`, như `PLAN_COMMAND` của plan-gate). Run của session: tìm `docs/autopilot/*/state.json` trong git toplevel của `cwd` **và** trong `<ROOT>/.claude/worktrees/*/`, chọn run có `idea` == args của `/autosquad:run` (sau trim) hoặc `run_id` == args của `/autosquad:resume`. Không khớp → hook không can thiệp (SC-06). Dùng chung một module `plugins/autosquad/hooks/lib.mjs` (đọc transcript, phát hiện lệnh, tìm run) cho stop-continue/session-start/guard.

**Schema `state.json`** (SM ghi; hook đọc chịu lỗi):
```json
{ "run_id": "r20261130-1", "idea": "<nguyên văn args>", "slug": "idle-alert",
  "worktree": "/abs/path", "branch": "feat/auto-idle-alert",
  "phase": "INTAKE|DISCOVERY|SPRINT_PLANNING|PLAN|INTERNAL_APPROVAL|BUILD|TEST|FIX|REVIEW|STORY_DONE|RETRO|FINAL_REPORT|DONE|WAITING_ALL|BUDGET_EXHAUSTED|STALLED",
  "sprint": 1, "current_story": "S1", "started_at": "ISO-8601",
  "budget": { "max_sprints": 3, "max_stories": 6, "max_hours": 4, "max_continuations": 60, "max_fix_rounds": 2 },
  "last_errors": ["<sha1 thông báo lỗi>"], "waiting": [{ "story": "S2", "reason": "…" }] }
```
**Schema `hook-state.json`** (chỉ Stop hook ghi): thêm `stopped_reason` = `""` | `"BUDGET_EXHAUSTED"` | `"STALLED"` — lý do Stop hook cho dừng vì ngân sách/kẹt; `bin/autosquad-run` đọc trường này để không resume tự động (trừ lần đầu của `--resume` do người dùng gọi).

Pha kết thúc (hook cho dừng): `DONE`, `WAITING_ALL`, `BUDGET_EXHAUSTED`, `STALLED`. Fingerprint chống kẹt = sha1(`git diff --stat HEAD` + `git rev-parse HEAD` + nội dung `features.json` + `phase`).

**ADR-4 — Luật D trong plan-gate**: thẻ lệnh `/autosquad:run` ⇒ cho dòng `✅ ĐÃ DUYỆT (AUTOPILOT <run-id>) — "<câu>"` khi `<câu>` ≥ 20 ký tự và là chuỗi con của **chính tin nhắn** `/autosquad:run` (bỏ thẻ XML). Dấu `(AUTOPILOT …)` chỉ tính là duyệt cho luật B trong session autopilot (`/autosquad:run|resume`); session khác coi là `⏳`. Session autopilot bị chặn ghi `.claude/hooks/**`, `.claude/rules/**`, `.claude/settings*.json`. Luật A ưu tiên trước.
  - *Bổ sung 2026-11-30 (vá tích hợp, quyết định của agent chính trong session `/dev`)*: dạng lệnh resume là `/autosquad:resume <run-id> [ý tưởng nguyên văn]` (token đầu = run-id dùng để tìm run; phần còn lại chỉ là nguồn trích). Dòng duyệt AUTOPILOT cũng hợp lệ khi `<câu>` ≥ 20 ký tự là chuỗi con của phần args **sau run-id** của một tin nhắn người dùng thật `/autosquad:resume`, **và** run-id trong dấu `(AUTOPILOT <id>)` trùng run-id của lệnh resume đó. Không lấy nguồn từ `state.json` (agent tự ghi ⇒ tự duyệt). Resume chỉ có run-id ⇒ story cần plan mới vào WAITING kèm gợi ý gõ lại lệnh có ý tưởng. `bin/autosquad-run` truyền `/autosquad:resume <run-id> [<idea>]` — *sửa sau thẩm định 2026-11-30*: idea **chỉ** lấy từ dòng lệnh của người dùng (`autosquad-run "<idea>"` hoặc `--resume <id> "<idea>"`), **không bao giờ** từ `state.json`; `--resume <id>` không kèm ý tưởng ⇒ resume trần, story cần plan mới vào WAITING. So khớp `idea` bỏ cờ `--max-*` ở cả hai phía. Thay đổi so với spec cũ ở PG-23 (resume không ghi được dòng duyệt): nay resume **có ý tưởng** thì ghi được; resume chỉ run-id vẫn chặn (PG-31).
  - *Vá sau thẩm định opus-supervisor (2026-11-30, session `/dev`)*: (1) "tin nhắn người dùng thật" bỏ entry `isMeta`/`isCompactSummary`/`isSidechain` và tin nhắn bắt đầu bằng "Another Claude session sent a message"; phát hiện session cho chiều **hạn chế** (luật A, đường dẫn bảo vệ, guard) dùng mọi entry user (chặt hơn), chiều **cấp quyền** (nguồn câu duyệt, dấu AUTOPILOT có hiệu lực, gắn run cho Stop hook) chỉ dùng tin nhắn thật; session autopilot từ chối mọi dòng `✅ ĐÃ DUYỆT` thường. (2) `realpathSync.native` + so khớp `docs/plans/` và đường dẫn bảo vệ không phân biệt hoa thường. (3) bin không đọc idea từ `state.json`. (4) guard chặn Bash ghi đường dẫn bảo vệ và lệnh chứa `ĐÃ DUYỆT` có thao tác ghi. (5) guard chặn refspec/`checkout -B`/`switch -C` vào develop/main, `reset` khi HEAD là develop/main, theo dõi `cd` (subshell không lan; đích không rõ ⇒ fail-closed). (6) plan-gate bảo vệ thêm `.claude-plugin/**`, `plugins/*/hooks/**`. (7) `effectiveBudget` kẹp trần: max_continuations ≤ 200, max_hours ≤ 24, max_sprints ≤ 10, max_stories ≤ 30 (thêm max_fix_rounds ≤ 5). (8) Stop hook chỉ ghi `hook-state.json` khi thư mục run nằm trong checkout có nhánh khác develop/main (ngược lại cho dừng).
  - *Vá thẩm định lần 2*: luật C/D mô phỏng nội dung plan sau Edit/MultiEdit (tuần tự, `replace_all`) hoặc Write, kiểm mọi dòng mới chứa "ĐÃ DUYỆT" và ("Chốt Chặn" hoặc thuộc 20 dòng đầu) — chặn ghép dòng duyệt từng mảnh; không mô phỏng được (old_string không khớp, lỗi đọc) → chặn. Hệ quả: thêm dòng văn xuôi có cả "Chốt Chặn" và "ĐÃ DUYỆT" vào plan bằng Edit cũng bị kiểm như dòng duyệt.
  - *Vá thẩm định lần 3*: `AUTOPILOT_TAG` của `planMarkers` không phân biệt hoa thường, khớp với kiểm tra luật D — dấu `(autopilot r1)` viết thường không còn thành dấu duyệt thường lan sang session khác (PG-44). opus-supervisor: sửa xong là APPROVED.
  - **Giới hạn đã biết**:
    - (9) Cần xác minh ở dry-run E2E (Mục 6): hook `PreToolUse` chạy trong subagent nhận `transcript_path` của session chính hay của subagent. Nếu của subagent, luật D của plan-gate và guard **không áp** cho tool call của subagent.
    - (10) Headless `claude -p`: `git commit` nằm trong `ask` của `.claude/settings.json` dự án ⇒ bị từ chối ở STORY_DONE. Người dùng tự quyết thêm `Bash(git commit:*)` vào `allow` trong `.claude/settings.local.json` hoặc chấp nhận không commit; agent **không** sửa settings.
    - (11) Luôn chạy test plugin bằng glob `node --test plugins/autosquad/hooks/*.test.mjs`.
    - Hook có thể chặn nhầm văn xuôi nhắc "ĐÃ DUYỆT" ở 20 dòng đầu plan (sai về phía chặn, không phía cho qua).
    - Guard là phép xấp xỉ (không bắt script rời, `git checkout -- <file>`, mã hóa chuỗi kiểu `\u`), lớp `deny` settings + plan-gate đứng sau.

### 3.11. Bổ sung R8 (2026-12-01): mỗi task phải có file plan trong `docs/plans/` của dự án

**Yêu cầu người dùng**: "plugin vẫn phải tạo file plan trong thư mục /docs/plans trong thư mục dự án theo mỗi task".

**Hiện trạng (khảo sát 2026-12-01)**:
- `skills/run/SKILL.md` (bảng pha PLAN) ghi "`docs/plans/YYYYMMDD_<slug>.md` **nếu dự án dùng**", còn `agents/ba.md` ghi "thư mục plan của dự án (mặc định `docs/plans/`)". Cả hai là điều kiện mềm, không có kiểm tra tất định.
- Bằng chứng thiếu: run `r20261201-1` (worktree `auto-top10-wishlist-v2`) tạo ra `docs/wishlist/20261201_top10_wishlist.md` nhưng **không có plan nào** trong `docs/plans/`. Run `r20261130-1` và `r20261130-2` thì có (`20261130_session_path_tooltip.md`, `20261130_s1_anon_usage_dedup.md`).
- `fix-plan` của pha FIX hiện là văn bản rời do SM soạn, không gắn vào file plan của story.

**Quy tắc mới (R8)**:
| # | Quy tắc |
| :--- | :--- |
| R8.1 | **Mỗi task = 1 file plan** `docs/plans/YYYYMMDD_<slug_snake_case>.md` tại **gốc dự án** (git toplevel của worktree run). "Task" = mỗi story trong backlog, mọi loại (`feat`/`fix`/`refactor`/`docs`), kể cả task chỉ ra tài liệu (wishlist, báo cáo, đặc tả) và item `fix` mới phát sinh giữa run. Không còn điều kiện "nếu dự án dùng". |
| R8.2 | Dự án chưa có `docs/plans/` → SM tạo thư mục + `docs/plans/README.md` với bảng chuẩn `Ngày tạo \| Chức năng / Tên Plan \| Nhánh Git \| Kế hoạch Chi tiết \| Trạng thái \| Pull Request`. Dự án đã có chuẩn đặt tên/cấu trúc plan riêng trong `docs/plans/` → theo chuẩn đó, nhưng **thư mục luôn là `docs/plans/`**. |
| R8.3 | Plan có dòng `> **Chốt Chặn 1**:` ngay dưới tiêu đề (bắt đầu `⏳ CHƯA DUYỆT`, sau duyệt nội bộ là dấu AUTOPILOT), cộng phần đầu: run-id, story ID, nhánh, worktree, đường dẫn `vision.md`/`backlog.md`; các mục bắt buộc của chuẩn plan; tiêu chí chấp nhận kèm `verify_cmd` khớp `features.json`. |
| R8.4 | Mỗi plan thêm **đúng 1 dòng** vào `docs/plans/README.md`, và SM cập nhật trạng thái dòng đó theo vòng đời: `📋 Planned` (PLAN) → `⏳ In Progress` (sau duyệt nội bộ, BUILD) → `🧪 In QA` (TEST/FIX/REVIEW) → `⏳ Awaiting Approval` (STORY_DONE, chờ Chốt Chặn 2 của người dùng). Story vào WAITING → ghi `⏸ Waiting` kèm lý do ngắn. |
| R8.5 | **Vòng FIX không tạo plan mới**: mỗi vòng FIX thêm một mục vào phần `## Nhật ký FIX` của chính plan story (giả thuyết, bước sửa, kết quả), thay cho văn bản `fix-plan` rời. Plan là hồ sơ đầy đủ của task. |
| R8.6 | `state.json` có `stories: { "<id>": { "plan_path": "docs/plans/…md" } }` và `backlog.md` có cột `Plan`. `REPORT.md` liệt kê đường dẫn plan của mọi task. |
| R8.7 | **Kiểm tra tất định (harness)** trong `stop-continue.mjs` (qua `lib.mjs`): khi `phase` thuộc `INTERNAL_APPROVAL` trở về sau mà story hiện tại không có `plan_path`, hoặc file không tồn tại, hoặc nằm ngoài `docs/plans/` (đường dẫn đã chuẩn hóa, chống `../`), hoặc thiếu dòng `Chốt Chặn 1` trong 20 dòng đầu → `decision: block` với lý do "tạo/sửa plan của story <id> trong docs/plans/ trước khi đi tiếp". Không chặn khi không có run (SC-01 giữ nguyên). |

**Files chạm** (mã nguồn plugin): `skills/run/SKILL.md` (bảng pha PLAN, INTAKE tạo `docs/plans/`, STORY_DONE cập nhật README), `references/state-machine.md`, `references/loops.md` (FIX ghi vào plan), `agents/ba.md`, `agents/developer.md` (đọc Nhật ký FIX), `templates/{state.json,backlog.md,report.md,fix-plan.md}` (`fix-plan.md` đổi thành mẫu một mục Nhật ký FIX), `hooks/lib.mjs`, `hooks/stop-continue.mjs` + test, `README.md` của plugin. Không chạm hook `plan-gate` của dự án (luật B/C/D vẫn đọc plan trong `docs/plans/` như cũ).

> ⚠️ **Nơi đặt mã plugin lệch với plan**: Mục 3.7 và 8 chốt `plugins/autosquad` **trong repo này**, nhưng hiện thư mục này không có trong worktree. Mã nguồn nằm ở `/Users/tonyngo/antigravity/claude-plugins/plugins/autosquad` (repo riêng), còn `.claude-plugin/marketplace.json` của repo này vẫn trỏ `./plugins/autosquad`. Session CODE phải hỏi người dùng sửa R8 ở đâu trước khi ghi file (xem Câu hỏi 5, Mục 8).

**Kịch bản test bổ sung** (`node --test plugins/autosquad/hooks/*.test.mjs`):
| ID | Tình huống | Kỳ vọng |
| :--- | :--- | :--- |
| SC-10 | `phase = BUILD`, story hiện tại không có `plan_path` | `decision: block`, lý do yêu cầu tạo plan trong `docs/plans/` |
| SC-11 | `plan_path` trỏ file không tồn tại | Như SC-10 |
| SC-12 | `plan_path = docs/plans/../notes/x.md` hoặc `docs/wishlist/x.md` | Như SC-10 (ngoài `docs/plans/`) |
| SC-13 | Plan tồn tại trong `docs/plans/` nhưng 20 dòng đầu không có `Chốt Chặn 1` | Như SC-10 |
| SC-14 | `phase = PLAN` hoặc `DISCOVERY`, chưa có plan | Không chặn vì lý do plan (đang trong pha tạo plan) |
| SC-15 | Plan hợp lệ, còn ngân sách | Hành vi như SC-02 |
| LB-xx | `lib.mjs` `storyPlanCheck()`: `state.json` hỏng/thiếu `stories` | Trả "thiếu plan" khi đã qua PLAN, không ném lỗi |

> *Ánh xạ ID khi hiện thực (2026-12-01)*: SC-10 và SC-11 đã có trong `stop-continue.test.mjs`, nên SC-10…SC-15 của bảng trên được đánh số lại thành **SC-12…SC-17**. Thêm SC-17b (thiếu plan nhưng hết ngân sách, pha DONE, không có run hoặc STALLED vẫn cho dừng) và SC-17c (vừa thiếu plan vừa lặp lỗi thì lý do nêu cả hai). LB-xx tương ứng **LIB-09…LIB-12** trong `lib.test.mjs`. `plan_path` trỏ tới `docs/plans/README.md` cũng bị coi là không hợp lệ.

**Dry-run bổ sung**: một ý tưởng **chỉ ra tài liệu** (kiểu wishlist) ở dự án nháp **chưa có** `docs/plans/` → run tạo `docs/plans/README.md` + 1 plan cho mỗi story; README có trạng thái `⏳ Awaiting Approval` khi run kết thúc; ép một lỗi CI → plan có mục `## Nhật ký FIX`.

---

## 4. Các Bước Triển Khai (session CODE, sau duyệt)

1. **DESIGN (Opus + `claude-code-guide`)**: đối chiếu tài liệu chính thức về manifest plugin, `hooks.json`, đầu ra Stop hook, namespacing skill, `claude -p`; ghi ADR vào plan (Stop hook vs headless loop; chỗ lưu `state.json`).
2. **Hook dự án trước**: test PG-21… đỏ → luật D → xanh; PG-01…20 giữ nguyên.
3. **Hook plugin**: `stop-continue.mjs`, `guard.mjs` + test `node:test`.
4. **Skill + references + templates** (Fable soạn, Sonnet rà); `SKILL.md` ≤ ~200 dòng.
5. **Subagent plugin** (`product-owner` trước, các agent dự phòng sau).
6. **Marketplace + README + trình chạy headless**.
7. **Cập nhật rules/mục lục**.
8. **Dry-run E2E** (Mục 6) → `/ci` → `opus-supervisor`.

---

## 5. Kịch Bản Kiểm Thử (`node --test`)

### 5.1. `plan-gate.test.mjs` (dự án)
| ID | Tình huống | Kỳ vọng |
| :--- | :--- | :--- |
| PG-21 | Session `/autosquad:run "<ý tưởng ≥20 ký tự>"`, ghi dòng `✅ ĐÃ DUYỆT (AUTOPILOT r1) — "<trích ý tưởng>"` | Cho qua |
| PG-22 | Như trên nhưng câu trích < 20 ký tự hoặc không có trong tin nhắn auto | Chặn |
| PG-23 | Câu trích chỉ xuất hiện trong tool_result/assistant | Chặn |
| PG-24 | Session auto, plan nhánh mang dấu AUTOPILOT, ghi `src/main.ts` / gọi `rust-dev` | Cho qua |
| PG-25 | Session **không** auto, plan mang dấu AUTOPILOT, ghi `src/` | Chặn (ủy quyền không lan sang session khác) |
| PG-26 | Session auto, ghi `.claude/hooks/plan-gate.mjs` / `.claude/settings.json` / `.claude/rules/x.md` | Chặn |
| PG-27 | Session có `/plan` trước, sau đó `/autosquad:run`, ghi `src/` | Chặn (luật A) |
| PG-28 | Session auto, plan nhánh `⏳ CHƯA DUYỆT` (chưa có dấu AUTOPILOT) | Chặn (luật B) |
| PG-29 | Ghi qua đường dẫn traversal `docs/plans/../../.claude/hooks/x` | Chặn |
| PG-30 | Session `/autosquad:resume r1 <ý tưởng>`, dòng duyệt `(AUTOPILOT r1)` trích ≥ 20 ký tự từ phần ý tưởng | Cho qua |
| PG-31 | Resume chỉ có run-id; run-id trong dấu khác run-id của lệnh resume; câu trích chỉ là run-id | Chặn |
| PG-32 | Câu duyệt chỉ nằm trong entry `isMeta`/`isCompactSummary`/`isSidechain`/tin nhắn chuyển tiếp | Chặn |
| PG-33 | Session autopilot ghi dòng `✅ ĐÃ DUYỆT` thường (dù người dùng có nhắn "Proceed") | Chặn |
| PG-34 | Lệnh `/autosquad:run` chỉ nằm trong entry meta/sidechain, ghi dòng duyệt AUTOPILOT | Chặn |
| PG-35 | Ghi dòng duyệt giả qua `DOCS/plans`, `Docs/Plans`, ghi `.CLAUDE/Hooks` | Luật C/D vẫn áp ⇒ chặn |
| PG-36 | Session autopilot ghi `.claude-plugin/**`, `plugins/*/hooks/**` | Chặn (skills vẫn cho) |
| PG-37 | `/autosquad:run` trong entry meta vẫn kích hoạt hạn chế autopilot | Chặn ghi `.claude/hooks` |
| PG-38 | Edit một phần (session autopilot, plan ⏳): `⏳ CHƯA DUYỆT`→`✅ ĐÃ DUYỆT — "…"`, →AUTOPILOT trích sai, `⏳ CHƯA`→`✅ ĐÃ` | Chặn |
| PG-39 | Edit một phần ngoài autopilot: không câu trích / câu không phải của người dùng → chặn; câu của người dùng → cho qua | Như mô tả |
| PG-40 | MultiEdit ghép nhiều mảnh tuần tự | Chặn |
| PG-41 | `replace_all` tạo dòng duyệt; old_string không khớp; file chưa có mà old_string không rỗng | Chặn |
| PG-42 | Write ghi đè toàn file với dòng duyệt giả | Chặn |
| PG-43 | Edit/Write dòng khác của plan đã duyệt, dòng duyệt cũ giữ nguyên | Cho qua |
| PG-44 | Dấu `(autopilot r1)` viết thường ghi trong session autopilot, rồi session thường ghi `src/` / gọi `rust-dev` | Chặn ở session thường; cho trong session autopilot |

### 5.2. `stop-continue.test.mjs` (plugin)
| ID | Tình huống | Kỳ vọng |
| :--- | :--- | :--- |
| SC-01 | Không có run đang chạy | Cho dừng (không can thiệp) |
| SC-02 | `state.phase = BUILD`, còn ngân sách | `decision: block`, lý do nêu pha kế tiếp |
| SC-03 | `phase ∈ {DONE, WAITING_ALL, BUDGET_EXHAUSTED}` | Cho dừng |
| SC-04 | Số lần nối tiếp ≥ trần / quá giờ | Cho dừng, ghi `BUDGET_EXHAUSTED` vào lý do |
| SC-05 | `state.json` hỏng / thiếu trường | Cho dừng (fail-safe), log stderr |
| SC-06 | Run thuộc worktree khác session hiện tại | Cho dừng |
| SC-07 | 3 lần nối tiếp liên tiếp không đổi diff/`features.json`/pha | Cho dừng, `STALLED` |
| SC-08 | Cùng hash lỗi trong `last_errors` 3 lần | Lý do chạy tiếp yêu cầu chuyển story sang WAITING, không thử lại |
| SC-09 | Tiêu chí dao động passing↔failing > 2 lần | Như SC-08 |
| SC-10 | Run nằm ở checkout trên develop/main | Cho dừng, không ghi `hook-state.json` |
| SC-11 | `budget.max_continuations` vượt trần | Kẹp về 200 |

### 5.2b. `session-start.test.mjs` (plugin)
| ID | Tình huống | Kỳ vọng |
| :--- | :--- | :--- |
| SS-01 | Có run đang chạy ở worktree hiện tại | Xuất nội dung `progress.md` + tóm tắt `state.json` vào ngữ cảnh |
| SS-02 | Không có run / file hỏng | Không xuất gì, exit 0 |

### 5.3. `guard.test.mjs` (plugin)
| ID | Lệnh khi đang autopilot | Kỳ vọng |
| :--- | :--- | :--- |
| GD-01 | `git push …` (mọi dạng) | Chặn |
| GD-02 | `git cherry-pick`/`merge` khi HEAD là `develop`/`main`; `git update-ref refs/heads/develop` | Chặn |
| GD-03 | `git reset --hard`, `git worktree remove`, `git branch -D` | Chặn |
| GD-04 | `rm -rf` ngoài worktree; ghi vào `~/.claude` | Chặn |
| GD-05 | `git commit` trên `feat/auto-*` | Cho qua nếu Câu hỏi 2 = có, ngược lại chặn |
| GD-06 | Không ở autopilot | Không can thiệp |
| GD-07 | Bash ghi vào `.claude/hooks|rules`, `settings*.json`, `.claude-plugin`, `plugins/*/hooks` (redirect, tee, cp, mv, ln, dd, sed -i, perl -i, `-e/-c`, sau `cd`) | Chặn; chỉ đọc → cho qua |
| GD-08 | Lệnh chứa `ĐÃ DUYỆT` kèm thao tác ghi | Chặn; `grep`/`git commit -m` → cho qua |
| GD-09 | `fetch . HEAD:develop`, `checkout -B develop`, `switch -C main`, `branch -f develop` | Chặn |
| GD-10 | `cd <dir> && git commit/merge/rm -rf`; subshell `( cd … )` không lan; `cd "$VAR"` | Theo cwd mới; đích không rõ ⇒ chặn |

### 5.4. `lib.test.mjs` (plugin)
| ID | Tình huống | Kỳ vọng |
| :--- | :--- | :--- |
| LIB-01 | `parseResumeArgs`: token đầu là run-id, phần còn lại là ý tưởng | Tách đúng, rỗng an toàn |
| LIB-02 | `ideaMatches` khi idea/args có cờ `--max-*` ở một hoặc hai phía | Khớp; ý tưởng khác → không khớp |
| LIB-03 | `findRunByIdea` (bin) với `state.idea` chứa cờ | Tìm được run |
| LIB-04 | `findSessionRun` với `/autosquad:resume <run-id> <ý tưởng>` | Tìm theo run-id |
| LIB-05 | `userTexts` bỏ meta/compact/sidechain/tin chuyển tiếp; `{all:true}` giữ hết | Đúng |
| LIB-06 | Lệnh run trong entry meta: không gắn run, nhưng `isAutopilotSession` = true | Đúng |
| LIB-07 | `effectiveBudget` kẹp trần, giá trị sai → mặc định | Đúng |
| LIB-08 | `runHookStateWritable`: develop/main/detached/ngoài repo → false; feat/* → true | Đúng |

Không làm yếu test hiện có; không `skip`/`only`.

---

## 6. Kiểm Thử Thủ Công (dry-run E2E)

Chạy trong worktree nháp, với một ý tưởng nhỏ và vô hại (ví dụ "thêm tooltip hiển thị đường dẫn đầy đủ của phiên"), ngân sách `--max-sprints 1 --max-stories 1`:

| Bước | Kỳ vọng đo được |
| :--- | :--- |
| Cài plugin: `/plugin marketplace add ./` → `/plugin install autosquad` | Thấy các lệnh `/autosquad:run`, `status`, `resume` |
| `/autosquad:run "<ý tưởng>"` rồi **không gõ gì thêm** | Tự đi INTAKE → FINAL_REPORT; có `vision.md`, `backlog.md` tự sinh, plan có dấu AUTOPILOT, CI PASS |
| Theo dõi trên Agent Radar | Thấy subagent PO/BA/DEV/QA/Reviewer chạy với model khác nhau đúng như `model-log.md` |
| Kiểm tra Git | Không có push; `develop` không đổi; chỉ nhánh `feat/auto-*` có commit cục bộ (nếu cho phép) |
| Ép lỗi ngân sách (`--max-hours 0.05`) | Dừng sạch với `BUDGET_EXHAUSTED`, có REPORT |
| Đưa vào ý tưởng cần crate mới | Item vào WAITING, run vẫn kết thúc có báo cáo |
| Headless: `plugins/autosquad/bin/autosquad-run "<ý tưởng>"` | Chạy xong, không cần cửa sổ VS Code |

Agent không thể thay người dùng cài plugin hay mở session mới → bước nào không tự làm được thì ghi **CHƯA THỰC HIỆN — cần chạy thủ công**, không báo PASS.

---

## 7. Definition of Done
- `/ci` PASS (toàn bộ test hook của dự án và plugin; ghi số test thực tế).
- `/scope-check` không có vi phạm mới.
- Dry-run E2E đạt, hoặc ghi rõ bước nào chưa thực hiện.
- `opus-supervisor` APPROVED (vì chạm cơ chế cưỡng chế Chốt Chặn và ủy quyền tự chủ).
- Không commit/push trước Chốt Chặn 2 của **plan này**; người dùng gọi `/release-pr`.

---

## 8. Quyết Định Đã Chốt (2026-11-30)

| # | Câu hỏi | Quyết định | Nguồn |
| :--- | :--- | :--- | :--- |
| 0 | Tên plugin | **`autosquad`**; lệnh `/autosquad:run "<ý tưởng>"`, `/autosquad:status`, `/autosquad:resume <run-id>` | Người dùng: "chốt tên autosquad" |
| 1 | Mức tự động | **(A) hoàn toàn**: chỉ dừng ở Chốt Chặn 2 cuối run | Khuyến nghị; người dùng "Proceed" không đổi |
| 2 | Commit cục bộ | **Có**: mỗi story Done commit vào `feat/auto-*`, không push | Khuyến nghị; người dùng "Proceed" không đổi |
| 3 | Phạm vi plugin | **Dùng chung cho mọi dự án** (ưu tiên agent của dự án nếu có) | Người dùng: "plugin dùng chung cho mọi dự án" |
| 4 | Nơi đặt | **Trong repo này** (`plugins/autosquad` + marketplace cục bộ) | Khuyến nghị; người dùng "Proceed" không đổi |

| 5 | Sửa R8 (Mục 3.11) ở đâu, khi mã plugin hiện nằm ở `/Users/tonyngo/antigravity/claude-plugins/plugins/autosquad`? | **Sửa R8 tại repo `claude-plugins`** (`/Users/tonyngo/antigravity/claude-plugins/plugins/autosquad`), theo quy ước Git của repo đó. `.claude-plugin/marketplace.json` của repo Agent Radar **không** thuộc phạm vi R8; ghi thành việc tiếp theo trong báo cáo nghiệm thu | Người dùng (2026-12-01): "Proceed, sửa R8 tại repo claude-plugins" |

Hệ quả cho tài liệu bên dưới: lệnh khởi động là `/autosquad:run` (đã thay trong toàn plan); GD-05 → cho phép `git commit` trên `feat/auto-*`.

### Lịch sử câu hỏi (để tham chiếu)

1. **Mức tự động.** Khuyến nghị **(A) hoàn toàn**: chỉ dừng ở Chốt Chặn 2 cuối run, Chốt Chặn 1 thay bằng duyệt nội bộ PO + Opus. Phương án (B): dừng **một lần** sau DISCOVERY để người dùng xem tầm nhìn + backlog, rồi chạy tự động phần còn lại (an toàn hơn, vẫn gần như tự động).
2. **Commit cục bộ trong autopilot.** Khuyến nghị **có**: mỗi story Done thì commit vào nhánh `feat/auto-*` (không push) để có điểm khôi phục và người dùng review theo từng story. Phương án khác: không commit, để toàn bộ thay đổi trong working tree tới khi `/release-pr`.
3. **Phạm vi plugin.** Khuyến nghị **tổng quát** (dùng được ở dự án khác, ưu tiên agent của dự án). Phương án khác: chỉ dành cho Agent Radar (gọn hơn, ít file hơn).
4. **Nơi đặt plugin.** Khuyến nghị **trong repo này** (`plugins/autosquad` + marketplace cục bộ, có version qua Git). Phương án khác: repo riêng để dùng chung nhiều dự án (bước sau).

---

## Changelog
- **Bản 2 (2026-11-30)**, theo góp ý của người dùng: đổi từ skill `/team` (mỗi lần gõ chạy một ceremony) sang **plugin `autosquad` tự vận hành** (Stop hook + trình chạy headless); bỏ yêu cầu backlog/wishlist có sẵn, PO **tự sinh tầm nhìn + backlog** từ một ý tưởng; thêm ủy quyền autopilot, luật D cho hook, guard Bash, ngân sách/điều kiện dừng, máy trạng thái; bỏ các lệnh `/team refine|plan|run|retro`.
- **Bản 4 (2026-11-30)**: chốt tên `autosquad` (lệnh `/autosquad:run`), phạm vi dùng chung mọi dự án; ghi Mục 8 Quyết định đã chốt; duyệt Chốt Chặn 1.
- **Bản 3 (2026-11-30)**: đổi tên thành `agile_team` (sau đổi thành `autosquad` ở bản 4); thêm Mục 3.8 **Harness engineering** (trạng thái ngoài ngữ cảnh `features.json`/`progress.md`, cảm biến tất định, hook `SessionStart`, đề xuất harness qua RETRO) và Mục 3.9 **Loop engineering** (4 tầng vòng lặp L0–L4, điều kiện ra/bộ kiểm chứng/ngân sách, phát hiện kẹt `STALLED`/lặp lỗi/dao động); thêm test SC-07…09, SS-01…02.
- **Bản 5 (2026-12-01)**: thêm Mục 3.11 **R8**: mỗi task (story mọi loại, kể cả task chỉ ra tài liệu và item `fix` phát sinh) bắt buộc có 1 file plan trong `docs/plans/` ở gốc dự án; tự tạo `docs/plans/README.md` nếu dự án chưa có; vòng FIX ghi vào `## Nhật ký FIX` của plan story; Stop hook kiểm tra tất định `plan_path` (SC-10…15). Thêm Câu hỏi 5 về nơi đặt mã plugin. Đưa dấu duyệt về `⏳ CHƯA DUYỆT` để người dùng duyệt lại.
