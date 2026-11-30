#!/usr/bin/env node
// Hook `PreToolUse` (matcher Bash) của plugin autosquad: chặn lệnh nguy hiểm khi đang ở session autopilot.
// Thiết kế: docs/plans/20261130_agile_team_skill.md Mục 3.4, kịch bản GD-01…GD-06.
//
// Chỉ hoạt động trong session autopilot (transcript có tin nhắn người dùng thật bắt đầu bằng `/autosquad:run`
// hoặc `/autosquad:resume`, xem lib.mjs). Session thường → không can thiệp (GD-06).
//
// Từ chối: stdout `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny",
// "permissionDecisionReason":…}}`, exit 0. Cho qua: exit 0, không in gì.
//
// Lỗi nội bộ → CHO QUA nhưng log stderr (fail-open, giống plan-gate): guard là lớp bổ sung; lớp `deny` trong
// `.claude/settings.json` của dự án vẫn đứng sau. Fail-closed ở đây sẽ làm kẹt mọi lệnh Bash của run.
//
// Bộ phân tích lệnh là xấp xỉ có chủ đích (không phải trình thông dịch shell đầy đủ): tách theo `&&`, `||`,
// `;`, `|`, `&`, xuống dòng, `$( )`, backtick; hiểu nháy đơn/kép, `\`, heredoc, redirect, `bash -c "…"`.
// Theo dõi `cd`/`pushd` trong chuỗi lệnh (subshell `( )` / `$( )` không làm đổi cwd bên ngoài); `cd` tới đích
// không xác định (biến shell, `cd -`) ⇒ cwd "không rõ" ⇒ fail-closed cho rm -r đường dẫn tương đối và lệnh git
// phụ thuộc nhánh hiện tại.
//
// Đường dẫn được bảo vệ (GD-07): `.claude/hooks/**`, `.claude/rules/**`, `.claude/settings*.json`, `.claude-plugin/**`,
// `plugins/*/hooks/**` — chặn khi một thao tác ghi (redirect, tee, cp, mv, ln, dd of=, sed -i, perl -i, touch,
// truncate, rm, …) nhắm tới chúng, hoặc mã `python|node|perl|ruby -e/-c` nhắc tới chúng. Lệnh chứa `ĐÃ DUYỆT`
// kèm bất kỳ thao tác ghi nào → chặn (GD-08). Đây là phép xấp xỉ: không bắt được mọi cách ghi (vd. script file
// rời, `git checkout -- <file>`); lớp `deny` của settings và plan-gate (Edit/Write) vẫn đứng sau.

import { homedir } from 'node:os';
import path from 'node:path';
import { currentBranch, git, gitToplevel, isAutopilotSession, log, readStdinJson } from './lib.mjs';

const TAG = 'autosquad guard';
const PROTECTED_BRANCHES = new Set(['develop', 'main']);
const AUTOPILOT_BRANCH = /^feat\/auto-/;
const WRAPPERS = new Set(['sudo', 'command', 'builtin', 'env', 'time', 'nohup', 'exec', 'nice', 'xargs']);
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash']);
const GIT_OPTS_WITH_VALUE = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path', '--config-env']);
const SHORT_F_DESTRUCTIVE = new Set(['push', 'branch', 'clean', 'checkout', 'switch', 'worktree', 'tag', 'reset', 'update-ref']);
/** Đường dẫn được bảo vệ (so trên đường dẫn tuyệt đối đã resolve, hoặc chuỗi thô khi không resolve được; không phân biệt hoa thường). */
const PROTECTED_RE = /\.claude\/(?:hooks|rules)(?:\/|$)|\.claude\/settings[^/\s'"]*\.json|\.claude-plugin(?:\/|$|['"\s])|(?:^|[/'"\s=(])plugins\/[^/\s'"]+\/hooks(?:\/|$|['"\s])/i;
const APPROVAL_RE = /ĐÃ[\s\\'"]*DUYỆT/iu;
const INTERPRETERS = new Set(['python', 'python3', 'node', 'perl', 'ruby', 'deno', 'bun', 'osascript', 'php']);
const EVAL_FLAGS = new Set(['-e', '-c', '-E', '--eval', '-p', '--print', '-r']);
const PLAIN_WRITERS = new Set(['tee', 'touch', 'truncate', 'mkdir', 'rmdir', 'chmod', 'chown', 'rm', 'unlink', 'shred']);
const DEST_WRITERS = new Set(['cp', 'ln', 'install', 'rsync']);
const HARMLESS_SINKS = new Set(['/dev/null', '/dev/stdout', '/dev/stderr', '/dev/tty']);

/**
 * Tách chuỗi lệnh thành các đoạn lệnh đơn.
 * @param {string} cmd
 * @returns {{argv: string[], redirs: string[], depth: number}[]}
 */
export function parseShell(cmd) {
  const segs = [];
  let argv = [];
  let redirs = [];
  let cur = '';
  let has = false;
  let depth = 0; // độ sâu subshell `( )` / `$( )` — cd bên trong không ảnh hưởng bên ngoài
  /** @type {false | 'out' | 'in' | 'heredoc'} */
  let pending = false;
  const heredocs = [];

  const pushWord = () => {
    if (!has) return;
    if (pending === 'out') redirs.push(cur);
    else if (pending === 'heredoc') heredocs.push(cur);
    else if (pending !== 'in') argv.push(cur);
    pending = false;
    cur = '';
    has = false;
  };
  const endSeg = () => {
    pushWord();
    pending = false;
    if (argv.length || redirs.length) segs.push({ argv, redirs, depth });
    argv = [];
    redirs = [];
  };

  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (c === "'") {
      const j = cmd.indexOf("'", i + 1);
      const end = j < 0 ? cmd.length : j;
      cur += cmd.slice(i + 1, end);
      has = true;
      i = end;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      while (j < cmd.length && cmd[j] !== '"') {
        if (cmd[j] === '\\' && j + 1 < cmd.length) {
          cur += cmd[j + 1];
          j += 2;
          continue;
        }
        cur += cmd[j];
        j++;
      }
      has = true;
      i = j;
      continue;
    }
    if (c === '\\') {
      if (i + 1 < cmd.length) {
        if (cmd[i + 1] !== '\n') {
          cur += cmd[i + 1];
          has = true;
        }
        i++;
      }
      continue;
    }
    if (c === '\n') {
      endSeg();
      // Bỏ qua thân heredoc: tới dòng chỉ chứa delimiter.
      while (heredocs.length) {
        const delim = heredocs.shift();
        let k = i + 1;
        for (;;) {
          const nl = cmd.indexOf('\n', k);
          const line = cmd.slice(k, nl < 0 ? cmd.length : nl);
          if (line.trim() === delim || nl < 0) {
            i = nl < 0 ? cmd.length : nl;
            break;
          }
          k = nl + 1;
        }
      }
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r') {
      pushWord();
      continue;
    }
    if (c === '#' && !has) {
      // Comment tới hết dòng.
      const nl = cmd.indexOf('\n', i);
      i = (nl < 0 ? cmd.length : nl) - 1;
      continue;
    }
    if (c === '$' && cmd[i + 1] === '(') {
      endSeg();
      depth++;
      i++;
      continue;
    }
    if (c === '&' && cmd[i + 1] === '>') {
      pushWord();
      i += cmd[i + 2] === '>' ? 2 : 1;
      pending = 'out';
      continue;
    }
    if (c === ';' || c === '|' || c === '&' || c === '(' || c === ')' || c === '`' || c === '{' || c === '}') {
      if ((c === '{' || c === '}') && has) {
        cur += c; // `{` / `}` giữa từ (vd. ${HOME}) là ký tự thường
        continue;
      }
      endSeg();
      if (c === '(') depth++;
      else if (c === ')') depth = Math.max(0, depth - 1);
      continue;
    }
    if (c === '>' || c === '<') {
      if (has && /^\d+$/.test(cur)) {
        cur = '';
        has = false; // tiền tố fd (2>)
      } else pushWord();
      let j = i + 1;
      if (c === '<' && cmd[j] === '<') {
        j++;
        if (cmd[j] === '<') j++; // here-string <<<
        else {
          if (cmd[j] === '-') j++;
          i = j - 1;
          pending = 'heredoc';
          continue;
        }
        i = j - 1;
        pending = 'in';
        continue;
      }
      if (cmd[j] === '>' || cmd[j] === '|') j++;
      if (cmd[j] === '&') {
        // 2>&1, >&2: nhân bản fd, không có đích file
        j++;
        while (j < cmd.length && /[0-9-]/.test(cmd[j])) j++;
        i = j - 1;
        continue;
      }
      i = j - 1;
      pending = c === '>' ? 'out' : 'in';
      continue;
    }
    cur += c;
    has = true;
  }
  endSeg();
  return segs;
}

function home() {
  return process.env.HOME || homedir();
}

/** Mở rộng `~`, `$HOME`, `${HOME}`; trả null nếu còn biến chưa biết (không xác định được đích). */
function expand(p) {
  let s = String(p);
  if (s === '~' || s.startsWith('~/')) s = home() + s.slice(1);
  s = s.replace(/\$\{HOME\}|\$HOME(?![A-Za-z0-9_])/g, home());
  if (/\$/.test(s)) return null;
  return s;
}

/** Resolve `p` từ `cwd`; `cwd === null` (không rõ) chỉ resolve được đường dẫn tuyệt đối. Không xác định → null. */
function resolveFrom(cwd, p) {
  const e = expand(p);
  if (e === null) return null;
  if (cwd === null && !path.isAbsolute(e)) return null;
  return path.resolve(cwd ?? '/', e);
}

function inside(child, parent) {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function isClaudeDir(abs) {
  if (!abs) return false;
  const h = home();
  const dirs = [path.join(h, '.claude')];
  if (process.env.CLAUDE_CONFIG_DIR) dirs.push(path.resolve(process.env.CLAUDE_CONFIG_DIR));
  return dirs.some((d) => inside(abs, d));
}

/** Bỏ gán biến môi trường đầu lệnh và các lệnh bọc (sudo, env, …). */
function stripPrefix(argv) {
  let i = 0;
  while (i < argv.length) {
    const a = argv[i];
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(a)) {
      i++;
      continue;
    }
    if (WRAPPERS.has(path.basename(a))) {
      i++;
      // bỏ cờ của wrapper (vd. `env -i`, `sudo -u x` — xấp xỉ: bỏ các token bắt đầu bằng `-`)
      while (i < argv.length && argv[i].startsWith('-')) i++;
      continue;
    }
    break;
  }
  return argv.slice(i);
}

/**
 * Kiểm tra một đoạn lệnh git.
 * @param {string[]} args đối số sau `git`
 * @param {string} cwd
 * @param {Map<string,string>} simBranch nhánh giả lập sau `git checkout/switch` trước đó trong cùng lệnh
 */
function checkGit(args, cwd, simBranch) {
  /** @type {string | null} */
  let dir = cwd;
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) {
    const a = args[i];
    if (a === '-C' && i + 1 < args.length) {
      dir = resolveFrom(dir, args[i + 1]); // không resolve được → null (không rõ)
      i += 2;
      continue;
    }
    if (GIT_OPTS_WITH_VALUE.has(a)) {
      i += 2;
      continue;
    }
    i++;
  }
  const sub = args[i];
  const rest = args.slice(i + 1);
  if (!sub) return null;
  const branchOf = () => (dir === null ? null : (simBranch.get(dir) ?? currentBranch(dir)));
  const unknownDir = (what) =>
    `\`git ${what}\`: không xác định được thư mục làm việc (cd/-C tới biến shell) — bị cấm trong autopilot; dùng đường dẫn tuyệt đối.`;

  if (sub === 'push') return '`git push` bị cấm trong autopilot (chỉ commit cục bộ; người dùng tự `/release-pr`).';

  if (rest.some((a) => /^--force(?:-with-lease|-if-includes)?(?:=|$)/.test(a))) {
    return `\`git ${sub} --force\` bị cấm trong autopilot.`;
  }
  if (SHORT_F_DESTRUCTIVE.has(sub) && rest.some((a) => /^-[A-Za-z]*f[A-Za-z]*$/.test(a))) {
    return `\`git ${sub} -f\` bị cấm trong autopilot.`;
  }

  if (sub === 'fetch' || sub === 'pull') {
    // refspec có đích develop/main (`git fetch . HEAD:develop`, `origin x:refs/heads/main`) = ghi đè nhánh bảo vệ.
    if (rest.some((a) => !a.startsWith('-') && /^\+?[^:]*:(?:refs\/heads\/)?(?:develop|main)$/.test(a))) {
      return `\`git ${sub}\` với refspec đích develop/main bị cấm trong autopilot.`;
    }
    return null;
  }
  if (sub === 'checkout' || sub === 'switch') {
    // Chỉ coi là đổi nhánh khi tạo nhánh mới (-b/-c) hoặc đích là nhánh có thật (không phải `checkout <file>`).
    const target = rest.find((a) => !a.startsWith('-'));
    const creates = rest.some((a) => /^-[bBcC]$/.test(a) || a === '--force-create' || a === '--create');
    if (creates && target && PROTECTED_BRANCHES.has(target)) {
      return `\`git ${sub}\` tạo/ép nhánh \`${target}\` bị cấm trong autopilot.`;
    }
    if (dir !== null && target && !rest.includes('--') && (creates || git(dir, ['rev-parse', '--verify', '--quiet', `refs/heads/${target}`]))) {
      simBranch.set(dir, target);
    }
    return null;
  }
  if (sub === 'merge' || sub === 'cherry-pick' || sub === 'rebase' || sub === 'reset') {
    const b = branchOf();
    if (b === null) return unknownDir(sub);
    if (PROTECTED_BRANCHES.has(b)) return `\`git ${sub}\` khi HEAD là \`${b}\` bị cấm trong autopilot (gộp vào develop/main chỉ qua \`/release-pr\` của người dùng).`;
    if (sub === 'reset' && rest.includes('--hard')) return '`git reset --hard` bị cấm trong autopilot.';
    return null;
  }
  if (sub === 'update-ref') {
    if (rest.some((a) => /^(?:refs\/heads\/)?(?:develop|main)$/.test(a))) {
      return '`git update-ref` vào develop/main bị cấm trong autopilot.';
    }
    return null;
  }
  if (sub === 'worktree' && rest[0] === 'remove') return '`git worktree remove` bị cấm trong autopilot (chỉ người dùng dọn worktree).';
  if (sub === 'branch') {
    const hasD = rest.some((a) => /^-[A-Za-z]*D[A-Za-z]*$/.test(a));
    const delForce = rest.some((a) => a === '--delete' || /^-[A-Za-z]*d[A-Za-z]*$/.test(a)) && rest.includes('--force');
    if (hasD || delForce) return '`git branch -D` bị cấm trong autopilot.';
    if (rest.some((a) => /^(?:develop|main)$/.test(a)) && rest.some((a) => /^-[A-Za-z]*[mMcC]/.test(a))) {
      return '`git branch` ghi đè develop/main bị cấm trong autopilot.';
    }
    return null;
  }
  if (sub === 'commit') {
    const b = branchOf();
    if (b === null) return unknownDir(sub);
    if (!AUTOPILOT_BRANCH.test(b)) {
      return `\`git commit\` chỉ được phép trên nhánh \`feat/auto-*\` của run (HEAD hiện tại: \`${b || 'detached'}\`).`;
    }
    return null;
  }
  return null;
}

/** Kiểm tra `rm -r` có đích ra ngoài toplevel, và mọi `rm` chạm ~/.claude. */
function checkRm(args, cwd, top) {
  const opts = [];
  const paths = [];
  let endOpts = false;
  for (const a of args) {
    if (!endOpts && a === '--') {
      endOpts = true;
      continue;
    }
    if (!endOpts && a.startsWith('-') && a !== '-') opts.push(a);
    else paths.push(a);
  }
  const recursive = opts.some((o) => o === '--recursive' || /^-[A-Za-z]*[rR]/.test(o));
  for (const p of paths) {
    const abs = resolveFrom(cwd, p);
    if (abs === null) {
      if (recursive) return `\`rm -r ${p}\`: không xác định được đích (biến shell) — bị cấm trong autopilot.`;
      continue;
    }
    if (isClaudeDir(abs)) return `\`rm ${p}\`: cấm xóa trong ~/.claude (chỉ đọc).`;
    if (recursive && !inside(abs, top)) return `\`rm -r ${p}\` ra ngoài worktree (${top}) bị cấm trong autopilot.`;
    if (recursive && abs === top) return `\`rm -r ${p}\` xóa cả worktree bị cấm trong autopilot.`;
  }
  return null;
}

/**
 * Phân tích thao tác ghi của một đoạn lệnh.
 * @returns {{targets: string[], code: string[], writes: boolean}} targets = đối số đích (chuỗi thô),
 *   code = mã inline của trình thông dịch (-e/-c), writes = đoạn lệnh có thao tác ghi.
 */
function writeOps(argv, redirs) {
  const targets = redirs.filter((r) => !HARMLESS_SINKS.has(r));
  const code = [];
  const name = argv.length ? path.basename(argv[0]) : '';
  const args = argv.slice(1);
  const nonOpt = args.filter((a) => !a.startsWith('-'));
  let writes = targets.length > 0;
  if (PLAIN_WRITERS.has(name) || name === 'mv') {
    targets.push(...nonOpt);
    writes = true;
  } else if (DEST_WRITERS.has(name)) {
    const t = args.indexOf('-t');
    const dest = t >= 0 ? args[t + 1] : nonOpt[nonOpt.length - 1];
    if (dest) targets.push(dest);
    writes = true;
  } else if (name === 'dd') {
    targets.push(...args.filter((a) => a.startsWith('of=')).map((a) => a.slice(3)));
    writes = true;
  } else if (
    (name === 'sed' && args.some((a) => /^-[A-Za-z]*i/.test(a) || a.startsWith('--in-place'))) ||
    ((name === 'awk' || name === 'gawk') && args.includes('inplace'))
  ) {
    targets.push(...nonOpt);
    writes = true;
  }
  if (INTERPRETERS.has(name) || /^python3(?:\.\d+)?$/.test(name)) {
    for (let k = 0; k < args.length; k++) {
      const a = args[k];
      // perl -pi -e / -i.bak: sửa file tại chỗ
      if (name === 'perl' && /^-[A-Za-z]*i/.test(a)) {
        targets.push(...nonOpt);
        writes = true;
      }
      if ((EVAL_FLAGS.has(a) || /^-[A-Za-z]*[ec]$/.test(a)) && args[k + 1] !== undefined) {
        code.push(args[k + 1]);
        writes = true; // mã inline có thể ghi bất cứ đâu
      }
    }
  }
  return { targets, code, writes };
}

/** Kiểm tra đoạn lệnh ghi vào đường dẫn được bảo vệ (GD-07). */
function checkProtectedWrites(ops, cwd) {
  for (const t of ops.targets) {
    const abs = resolveFrom(cwd, t);
    if (PROTECTED_RE.test(abs ?? t)) return `Ghi vào \`${t}\` (hook/rules/settings/plugin hooks) bị cấm trong autopilot (Stop-on-Confirm).`;
  }
  for (const c of ops.code) {
    if (PROTECTED_RE.test(c)) return 'Mã inline (-e/-c) nhắc tới hook/rules/settings/plugin hooks bị cấm trong autopilot (Stop-on-Confirm).';
  }
  return null;
}

/** Các lệnh có thể ghi/xóa file: kiểm tra đích nằm trong ~/.claude. */
function checkClaudeWrites(argv, cwd) {
  const cmd = path.basename(argv[0]);
  const args = argv.slice(1).filter((a) => !a.startsWith('-'));
  const hit = (list) => list.find((p) => isClaudeDir(resolveFrom(cwd, p)));
  let bad;
  if (cmd === 'tee' || cmd === 'touch' || cmd === 'mkdir' || cmd === 'rmdir' || cmd === 'truncate' || cmd === 'chmod' || cmd === 'chown') {
    bad = hit(args);
  } else if (cmd === 'mv' || cmd === 'cp' || cmd === 'ln' || cmd === 'rsync' || cmd === 'install') {
    // Đích là đối số cuối, hoặc `-t <dir>`; với mv thì cả nguồn (di chuyển ra = xóa).
    const t = argv.indexOf('-t');
    const dest = t >= 0 ? argv[t + 1] : args[args.length - 1];
    bad = hit(dest ? [dest] : []) ?? (cmd === 'mv' ? hit(args) : undefined);
  } else if (cmd === 'sed' && argv.some((a) => /^-[A-Za-z]*i/.test(a) || a.startsWith('--in-place'))) {
    bad = hit(args);
  } else if (cmd === 'dd') {
    bad = hit(argv.filter((a) => a.startsWith('of=')).map((a) => a.slice(3)));
  }
  return bad ? `\`${cmd}\` ghi vào ~/.claude (${bad}) bị cấm (chỉ đọc ~/.claude).` : null;
}

/**
 * Phân tích một chuỗi lệnh; trả lý do từ chối đầu tiên hoặc null.
 * @param {string} command
 * @param {string} cwd
 * @param {number} [depth]
 */
export function checkCommand(command, cwd, depth = 0) {
  const top = gitToplevel(cwd) || path.resolve(cwd);
  const simBranch = new Map();
  const segs = parseShell(command);
  const prepared = segs.map((seg) => {
    const argv = stripPrefix(seg.argv);
    return { seg, argv, ops: writeOps(argv, seg.redirs) };
  });
  // GD-08: lệnh nhắc tới "ĐÃ DUYỆT" (cả thân heredoc, chuỗi nháy) kèm bất kỳ thao tác ghi nào → chặn.
  if (APPROVAL_RE.test(command.normalize('NFC')) && prepared.some((p) => p.ops.writes)) {
    return 'Lệnh Bash vừa chứa "ĐÃ DUYỆT" vừa ghi file bị cấm trong autopilot (dòng duyệt chỉ ghi bằng Edit/Write để plan-gate kiểm tra).';
  }
  /** cwd theo độ sâu subshell; null = không rõ. @type {(string|null)[]} */
  const cwdAt = [cwd];
  let curDepth = 0;
  for (const { seg, argv, ops } of prepared) {
    const d = seg.depth ?? 0;
    for (let k = curDepth + 1; k <= d; k++) cwdAt[k] = cwdAt[k - 1];
    curDepth = d;
    const here = cwdAt[d] ?? null;
    for (const r of seg.redirs) {
      if (isClaudeDir(resolveFrom(here, r))) return `Redirect ghi vào ~/.claude (${r}) bị cấm (chỉ đọc ~/.claude).`;
    }
    const pr = checkProtectedWrites(ops, here);
    if (pr) return pr;
    if (!argv.length) continue;
    const name = path.basename(argv[0]);
    if (name === 'cd' || name === 'pushd') {
      const target = argv.slice(1).find((a) => !a.startsWith('-') || a === '-');
      if (target === '-') cwdAt[d] = null;
      else cwdAt[d] = target === undefined ? home() : resolveFrom(here, target);
      continue;
    }
    if (SHELLS.has(name) && depth < 3) {
      const ci = argv.indexOf('-c');
      if (ci >= 0 && argv[ci + 1]) {
        const r = checkCommand(argv[ci + 1], here ?? cwd, depth + 1);
        if (r) return r;
      }
      continue;
    }
    if (name === 'eval' && depth < 3) {
      const r = checkCommand(argv.slice(1).join(' '), here ?? cwd, depth + 1);
      if (r) return r;
      continue;
    }
    let r = null;
    if (name === 'git') r = checkGit(argv.slice(1), here, simBranch);
    else if (name === 'rm') r = checkRm(argv.slice(1), here, top);
    else r = checkClaudeWrites(argv, here);
    if (r) return r;
  }
  return null;
}

function main() {
  const data = readStdinJson();
  if (data.tool_name !== undefined && data.tool_name !== 'Bash') return;
  const command = data.tool_input?.command;
  if (typeof command !== 'string' || !command.trim()) return;
  if (!isAutopilotSession(data.transcript_path)) return; // GD-06
  const cwd = typeof data.cwd === 'string' && data.cwd ? data.cwd : process.cwd();
  const reason = checkCommand(command, cwd);
  if (!reason) return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: `🛑 AUTOSQUAD GUARD: ${reason} Nếu thật sự cần, ghi vào state.json.waiting để người dùng xử lý ở Chốt Chặn 2.`,
      },
    }),
  );
}

// Chỉ chạy khi được gọi như hook (cho phép import parseShell/checkCommand trong test).
if (process.argv[1] && path.basename(process.argv[1]) === 'guard.mjs') {
  try {
    main();
  } catch (err) {
    // Fail-open có chủ đích (xem đầu file): cho qua, log stderr.
    log(TAG, `lỗi nội bộ, cho qua (${err instanceof Error ? err.message : String(err)})`);
  }
  process.exitCode = 0;
}
