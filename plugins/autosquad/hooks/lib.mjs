// Thư viện dùng chung cho các hook của plugin `autosquad` (stop-continue, session-start, guard)
// và trình chạy headless `bin/autosquad-run`.
// Nguồn thiết kế: docs/plans/20261130_agile_team_skill.md Mục 3.10 (ADR-2, ADR-3, schema state.json).
//
// Nguyên tắc:
//   - Chỉ ĐỌC transcript và file trạng thái; module này không ghi file nào.
//   - Chịu lỗi: JSON hỏng / thiếu trường → trả null hoặc giá trị mặc định, không ném lỗi ra ngoài.
//   - Chỉ tin nhắn người dùng THẬT mới tính (bỏ tool_result, tin nhắn assistant, entry isMeta/isCompactSummary/
//     isSidechain, tin nhắn chuyển tiếp từ session khác). Riêng phát hiện session autopilot cho chiều HẠN CHẾ
//     (guard) dùng mọi entry user — chặt hơn, không cấp quyền gì.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';

/** Pha kết thúc: hook cho dừng, headless không resume nữa. */
export const TERMINAL_PHASES = new Set(['DONE', 'WAITING_ALL', 'BUDGET_EXHAUSTED', 'STALLED']);

/** Ngân sách mặc định (Mục 3.6 của plan). */
export const DEFAULT_BUDGET = Object.freeze({
  max_sprints: 3,
  max_stories: 6,
  max_hours: 4,
  max_continuations: 60,
  max_fix_rounds: 2,
});

/**
 * Trần trên của ngân sách (state.json do agent ghi ⇒ không tin giá trị tùy ý; giá trị vượt trần bị kẹp).
 * 200 lần nối tiếp ≈ vài chục story; 24 h = một ngày chạy; 10 sprint × 3 story ≈ 30 story.
 */
export const BUDGET_CAPS = Object.freeze({
  max_sprints: 10,
  max_stories: 30,
  max_hours: 24,
  max_continuations: 200,
  max_fix_rounds: 5,
});

const PROTECTED_BRANCHES = new Set(['develop', 'main']);
const FORWARDED_PREFIX = 'Another Claude session sent a message';

/** Tin nhắn lệnh: bắt đầu bằng thẻ lệnh của Claude Code, tên lệnh /autosquad:run|resume (có/không dấu `/`). */
const COMMAND_NAME = /<command-name>\s*\/?autosquad:(run|resume)\s*<\/command-name>/;
const COMMAND_ARGS = /<command-args>([\s\S]*?)<\/command-args>/;

/** Ghi log ra stderr (Claude Code hiển thị cho người dùng ở chế độ verbose; không ảnh hưởng quyết định). */
export function log(prefix, msg) {
  try {
    process.stderr.write(`${prefix}: ${msg}\n`);
  } catch {
    // stderr đóng thì thôi
  }
}

/** Đọc stdin của hook thành object; rỗng/hỏng → {}. */
export function readStdinJson() {
  try {
    const raw = readFileSync(0, 'utf8');
    const o = raw.trim() ? JSON.parse(raw) : {};
    return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  } catch {
    return {};
  }
}

/**
 * Đọc file JSON chịu lỗi.
 * @returns {{ok: true, value: any} | {ok: false, error: string}}
 */
export function readJsonResult(file) {
  try {
    if (!file || !existsSync(file)) return { ok: false, error: 'không tồn tại' };
    return { ok: true, value: JSON.parse(readFileSync(file, 'utf8')) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/** Đọc file JSON; lỗi → null. */
export function readJson(file) {
  const r = readJsonResult(file);
  return r.ok ? r.value : null;
}

/** Đọc file văn bản; lỗi → ''. */
export function readText(file) {
  try {
    return file && existsSync(file) ? readFileSync(file, 'utf8') : '';
  } catch {
    return '';
  }
}

/** Chạy git trong thư mục `dir`; lỗi → ''. Không bao giờ ném. */
export function git(dir, args) {
  try {
    return execFileSync('git', ['-C', dir, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 16 * 1024 * 1024,
    }).trim();
  } catch {
    return '';
  }
}

export function realOr(p) {
  try {
    return realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

/** Git toplevel của `dir` (realpath); ngoài repo → ''. */
export function gitToplevel(dir) {
  if (!dir || !existsSync(dir)) return '';
  const top = git(dir, ['rev-parse', '--show-toplevel']);
  return top ? realOr(top) : '';
}

/** ROOT = thư mục cha của git-common-dir tuyệt đối (checkout gốc, dù đang đứng trong worktree nào). */
export function gitRoot(dir) {
  if (!dir || !existsSync(dir)) return '';
  const common = git(dir, ['rev-parse', '--git-common-dir']);
  if (!common) return '';
  return realOr(path.dirname(path.resolve(dir, common)));
}

/** Nhánh hiện tại ở `dir` ('' khi detached / ngoài repo). */
export function currentBranch(dir) {
  return dir && existsSync(dir) ? git(dir, ['branch', '--show-current']) : '';
}

/**
 * Các tin nhắn người dùng (dạng chuỗi) từ transcript JSONL, bỏ tool_result.
 * Mặc định chỉ tin nhắn thật; `{ all: true }` giữ mọi entry user (phát hiện chặt cho chiều hạn chế).
 */
export function userTexts(transcriptPath, { all = false } = {}) {
  const raw = readText(transcriptPath);
  if (!raw) return [];
  const out = [];
  for (const line of raw.split('\n')) {
    if (!line.includes('"user"')) continue;
    let o;
    try {
      o = JSON.parse(line);
    } catch {
      continue;
    }
    if (o?.type !== 'user') continue;
    if (!all && (o.isMeta === true || o.isCompactSummary === true || o.isSidechain === true)) continue;
    const c = o.message?.content;
    let t = '';
    if (typeof c === 'string') t = c;
    else if (Array.isArray(c)) {
      t = c
        .filter((b) => b?.type === 'text' && typeof b.text === 'string')
        .map((b) => b.text)
        .join('\n');
    }
    if (!t) continue;
    if (!all && t.trimStart().startsWith(FORWARDED_PREFIX)) continue; // phòng hờ
    out.push(t);
  }
  return out;
}

/**
 * Phân tích một tin nhắn người dùng: có phải lệnh `/autosquad:run|resume` không.
 * Chỉ tính khi tin nhắn BẮT ĐẦU bằng thẻ lệnh (`<command-message>` / `<command-name>`), như PLAN_COMMAND của plan-gate.
 * @returns {{kind: 'run'|'resume', args: string} | null}
 */
export function parseCommand(text) {
  if (typeof text !== 'string') return null;
  if (!/^\s*<command-(?:message|name)>/.test(text)) return null;
  const m = COMMAND_NAME.exec(text);
  if (!m) return null;
  const args = COMMAND_ARGS.exec(text)?.[1] ?? '';
  return { kind: /** @type {'run'|'resume'} */ (m[1]), args: args.trim() };
}

/** Mọi lệnh autosquad trong transcript (mặc định chỉ tin nhắn thật), theo thứ tự thời gian. */
export function autosquadCommands(transcriptPath, { all = false } = {}) {
  const raw = readText(transcriptPath);
  if (!raw || !raw.includes('autosquad:')) return []; // đường tắt: không parse khi chắc chắn không có
  return userTexts(transcriptPath, { all }).map(parseCommand).filter(Boolean);
}

/**
 * Session có phải session autopilot không (ADR-3) — dùng cho chiều HẠN CHẾ (guard): tính cả entry meta/sidechain.
 * Chiều cấp quyền (gắn run, nguồn câu duyệt) dùng `autosquadCommands` mặc định (chỉ tin nhắn thật).
 */
export function isAutopilotSession(transcriptPath) {
  return autosquadCommands(transcriptPath, { all: true }).length > 0;
}

/** Chuẩn hoá ý tưởng để so khớp: bỏ khoảng trắng thừa, bỏ một lớp nháy bao ngoài. */
export function normalizeIdea(s) {
  let t = String(s ?? '').replace(/\s+/g, ' ').trim();
  const q = /^(["'“])([\s\S]*)(["'”])$/.exec(t);
  if (q) t = q[2].trim();
  return t;
}

/** Bỏ các cờ ngân sách `--max-xxx N` khỏi args (để so khớp với `idea` khi SM chỉ lưu phần ý tưởng). */
export function stripFlags(s) {
  return String(s ?? '')
    .replace(/(^|\s)--max-[a-z-]+(?:=|\s+)\S+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * `idea` trong state.json (SM lưu nguyên văn args đã trim, có thể kèm cờ `--max-*`) có khớp `args` không.
 * Bỏ cờ ở CẢ HAI phía để bin (tìm theo ý tưởng trần) và hook (so với args có cờ) cùng khớp.
 */
export function ideaMatches(stateIdea, args) {
  const a = normalizeIdea(stateIdea);
  if (!a) return false;
  const b = normalizeIdea(args);
  if (a === b) return true;
  const a2 = normalizeIdea(stripFlags(stateIdea));
  return !!a2 && a2 === normalizeIdea(stripFlags(args));
}

/**
 * Tách args của `/autosquad:resume <run-id> [ý tưởng nguyên văn]`: token đầu là run-id, phần còn lại (đã trim) là ý tưởng.
 * Ý tưởng chỉ dùng làm nguồn trích cho dòng duyệt AUTOPILOT (plan-gate luật D), không dùng để tìm run.
 * @returns {{runId: string, idea: string}}
 */
export function parseResumeArgs(args) {
  const m = /^(\S+)\s*([\s\S]*)$/.exec(String(args ?? '').trim());
  return m ? { runId: m[1], idea: m[2].trim() } : { runId: '', idea: '' };
}

/** Liệt kê file `docs/autopilot/<run>/state.json` trực tiếp dưới `base`. */
function stateFilesUnder(base) {
  const dir = path.join(base, 'docs', 'autopilot');
  const out = [];
  try {
    if (!existsSync(dir)) return out;
    for (const name of readdirSync(dir)) {
      const f = path.join(dir, name, 'state.json');
      if (existsSync(f)) out.push(f);
    }
  } catch {
    // thư mục không đọc được → bỏ qua
  }
  return out;
}

/**
 * Các file state.json ứng viên (ADR-3): toplevel của `cwd` + `<ROOT>/.claude/worktrees/<x>/`.
 * @param {string} cwd
 * @param {{includeWorktrees?: boolean}} [opts]
 */
export function candidateStateFiles(cwd, opts = {}) {
  const includeWorktrees = opts.includeWorktrees ?? true;
  const top = gitToplevel(cwd);
  const bases = [];
  if (top) bases.push(top);
  if (includeWorktrees) {
    const root = gitRoot(cwd);
    if (root) {
      bases.push(root);
      const wtDir = path.join(root, '.claude', 'worktrees');
      try {
        if (existsSync(wtDir)) {
          for (const name of readdirSync(wtDir)) {
            const p = path.join(wtDir, name);
            if (statSync(p).isDirectory()) bases.push(p);
          }
        }
      } catch {
        // bỏ qua
      }
    }
  }
  const seen = new Set();
  const out = [];
  for (const b of bases) {
    for (const f of stateFilesUnder(b)) {
      const key = realOr(f);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(key);
    }
  }
  return out;
}

/**
 * Nạp một run từ file state.json.
 * @returns {{stateFile: string, dir: string, state: any, error?: string}}
 */
export function loadRun(stateFile) {
  const r = readJsonResult(stateFile);
  const dir = path.dirname(stateFile);
  if (!r.ok) return { stateFile, dir, state: null, error: r.error };
  if (!r.value || typeof r.value !== 'object' || Array.isArray(r.value)) {
    return { stateFile, dir, state: null, error: 'state.json không phải object' };
  }
  return { stateFile, dir, state: r.value };
}

/** state.json đủ trường tối thiểu để hook làm việc. */
export function isValidState(state) {
  return (
    !!state &&
    typeof state === 'object' &&
    typeof state.run_id === 'string' &&
    state.run_id.length > 0 &&
    typeof state.phase === 'string' &&
    state.phase.length > 0
  );
}

/** Ngân sách hiệu lực: trộn budget của state với mặc định, chỉ nhận số dương hữu hạn, kẹp theo BUDGET_CAPS. */
export function effectiveBudget(state) {
  const b = state && typeof state.budget === 'object' && state.budget ? state.budget : {};
  const out = { ...DEFAULT_BUDGET };
  for (const k of Object.keys(DEFAULT_BUDGET)) {
    if (b[k] === null || b[k] === undefined || typeof b[k] === 'boolean') continue;
    const v = Number(b[k]);
    if (Number.isFinite(v) && v > 0) out[k] = Math.min(v, BUDGET_CAPS[k]);
  }
  return out;
}

/**
 * Stop hook chỉ được ghi `hook-state.json` khi thư mục run nằm trong một checkout có nhánh KHÁC develop/main
 * (không bẩn checkout gốc/hub). Detached, ngoài repo, develop/main → false (hook cho dừng, fail-safe).
 */
export function runHookStateWritable(run) {
  const top = run?.dir ? gitToplevel(run.dir) : '';
  if (!top) return false;
  const b = currentBranch(top);
  return !!b && !PROTECTED_BRANCHES.has(b);
}

/**
 * Tìm run của session hiện tại theo ADR-3.
 * Session phải có lệnh `/autosquad:run <idea>` (khớp `idea`) hoặc `/autosquad:resume <run-id> [ý tưởng]`
 * (token đầu khớp `run_id`; phần ý tưởng không dùng để tìm run).
 * Lệnh mới nhất được ưu tiên. Không khớp → null (hook không can thiệp).
 * @returns {{run: ReturnType<typeof loadRun> | null, command: {kind: string, args: string} | null, errors: string[]}}
 */
export function findSessionRun(transcriptPath, cwd) {
  const errors = [];
  const cmds = autosquadCommands(transcriptPath);
  if (!cmds.length) return { run: null, command: null, errors };
  const runs = candidateStateFiles(cwd).map(loadRun);
  for (const r of runs) if (r.error) errors.push(`${r.stateFile}: ${r.error}`);
  for (let i = cmds.length - 1; i >= 0; i--) {
    const cmd = cmds[i];
    if (!cmd.args) continue;
    const { runId } = parseResumeArgs(cmd.args);
    const hit = runs.find((r) => {
      if (!r.state) return false;
      if (cmd.kind === 'resume') return r.state.run_id === runId;
      return ideaMatches(r.state.idea, cmd.args);
    });
    if (hit) return { run: hit, command: cmd, errors };
  }
  return { run: null, command: cmds[cmds.length - 1], errors };
}

/** Tìm run theo ý tưởng (dùng cho bin/autosquad-run). Nhiều run khớp → run bắt đầu muộn nhất. */
export function findRunByIdea(cwd, idea) {
  const hits = candidateStateFiles(cwd)
    .map(loadRun)
    .filter((r) => r.state && ideaMatches(r.state.idea, idea));
  hits.sort((a, b) => String(b.state.started_at ?? '').localeCompare(String(a.state.started_at ?? '')));
  return hits[0] ?? null;
}

/** Tìm run theo run-id. */
export function findRunById(cwd, runId) {
  return candidateStateFiles(cwd)
    .map(loadRun)
    .find((r) => r.state && r.state.run_id === runId) ?? null;
}

/**
 * Run chưa kết thúc trong toplevel của `cwd` (cho SessionStart — lúc startup chưa có tin nhắn người dùng).
 * Nhiều run → run bắt đầu muộn nhất.
 */
export function findActiveRunInToplevel(cwd) {
  const runs = candidateStateFiles(cwd, { includeWorktrees: false })
    .map(loadRun)
    .filter((r) => isValidState(r.state) && !TERMINAL_PHASES.has(r.state.phase));
  runs.sort((a, b) => String(b.state.started_at ?? '').localeCompare(String(a.state.started_at ?? '')));
  return runs[0] ?? null;
}

/** Thư mục làm việc của run: `state.worktree` nếu tồn tại, ngược lại toplevel chứa state.json. */
export function runWorktree(run) {
  const w = run?.state?.worktree;
  if (typeof w === 'string' && w && existsSync(w)) return realOr(w);
  return gitToplevel(run.dir) || run.dir;
}

/**
 * Pha mà story hiện tại BẮT BUỘC đã có plan hợp lệ trong `docs/plans/` (R8.7): từ INTERNAL_APPROVAL trở về sau.
 * Không áp cho INTAKE/DISCOVERY/SPRINT_PLANNING/PLAN (đang trong quá trình tạo plan) và các pha kết thúc.
 * Cũng KHÔNG áp cho RETRO/FINAL_REPORT: lúc đó story cuối đã Done, `current_story` có thể rỗng hoặc trỏ story kế
 * chưa được lập plan (sprint mới) — chặn ở đây là chặn nhầm; plan của từng story đã được kiểm ở các pha BUILD…STORY_DONE.
 */
export const PLAN_REQUIRED_PHASES = new Set(['INTERNAL_APPROVAL', 'BUILD', 'TEST', 'FIX', 'REVIEW', 'STORY_DONE']);

/** Số dòng đầu của plan được tìm dòng `Chốt Chặn 1` (khớp plan-gate của dự án). */
const PLAN_HEADER_LINES = 20;

/**
 * Kiểm tra tất định R8.7: story hiện tại phải có plan hợp lệ.
 * Hợp lệ khi: `state.stories[current_story].plan_path` có mặt; file tồn tại (file thường); nằm trong `docs/plans/`
 * của git toplevel/worktree của run (đã chuẩn hóa `../`, giải symlink bằng realpath, so khớp không phân biệt hoa thường
 * như macOS); không phải README.md; 20 dòng đầu có `Chốt Chặn 1`.
 * Không bao giờ ném lỗi: state hỏng/thiếu `stories` → coi là thiếu plan (khi pha thuộc PLAN_REQUIRED_PHASES).
 * @param {string} runDir thư mục run (`docs/autopilot/<run-id>`)
 * @param {any} state nội dung state.json
 * @returns {{applies: boolean, ok: boolean, story: string, planPath: string, problem: string}}
 *   `applies` = false → pha chưa yêu cầu plan (ok = true, không có vấn đề).
 */
export function storyPlanCheck(runDir, state) {
  const phase = state && typeof state.phase === 'string' ? state.phase : '';
  const story = state && typeof state.current_story === 'string' ? state.current_story : '';
  const res = { applies: false, ok: true, story, planPath: '', problem: '' };
  if (!PLAN_REQUIRED_PHASES.has(phase)) return res;
  res.applies = true;
  const fail = (problem) => ({ ...res, ok: false, problem });
  try {
    if (!story) return fail('state.json chưa có current_story nên không xác định được plan');
    const stories = state.stories;
    const entry =
      stories && typeof stories === 'object' && !Array.isArray(stories) && Object.hasOwn(stories, story)
        ? stories[story]
        : null;
    const planPath = entry && typeof entry === 'object' && typeof entry.plan_path === 'string' ? entry.plan_path.trim() : '';
    if (!planPath) return fail(`state.json chưa có stories.${story}.plan_path`);
    res.planPath = planPath;

    const worktree = runWorktree({ dir: runDir, state });
    const base = gitToplevel(worktree) || worktree;
    const plansDir = realOr(path.join(base, 'docs', 'plans'));
    const abs = path.resolve(base, planPath); // chuẩn hóa `..`
    if (!existsSync(abs) || !statSync(abs).isFile()) return fail(`file plan không tồn tại (${planPath})`);
    const real = realpathSync(abs); // giải symlink: symlink trỏ ra ngoài docs/plans/ bị loại
    const prefix = `${plansDir.toLowerCase()}${path.sep}`;
    if (!real.toLowerCase().startsWith(prefix)) return fail(`plan nằm ngoài docs/plans/ (${planPath})`);
    if (path.basename(real).toLowerCase() === 'readme.md') return fail('plan không được là docs/plans/README.md (bảng tiến độ)');
    const head = readText(real).normalize('NFC').split('\n').slice(0, PLAN_HEADER_LINES).join('\n');
    if (!head.includes('Chốt Chặn 1')) return fail(`plan thiếu dòng "> **Chốt Chặn 1**:" trong ${PLAN_HEADER_LINES} dòng đầu (${planPath})`);
    return res;
  } catch (err) {
    return fail(`không kiểm tra được plan (${err instanceof Error ? err.message : String(err)})`);
  }
}

export function sha1(s) {
  return createHash('sha1').update(String(s)).digest('hex');
}
