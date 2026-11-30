// Test đơn vị cho `lib.mjs` (plugin autosquad): tách args resume, so khớp ý tưởng có cờ `--max-*`.
// Repo git giả trong tmpdir — không chạm ~/.claude thật.
// Chạy: node --test plugins/autosquad/hooks/lib.test.mjs

import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import {
  DEFAULT_BUDGET,
  autosquadCommands,
  effectiveBudget,
  findRunByIdea,
  findSessionRun,
  ideaMatches,
  isAutopilotSession,
  parseResumeArgs,
  runHookStateWritable,
  userTexts,
} from './lib.mjs';

const IDEA = 'thêm tooltip hiển thị đường dẫn đầy đủ của phiên';
let tmp = '';
let seq = 0;

function freshRepo() {
  const repo = path.join(tmp, `repo${seq++}`);
  mkdirSync(repo);
  execFileSync('git', ['-C', repo, 'init', '-q']);
  return repo;
}

function makeRun(base, runId, idea) {
  const dir = path.join(base, 'docs', 'autopilot', runId);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'state.json'), JSON.stringify({ run_id: runId, idea, phase: 'BUILD', started_at: '2026-11-30T00:00:00Z' }));
  return dir;
}

function transcript(lines) {
  const file = path.join(tmp, `t${seq++}.jsonl`);
  writeFileSync(file, lines.map((l) => JSON.stringify(l)).join('\n'));
  return file;
}
const cmd = (name, args) => ({
  type: 'user',
  message: {
    role: 'user',
    content: `<command-message>autosquad:${name}</command-message>\n<command-name>/autosquad:${name}</command-name>\n<command-args>${args}</command-args>`,
  },
});

before(() => {
  tmp = realpathSync(mkdtempSync(path.join(tmpdir(), 'autosquad-lib-')));
});
after(() => rmSync(tmp, { recursive: true, force: true }));

describe('lib — parseResumeArgs', () => {
  it('LIB-01: token đầu là run-id, phần còn lại là ý tưởng (đã trim, giữ nguyên văn)', () => {
    assert.deepEqual(parseResumeArgs('r1'), { runId: 'r1', idea: '' });
    assert.deepEqual(parseResumeArgs(`  r1   "${IDEA}"  `), { runId: 'r1', idea: `"${IDEA}"` });
    assert.deepEqual(parseResumeArgs(`r1\n${IDEA}`), { runId: 'r1', idea: IDEA });
    assert.deepEqual(parseResumeArgs(''), { runId: '', idea: '' });
    assert.deepEqual(parseResumeArgs(undefined), { runId: '', idea: '' });
  });
});

describe('lib — ideaMatches với cờ --max-*', () => {
  it('LIB-02: idea lưu nguyên văn args (có cờ) khớp ý tưởng trần và ngược lại', () => {
    const args = `"${IDEA}" --max-sprints 2 --max-continuations 30`;
    assert.equal(ideaMatches(args, args), true);
    assert.equal(ideaMatches(args, IDEA), true); // bin tìm theo ý tưởng trần
    assert.equal(ideaMatches(IDEA, args), true); // SM chỉ lưu phần ý tưởng
    assert.equal(ideaMatches(`--max-hours=3 ${IDEA}`, IDEA), true);
    assert.equal(ideaMatches(args, 'một ý tưởng khác hẳn'), false);
    assert.equal(ideaMatches('', IDEA), false);
  });

  it('LIB-03: findRunByIdea tìm được run khi state.idea chứa cờ --max-*', () => {
    const repo = freshRepo();
    makeRun(repo, 'r-flags', `${IDEA} --max-stories 4 --max-continuations 10`);
    assert.equal(findRunByIdea(repo, IDEA)?.state?.run_id, 'r-flags');
  });
});

describe('lib — findSessionRun với /autosquad:resume <run-id> <ý tưởng>', () => {
  it('LIB-04: resume kèm ý tưởng vẫn tìm run theo run-id (token đầu)', () => {
    const repo = freshRepo();
    makeRun(repo, 'r9', IDEA);
    makeRun(repo, 'r8', 'ý tưởng khác');
    const t = transcript([cmd('resume', `r9 ${IDEA}`)]);
    const r = findSessionRun(t, repo);
    assert.equal(r.run?.state?.run_id, 'r9');
    assert.equal(r.command?.kind, 'resume');
    assert.equal(findSessionRun(transcript([cmd('resume', 'r8')]), repo).run?.state?.run_id, 'r8');
  });
});

describe('lib — tin nhắn người dùng thật (bỏ meta/compact/sidechain)', () => {
  it('LIB-05: userTexts bỏ entry isMeta / isCompactSummary / isSidechain và tin nhắn chuyển tiếp từ session khác', () => {
    const t = transcript([
      { type: 'user', isMeta: true, message: { role: 'user', content: 'meta' } },
      { type: 'user', isCompactSummary: true, message: { role: 'user', content: 'tóm tắt' } },
      { type: 'user', isSidechain: true, message: { role: 'user', content: 'nhánh phụ' } },
      { type: 'user', message: { role: 'user', content: 'Another Claude session sent a message: Proceed' } },
      { type: 'user', isMeta: false, message: { role: 'user', content: 'thật' } },
    ]);
    assert.deepEqual(userTexts(t), ['thật']);
    assert.equal(userTexts(t, { all: true }).length, 5);
  });

  it('LIB-06: lệnh /autosquad:run trong entry isMeta không gắn session với run (chiều cấp quyền), nhưng vẫn là autopilot cho chiều hạn chế', () => {
    const repo = freshRepo();
    makeRun(repo, 'r-meta', IDEA);
    const t = transcript([{ ...cmd('run', IDEA), isMeta: true }]);
    assert.deepEqual(autosquadCommands(t), []);
    assert.equal(findSessionRun(t, repo).run, null);
    assert.equal(isAutopilotSession(t), true); // guard vẫn áp dụng (phát hiện chặt)
    const real = transcript([cmd('run', IDEA)]);
    assert.equal(findSessionRun(real, repo).run?.state?.run_id, 'r-meta');
  });
});

describe('lib — effectiveBudget kẹp trần', () => {
  it('LIB-07: kẹp max_continuations ≤ 200, max_hours ≤ 24, max_sprints ≤ 10, max_stories ≤ 30; giá trị sai → mặc định', () => {
    const b = effectiveBudget({ budget: { max_continuations: 100000, max_hours: 1e9, max_sprints: 999, max_stories: 1000 } });
    assert.equal(b.max_continuations, 200);
    assert.equal(b.max_hours, 24);
    assert.equal(b.max_sprints, 10);
    assert.equal(b.max_stories, 30);
    const d = effectiveBudget({ budget: { max_continuations: -1, max_hours: 'x', max_sprints: null, max_stories: Infinity } });
    assert.equal(d.max_continuations, DEFAULT_BUDGET.max_continuations);
    assert.equal(d.max_hours, DEFAULT_BUDGET.max_hours);
    assert.equal(d.max_sprints, DEFAULT_BUDGET.max_sprints);
    assert.equal(d.max_stories, DEFAULT_BUDGET.max_stories);
    assert.equal(effectiveBudget({ budget: { max_continuations: 30 } }).max_continuations, 30);
    assert.deepEqual(effectiveBudget(null), { ...DEFAULT_BUDGET });
  });
});

describe('lib — runHookStateWritable', () => {
  const gitc = (dir, ...args) =>
    execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@e.x', '-c', 'commit.gpgsign=false', ...args], { stdio: 'ignore' });

  it('LIB-08: chỉ ghi hook-state khi run nằm trong worktree có nhánh khác develop/main', () => {
    const repo = freshRepo();
    writeFileSync(path.join(repo, 'a.txt'), 'x');
    gitc(repo, 'add', 'a.txt');
    gitc(repo, 'commit', '-q', '-m', 'init');
    for (const b of ['develop', 'main']) {
      gitc(repo, 'checkout', '-q', '-B', b);
      const dir = makeRun(repo, `r-${b}`, IDEA);
      assert.equal(runHookStateWritable({ dir }), false, b);
    }
    gitc(repo, 'checkout', '-q', '-b', 'feat/auto-x');
    assert.equal(runHookStateWritable({ dir: makeRun(repo, 'r-feat', IDEA) }), true);
    gitc(repo, 'checkout', '-q', '--detach');
    assert.equal(runHookStateWritable({ dir: makeRun(repo, 'r-det', IDEA) }), false);
    // ngoài repo git → không ghi
    const outside = path.join(tmp, `nogit${seq++}`);
    mkdirSync(outside);
    assert.equal(runHookStateWritable({ dir: outside }), false);
  });
});
