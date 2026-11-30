// Test hợp đồng của hook `Stop` `stop-continue.mjs` (plugin autosquad), kịch bản SC-01…SC-09
// (docs/plans/20261130_agile_team_skill.md Mục 5.2).
// Chạy hook đúng như Claude Code: JSON qua stdin; chạy tiếp = stdout `{"decision":"block"}`, cho dừng = stdout rỗng.
// Repo git giả trong tmpdir, HOME trỏ vào tmpdir — không chạm ~/.claude thật.
// Chạy: node --test plugins/autosquad/hooks/stop-continue.test.mjs

import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOK = fileURLToPath(new URL('./stop-continue.mjs', import.meta.url));
const IDEA = 'thêm tooltip hiển thị đường dẫn đầy đủ của phiên';

let tmp = '';
let seq = 0;

const gitc = (dir, ...args) =>
  execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@e.x', '-c', 'commit.gpgsign=false', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();

/** Repo git mới có một commit (cần HEAD cho `git diff --stat HEAD`). */
function freshRepo(branch = 'feat/auto-demo') {
  const repo = path.join(tmp, `repo${seq++}`);
  mkdirSync(repo);
  gitc(repo, 'init', '-q');
  gitc(repo, 'symbolic-ref', 'HEAD', `refs/heads/${branch}`);
  writeFileSync(path.join(repo, 'a.txt'), 'một\n');
  gitc(repo, 'add', 'a.txt');
  gitc(repo, 'commit', '-q', '-m', 'init');
  return repo;
}

/** Tạo run trong `<base>/docs/autopilot/<runId>/`. */
function makeRun(base, runId, state, extra = {}) {
  const dir = path.join(base, 'docs', 'autopilot', runId);
  mkdirSync(dir, { recursive: true });
  const full = {
    run_id: runId,
    idea: IDEA,
    phase: 'BUILD',
    sprint: 1,
    current_story: 'S1',
    started_at: new Date().toISOString(),
    budget: { max_continuations: 60, max_hours: 4 },
    last_errors: [],
    ...state,
  };
  writeFileSync(path.join(dir, 'state.json'), typeof state === 'string' ? state : JSON.stringify(full));
  if (extra.features !== undefined) writeFileSync(path.join(dir, 'features.json'), JSON.stringify(extra.features));
  if (extra.hookState !== undefined) writeFileSync(path.join(dir, 'hook-state.json'), JSON.stringify(extra.hookState));
  writeFileSync(path.join(dir, 'progress.md'), '# Progress\n');
  return dir;
}

function transcript(lines) {
  const file = path.join(tmp, `t${seq++}.jsonl`);
  writeFileSync(file, lines.map((l) => JSON.stringify(l)).join('\n'));
  return file;
}
const userMsg = (text) => ({ type: 'user', message: { role: 'user', content: text } });
const runCmd = (args) =>
  userMsg(`<command-message>autosquad:run</command-message>\n<command-name>/autosquad:run</command-name>\n<command-args>${args}</command-args>`);
const resumeCmd = (id) =>
  userMsg(`<command-message>autosquad:resume</command-message>\n<command-name>/autosquad:resume</command-name>\n<command-args>${id}</command-args>`);

/** Chạy hook; trả {code, stdout, stderr, out(JSON hoặc null)}. */
function run({ cwd, transcriptPath, rawStdin }) {
  const payload =
    rawStdin ??
    JSON.stringify({ session_id: 's', transcript_path: transcriptPath, cwd, hook_event_name: 'Stop', stop_hook_active: false });
  const r = spawnSync(process.execPath, [HOOK], {
    input: payload,
    encoding: 'utf8',
    env: { ...process.env, HOME: path.join(tmp, 'home') },
  });
  let out = null;
  if (r.stdout.trim()) out = JSON.parse(r.stdout);
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, out };
}
const hookState = (dir) => JSON.parse(readFileSync(path.join(dir, 'hook-state.json'), 'utf8'));

before(() => {
  tmp = realpathSync(mkdtempSync(path.join(tmpdir(), 'autosquad-stop-')));
  mkdirSync(path.join(tmp, 'home'));
});
after(() => rmSync(tmp, { recursive: true, force: true }));

describe('stop-continue — nối vòng lặp run', () => {
  it('SC-01: không có run đang chạy → cho dừng, stdout rỗng', () => {
    const repo = freshRepo();
    const r = run({ cwd: repo, transcriptPath: transcript([runCmd(IDEA)]) });
    assert.equal(r.code, 0);
    assert.equal(r.stdout, '');
  });

  it('SC-02: phase BUILD, còn ngân sách → decision block, lý do nêu pha + bước kế + progress.md + resume', () => {
    const repo = freshRepo();
    const dir = makeRun(repo, 'r1', { phase: 'BUILD' });
    const r = run({ cwd: repo, transcriptPath: transcript([runCmd(IDEA)]) });
    assert.equal(r.code, 0);
    assert.equal(r.out?.decision, 'block');
    assert.match(r.out.reason, /BUILD/);
    assert.match(r.out.reason, /Bước kế tiếp/);
    assert.match(r.out.reason, /progress\.md/);
    assert.match(r.out.reason, /\/autosquad:resume r1/);
    assert.match(r.out.reason, /8 lần/);
    assert.equal(hookState(dir).continuations, 1);
  });

  it('SC-02b: /autosquad:resume <run-id> tìm được run trong <ROOT>/.claude/worktrees/* (ADR-3) → block', () => {
    const repo = freshRepo('develop');
    const wt = path.join(repo, '.claude', 'worktrees', 'auto-demo');
    gitc(repo, 'worktree', 'add', '-q', '-b', 'feat/auto-demo', wt);
    makeRun(wt, 'r-wt', { phase: 'TEST', worktree: wt });
    const r = run({ cwd: repo, transcriptPath: transcript([resumeCmd('r-wt')]) });
    assert.equal(r.out?.decision, 'block');
    assert.match(r.out.reason, /TEST/);
  });

  it('SC-02c: idea có nháy bao ngoài và cờ ngân sách vẫn khớp run', () => {
    const repo = freshRepo();
    makeRun(repo, 'r1', { phase: 'PLAN' });
    const r = run({ cwd: repo, transcriptPath: transcript([runCmd(`"${IDEA}" --max-sprints 1 --max-stories 1`)]) });
    assert.equal(r.out?.decision, 'block');
  });

  it('SC-03: phase kết thúc (DONE/WAITING_ALL/BUDGET_EXHAUSTED/STALLED) → cho dừng', () => {
    for (const phase of ['DONE', 'WAITING_ALL', 'BUDGET_EXHAUSTED', 'STALLED']) {
      const repo = freshRepo();
      makeRun(repo, 'r1', { phase });
      const r = run({ cwd: repo, transcriptPath: transcript([runCmd(IDEA)]) });
      assert.equal(r.code, 0, phase);
      assert.equal(r.stdout, '', phase);
    }
  });

  it('SC-04: số lần nối tiếp chạm trần → cho dừng, stderr nêu BUDGET_EXHAUSTED', () => {
    const repo = freshRepo();
    const dir = makeRun(repo, 'r1', { budget: { max_continuations: 2 } }, { hookState: { continuations: 2 } });
    const r = run({ cwd: repo, transcriptPath: transcript([runCmd(IDEA)]) });
    assert.equal(r.code, 0);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /BUDGET_EXHAUSTED/);
    assert.equal(hookState(dir).stopped_reason, 'BUDGET_EXHAUSTED');
  });

  it('SC-04: trần mặc định 60 khi budget thiếu', () => {
    const repo = freshRepo();
    makeRun(repo, 'r1', { budget: undefined }, { hookState: { continuations: 60 } });
    const r = run({ cwd: repo, transcriptPath: transcript([runCmd(IDEA)]) });
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /BUDGET_EXHAUSTED/);
  });

  it('SC-04: quá max_hours tính từ started_at → cho dừng, BUDGET_EXHAUSTED', () => {
    const repo = freshRepo();
    const started = new Date(Date.now() - 5 * 3_600_000).toISOString();
    makeRun(repo, 'r1', { started_at: started, budget: { max_hours: 4 } });
    const r = run({ cwd: repo, transcriptPath: transcript([runCmd(IDEA)]) });
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /BUDGET_EXHAUSTED/);
  });

  it('SC-05: state.json hỏng / thiếu phase / stdin hỏng → cho dừng (fail-safe), log stderr', () => {
    const repo = freshRepo();
    makeRun(repo, 'r1', '{ hỏng');
    let r = run({ cwd: repo, transcriptPath: transcript([runCmd(IDEA)]) });
    assert.equal(r.code, 0);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /hỏng/);

    const repo2 = freshRepo();
    makeRun(repo2, 'r2', { phase: undefined });
    r = run({ cwd: repo2, transcriptPath: transcript([runCmd(IDEA)]) });
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /thiếu run_id\/phase/);

    r = run({ rawStdin: 'không phải json' });
    assert.equal(r.code, 0);
    assert.equal(r.stdout, '');
  });

  it('SC-06: run không thuộc session hiện tại → cho dừng', () => {
    const repo = freshRepo();
    makeRun(repo, 'r1', { phase: 'BUILD' });
    // Session không phải autopilot.
    assert.equal(run({ cwd: repo, transcriptPath: transcript([userMsg('xin chào')]) }).stdout, '');
    // Session autopilot của một ý tưởng khác.
    assert.equal(run({ cwd: repo, transcriptPath: transcript([runCmd('một ý tưởng hoàn toàn khác')]) }).stdout, '');
    // Resume run-id khác.
    assert.equal(run({ cwd: repo, transcriptPath: transcript([resumeCmd('r-khac')]) }).stdout, '');
    // Lệnh chỉ xuất hiện trong tool_result / tin nhắn assistant → không tính.
    const fake = transcript([
      { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', content: runCmd(IDEA).message.content }] } },
      { type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: runCmd(IDEA).message.content }] } },
    ]);
    assert.equal(run({ cwd: repo, transcriptPath: fake }).stdout, '');
  });

  it('SC-07: 3 lần nối tiếp liên tiếp không đổi diff/features/phase → cho dừng STALLED; có thay đổi → chạy tiếp', () => {
    const repo = freshRepo();
    const dir = makeRun(repo, 'r1', { phase: 'BUILD' }, { features: [{ id: 'C1', status: 'failing' }] });
    // Commit cả state.json/hook-state.json: hook-state đổi mỗi lần hook chạy nhưng không được tính là tiến triển.
    writeFileSync(path.join(dir, 'hook-state.json'), '{}');
    gitc(repo, 'add', 'docs');
    gitc(repo, 'commit', '-q', '-m', 'run');
    const t = transcript([runCmd(IDEA)]);
    for (let i = 1; i <= 3; i++) assert.equal(run({ cwd: repo, transcriptPath: t }).out?.decision, 'block', `lần ${i}`);
    const r = run({ cwd: repo, transcriptPath: t });
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /STALLED/);
    assert.equal(hookState(dir).stopped_reason, 'STALLED');
    // Có tiến triển (diff đổi) → chạy tiếp, bộ đếm kẹt về 0.
    writeFileSync(path.join(repo, 'a.txt'), 'hai\n');
    assert.equal(run({ cwd: repo, transcriptPath: t }).out?.decision, 'block');
    assert.equal(hookState(dir).stall_count, 0);
    assert.equal(hookState(dir).stopped_reason, '');
  });

  it('SC-08: cùng hash lỗi ≥ 3 lần trong last_errors → block yêu cầu chuyển story sang WAITING', () => {
    const repo = freshRepo();
    makeRun(repo, 'r1', { phase: 'FIX', current_story: 'S2', last_errors: ['abc123', 'abc123', 'abc123'] });
    const r = run({ cwd: repo, transcriptPath: transcript([runCmd(IDEA)]) });
    assert.equal(r.out?.decision, 'block');
    assert.match(r.out.reason, /WAITING/);
    assert.match(r.out.reason, /S2/);
    assert.match(r.out.reason, /KHÔNG thử/);

    const repo2 = freshRepo();
    makeRun(repo2, 'r1', { phase: 'FIX', last_errors: ['abc123', 'def456', 'abc123'] });
    const r2 = run({ cwd: repo2, transcriptPath: transcript([runCmd(IDEA)]) });
    assert.equal(r2.out?.decision, 'block');
    assert.doesNotMatch(r2.out.reason, /KHÔNG thử/);
  });

  it('SC-09: tiêu chí dao động passing→failing > 2 lần → block yêu cầu WAITING', () => {
    const repo = freshRepo();
    const dir = makeRun(repo, 'r1', { phase: 'FIX' }, { features: [{ id: 'C1', status: 'passing' }] });
    const t = transcript([runCmd(IDEA)]);
    const setStatus = (status) =>
      writeFileSync(path.join(dir, 'features.json'), JSON.stringify({ features: [{ id: 'C1', status }] }));
    const reasons = [];
    for (const s of ['passing', 'failing', 'passing', 'failing', 'passing', 'failing']) {
      setStatus(s);
      const r = run({ cwd: repo, transcriptPath: t });
      assert.equal(r.out?.decision, 'block');
      reasons.push(r.out.reason);
    }
    // Lần đảo thứ 1, 2 (vị trí 1, 3) chưa vượt ngưỡng; lần thứ 3 (vị trí 5) vượt.
    assert.doesNotMatch(reasons[3], /KHÔNG thử/);
    assert.match(reasons[5], /WAITING/);
    assert.match(reasons[5], /C1/);
    assert.equal(hookState(dir).criteria_history.C1.regressions, 3);
  });

  it('SC-10: run nằm ở checkout trên develop/main (hoặc detached) → cho dừng, KHÔNG ghi hook-state.json (fail-safe)', () => {
    for (const b of ['develop', 'main']) {
      const repo = freshRepo(b);
      const dir = makeRun(repo, 'r1', { phase: 'BUILD' });
      const r = run({ cwd: repo, transcriptPath: transcript([runCmd(IDEA)]) });
      assert.equal(r.code, 0, b);
      assert.equal(r.stdout, '', b);
      assert.match(r.stderr, /develop\/main|hook-state/, b);
      assert.equal(existsSync(path.join(dir, 'hook-state.json')), false, b);
    }
  });

  it('SC-11: budget trong state.json vượt trần (max_continuations 100000) → kẹp về 200', () => {
    const repo = freshRepo();
    makeRun(repo, 'r1', { budget: { max_continuations: 100000 } }, { hookState: { continuations: 200 } });
    const r = run({ cwd: repo, transcriptPath: transcript([runCmd(IDEA)]) });
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /BUDGET_EXHAUSTED/);
  });
});
