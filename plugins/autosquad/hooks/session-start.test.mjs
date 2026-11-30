// Test hợp đồng của hook `SessionStart` `session-start.mjs` (plugin autosquad), kịch bản SS-01, SS-02
// (docs/plans/20261130_agile_team_skill.md Mục 5.2b).
// Repo git giả trong tmpdir, HOME trỏ vào tmpdir — không chạm ~/.claude thật.
// Chạy: node --test plugins/autosquad/hooks/session-start.test.mjs

import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOK = fileURLToPath(new URL('./session-start.mjs', import.meta.url));

let tmp = '';
let seq = 0;

function freshRepo() {
  const repo = path.join(tmp, `repo${seq++}`);
  mkdirSync(repo);
  execFileSync('git', ['-C', repo, 'init', '-q']);
  execFileSync('git', ['-C', repo, 'symbolic-ref', 'HEAD', 'refs/heads/feat/auto-demo']);
  return repo;
}

function makeRun(repo, runId, state, progress) {
  const dir = path.join(repo, 'docs', 'autopilot', runId);
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    path.join(dir, 'state.json'),
    typeof state === 'string'
      ? state
      : JSON.stringify({ run_id: runId, idea: 'ý tưởng thử', phase: 'BUILD', sprint: 1, current_story: 'S1', ...state }),
  );
  if (progress !== undefined) writeFileSync(path.join(dir, 'progress.md'), progress);
  return dir;
}

function run({ cwd, source = 'startup', rawStdin }) {
  const r = spawnSync(process.execPath, [HOOK], {
    input: rawStdin ?? JSON.stringify({ session_id: 's', cwd, hook_event_name: 'SessionStart', source }),
    encoding: 'utf8',
    env: { ...process.env, HOME: path.join(tmp, 'home') },
  });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, out: r.stdout.trim() ? JSON.parse(r.stdout) : null };
}

before(() => {
  tmp = realpathSync(mkdtempSync(path.join(tmpdir(), 'autosquad-ss-')));
  mkdirSync(path.join(tmp, 'home'));
});
after(() => rmSync(tmp, { recursive: true, force: true }));

describe('session-start — nạp lại progress.md + state.json', () => {
  it('SS-01: có run đang chạy ở toplevel → additionalContext gồm progress.md + tóm tắt state.json', () => {
    const repo = freshRepo();
    makeRun(repo, 'r1', { phase: 'TEST', current_story: 'S3' }, '# Progress\n- S3: đang chạy CI\n');
    for (const source of ['startup', 'resume', 'clear', 'compact']) {
      const r = run({ cwd: repo, source });
      assert.equal(r.code, 0, source);
      assert.equal(r.out?.hookSpecificOutput?.hookEventName, 'SessionStart');
      const ctx = r.out.hookSpecificOutput.additionalContext;
      assert.match(ctx, /run_id: r1/);
      assert.match(ctx, /phase: TEST/);
      assert.match(ctx, /S3: đang chạy CI/);
      assert.match(ctx, /\/autosquad:resume r1/);
    }
  });

  it('SS-01: cwd ở thư mục con của repo vẫn tìm được run', () => {
    const repo = freshRepo();
    makeRun(repo, 'r1', {}, 'x');
    mkdirSync(path.join(repo, 'src'));
    assert.ok(run({ cwd: path.join(repo, 'src') }).out);
  });

  it('SS-01: progress.md dài bị cắt ≤ ~4000 ký tự (giữ phần cuối, mới nhất)', () => {
    const repo = freshRepo();
    const long = `ĐẦU-SỔ\n${'ư'.repeat(9000)}\nCUỐI-SỔ`;
    makeRun(repo, 'r1', {}, long);
    const ctx = run({ cwd: repo }).out.hookSpecificOutput.additionalContext;
    assert.match(ctx, /CUỐI-SỔ/);
    assert.doesNotMatch(ctx, /ĐẦU-SỔ/);
    assert.ok(Array.from(ctx).length < 5000, `độ dài ${Array.from(ctx).length}`);
  });

  it('SS-02: không có run / run đã kết thúc / state.json hỏng / ngoài repo / stdin hỏng → không xuất gì, exit 0', () => {
    const empty = freshRepo();
    assert.equal(run({ cwd: empty }).stdout, '');

    const done = freshRepo();
    makeRun(done, 'r1', { phase: 'DONE' }, 'x');
    assert.equal(run({ cwd: done }).stdout, '');

    const broken = freshRepo();
    makeRun(broken, 'r1', '{ hỏng', 'x');
    const r = run({ cwd: broken });
    assert.equal(r.code, 0);
    assert.equal(r.stdout, '');

    const outside = path.join(tmp, 'khong-phai-repo');
    mkdirSync(outside);
    assert.equal(run({ cwd: outside }).stdout, '');

    const bad = run({ rawStdin: '{{{' });
    assert.equal(bad.code, 0);
  });
});
