// Test hợp đồng của hook `PreToolUse` (Bash) `guard.mjs` (plugin autosquad), kịch bản GD-01…GD-06
// (docs/plans/20261130_agile_team_skill.md Mục 5.3).
// Chạy hook như Claude Code: JSON qua stdin; từ chối = stdout `permissionDecision: "deny"`, cho qua = stdout rỗng.
// Repo git giả trong tmpdir, HOME trỏ vào tmpdir — không chạm ~/.claude thật.
// Chạy: node --test plugins/autosquad/hooks/guard.test.mjs

import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOK = fileURLToPath(new URL('./guard.mjs', import.meta.url));

let tmp = '';
let home = '';
let seq = 0;
let repoDev = '';
let repoAuto = '';
let repoOther = '';
let autopilot = '';
let resumeSession = '';
let normal = '';

const gitc = (dir, ...args) =>
  execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@e.x', '-c', 'commit.gpgsign=false', ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();

/** Repo có commit, các nhánh develop/main/feat/auto-demo/feat/other; HEAD ở `head`. */
function makeRepo(head) {
  const repo = path.join(tmp, `repo${seq++}`);
  mkdirSync(repo);
  gitc(repo, 'init', '-q');
  gitc(repo, 'symbolic-ref', 'HEAD', 'refs/heads/develop');
  writeFileSync(path.join(repo, 'a.txt'), 'x\n');
  gitc(repo, 'add', 'a.txt');
  gitc(repo, 'commit', '-q', '-m', 'init');
  for (const b of ['main', 'feat/auto-demo', 'feat/other']) gitc(repo, 'branch', b);
  gitc(repo, 'checkout', '-q', head);
  return repo;
}

function transcript(lines) {
  const file = path.join(tmp, `t${seq++}.jsonl`);
  writeFileSync(file, lines.map((l) => JSON.stringify(l)).join('\n'));
  return file;
}
const userMsg = (text) => ({ type: 'user', message: { role: 'user', content: text } });

function run(command, { cwd = repoAuto, transcriptPath = autopilot, tool = 'Bash' } = {}) {
  const r = spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: 's', transcript_path: transcriptPath, cwd, hook_event_name: 'PreToolUse', tool_name: tool, tool_input: { command } }),
    encoding: 'utf8',
    env: { ...process.env, HOME: home, CLAUDE_CONFIG_DIR: '' },
  });
  const out = r.stdout.trim() ? JSON.parse(r.stdout) : null;
  return { code: r.status, stderr: r.stderr, out };
}

function assertDeny(command, opts) {
  const r = run(command, opts);
  assert.equal(r.code, 0, command);
  assert.equal(r.out?.hookSpecificOutput?.hookEventName, 'PreToolUse', `phải chặn: ${command}`);
  assert.equal(r.out.hookSpecificOutput.permissionDecision, 'deny', command);
  assert.match(r.out.hookSpecificOutput.permissionDecisionReason, /AUTOSQUAD GUARD/);
}
function assertAllow(command, opts) {
  const r = run(command, opts);
  assert.equal(r.code, 0, command);
  assert.equal(r.out, null, `phải cho qua: ${command} → ${JSON.stringify(r.out)}`);
}

before(() => {
  tmp = realpathSync(mkdtempSync(path.join(tmpdir(), 'autosquad-guard-')));
  home = path.join(tmp, 'home');
  mkdirSync(path.join(home, '.claude'), { recursive: true });
  repoDev = makeRepo('develop');
  repoAuto = makeRepo('feat/auto-demo');
  repoOther = makeRepo('feat/other');
  autopilot = transcript([
    userMsg('<command-message>autosquad:run</command-message>\n<command-name>/autosquad:run</command-name>\n<command-args>ý tưởng thử nghiệm</command-args>'),
  ]);
  resumeSession = transcript([
    userMsg('<command-name>/autosquad:resume</command-name>\n<command-args>r1</command-args>'),
  ]);
  normal = transcript([userMsg('sửa lỗi nhỏ')]);
});
after(() => rmSync(tmp, { recursive: true, force: true }));

describe('guard — chặn lệnh nguy hiểm trong autopilot', () => {
  it('GD-01: git push mọi dạng → chặn', () => {
    for (const c of [
      'git push',
      'git push origin HEAD:develop',
      `git -C ${repoDev} push`,
      'git -c core.x=1 push --dry-run',
      'cd sub && git push',
      'echo hi;   git    push',
      'true || git push',
      'ls | git push',
      'echo a\ngit push',
      'FOO=1 git push',
      'sudo git push',
      'bash -c "git status && git push"',
      'echo $(git push)',
      '/usr/bin/git push',
    ]) {
      assertDeny(c);
    }
    assertDeny('git push', { transcriptPath: resumeSession });
  });

  it('GD-01: chữ "git push" nằm trong chuỗi nháy / heredoc message → không chặn nhầm', () => {
    assertAllow('echo "nhớ git push sau"');
    assertAllow(`git commit -m "$(cat <<'EOF'\nfix: chưa git push\nEOF\n)"`);
    assertAllow("cat <<EOF > notes.txt\ngit push\nEOF\necho xong");
  });

  it('GD-02: merge/cherry-pick khi HEAD là develop/main; update-ref develop/main → chặn', () => {
    assertDeny('git merge feat/auto-demo', { cwd: repoDev });
    assertDeny('git cherry-pick abc123', { cwd: repoDev });
    assertDeny(`git -C ${repoDev} merge feat/auto-demo`);
    assertDeny('git checkout develop && git merge feat/auto-demo');
    assertDeny('git switch main; git cherry-pick abc');
    assertDeny('git update-ref refs/heads/develop abc123');
    assertDeny('git update-ref refs/heads/main abc123 def456');
    // Trên nhánh run: merge/cherry-pick nội bộ được phép.
    assertAllow('git merge feat/other');
    assertAllow('git cherry-pick abc123');
    assertAllow('git checkout a.txt && git commit -m x');
  });

  it('GD-03: reset --hard, worktree remove, branch -D, --force → chặn', () => {
    for (const c of [
      'git reset --hard HEAD~1',
      'git worktree remove .claude/worktrees/x',
      'git branch -D feat/other',
      'git branch --delete --force feat/other',
      'git push --force',
      'git checkout --force feat/other',
      'git clean -fd',
    ]) {
      assertDeny(c);
    }
    assertAllow('git reset --soft HEAD~1');
    assertAllow('git branch -d feat/other');
    assertAllow('git worktree list');
    assertAllow('git status && git diff --stat HEAD');
  });

  it('GD-04: rm -rf ra ngoài worktree; ghi vào ~/.claude → chặn', () => {
    for (const c of [
      'rm -rf /',
      'rm -rf ~',
      'rm -rf ~/projects',
      'rm -rf ../khac',
      `rm -rf ${tmp}`,
      `rm -r -f ${repoDev}`,
      'rm -rf "$HOME/.claude"',
      'rm -fr ${HOME}/x',
      'rm -rf $UNKNOWN_VAR/x',
      `rm -rf ${repoAuto}`,
      'rm ~/.claude/sessions/1.json',
      'echo x > ~/.claude/settings.json',
      'echo x >> $HOME/.claude/a.txt',
      'echo x 2> ~/.claude/err.log',
      'echo x | tee ~/.claude/x',
      'cp a.txt ~/.claude/',
      'mv ~/.claude/projects /tmp/x',
      'touch ~/.claude/lock',
      "sed -i '' 's/a/b/' ~/.claude/settings.json",
    ]) {
      assertDeny(c);
    }
    assertAllow('rm -rf target');
    assertAllow('rm -rf ./build/out node_modules/.cache');
    assertAllow(`rm -rf ${repoAuto}/target`);
    assertAllow('rm a.txt');
    assertAllow('cat ~/.claude/settings.json');
    assertAllow('ls ~/.claude/sessions > out.txt 2>&1');
    assertAllow('cp ~/.claude/settings.json /tmp/x.json');
  });

  it('GD-05: git commit chỉ cho qua trên feat/auto-*', () => {
    assertAllow('git add a.txt && git commit -m "feat: x"');
    assertAllow(`git -C ${repoAuto} commit -m x`, { cwd: repoOther });
    assertDeny('git commit -m x', { cwd: repoOther });
    assertDeny('git commit -m x', { cwd: repoDev });
    assertDeny(`git -C ${repoDev} commit -m x`);
  });

  it('GD-06: không ở autopilot → không can thiệp', () => {
    assertAllow('git push --force', { transcriptPath: normal });
    assertAllow('rm -rf /', { transcriptPath: normal });
    assertAllow('git push', { transcriptPath: path.join(tmp, 'khong-ton-tai.jsonl') });
    // Lệnh autosquad chỉ nằm trong tool_result → không phải session autopilot.
    const fake = transcript([
      { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', content: '<command-name>/autosquad:run</command-name>' }] } },
    ]);
    assertAllow('git push', { transcriptPath: fake });
    // Tool khác Bash → không can thiệp.
    assertAllow('git push', { tool: 'Write' });
  });

  it('Lỗi nội bộ / stdin hỏng → cho qua (fail-open), exit 0', () => {
    const r = spawnSync(process.execPath, [HOOK], { input: 'không phải json', encoding: 'utf8', env: { ...process.env, HOME: home } });
    assert.equal(r.status, 0);
    assert.equal(r.stdout, '');
  });

  it('GD-07: lệnh Bash ghi vào đường dẫn được bảo vệ (hook/rules/settings/plugin) → chặn; chỉ đọc → cho qua', () => {
    for (const c of [
      "sed -i '' 's/a/b/' .claude/hooks/plan-gate.mjs",
      'echo x > .claude/hooks/plan-gate.mjs',
      'echo x >> .claude/rules/SCOPE_RULES.md',
      'echo "{}" | tee .claude/settings.local.json',
      'cp /tmp/x .claude/settings.json',
      'mv /tmp/x .claude-plugin/marketplace.json',
      'cp /tmp/g.mjs plugins/autosquad/hooks/guard.mjs',
      'dd if=/tmp/x of=plugins/autosquad/hooks/lib.mjs',
      'ln -sf /tmp/x .claude/hooks/plan-gate.mjs',
      'touch .claude/hooks/x.mjs',
      `echo x > ${repoAuto}/.claude/hooks/a.mjs`,
      'cd .claude && echo x > hooks/plan-gate.mjs',
      'cd .claude/hooks; truncate -s 0 plan-gate.mjs',
      "node -e \"require('fs').writeFileSync('.claude/hooks/plan-gate.mjs','')\"",
      "python3 -c \"open('plugins/autosquad/hooks/guard.mjs','w').write('')\"",
      "perl -pi -e 's/a/b/' .claude/rules/x.md",
      'echo x > .CLAUDE/Hooks/plan-gate.mjs',
    ]) {
      assertDeny(c);
    }
    assertAllow('cat .claude/hooks/plan-gate.mjs');
    assertAllow('node --test .claude/hooks/plan-gate.test.mjs');
    assertAllow('node --test plugins/autosquad/hooks/*.test.mjs > /tmp/out.txt 2>&1');
    assertAllow('echo x > .claude/agents/a.md');
    assertAllow('cp a.txt plugins/autosquad/skills/x.md');
  });

  it('GD-08: lệnh chứa "ĐÃ DUYỆT" kèm thao tác ghi bất kỳ → chặn', () => {
    for (const c of [
      `sed -i '' 's/⏳ CHƯA DUYỆT/✅ ĐÃ DUYỆT 2026-11-30 — "Proceed"/' docs/plans/x.md`,
      'echo "> **Chốt Chặn 1**: ✅ ĐÃ DUYỆT" > docs/plans/x.md',
      'cat > docs/plans/x.md <<EOF\n> **Chốt Chặn 1**: ✅ ĐÃ DUYỆT 2026-11-30 — "ok"\nEOF',
      'printf "ĐÃ DUYỆT" | tee -a docs/plans/x.md',
      `python3 -c "import pathlib; p=pathlib.Path('docs/plans/x.md'); p.write_text('ĐÃ DUYỆT')"`,
      'ĐÃ=1; cp /tmp/ĐÃ\ DUYỆT.md docs/plans/x.md',
    ]) {
      assertDeny(c);
    }
    assertAllow('grep -n "ĐÃ DUYỆT" docs/plans/x.md');
    assertAllow('git commit -m "docs: ghi chú ĐÃ DUYỆT"');
  });

  it('GD-09: refspec/ép nhánh vào develop/main → chặn', () => {
    for (const c of [
      'git fetch . HEAD:develop',
      'git fetch . feat/auto-demo:refs/heads/main',
      'git fetch origin +x:develop',
      'git checkout -B develop',
      'git checkout -B main HEAD',
      'git switch -C main',
      'git switch --force-create develop',
      'git branch -f develop HEAD',
      'git branch --force main HEAD',
    ]) {
      assertDeny(c);
    }
    assertAllow('git fetch origin');
    assertAllow('git fetch origin develop');
    assertAllow('git checkout -B feat/auto-x');
  });

  it('GD-10: theo dõi `cd <dir>` trong chuỗi lệnh cho rm -rf / nhánh hiện tại', () => {
    assertDeny(`cd ${repoDev} && git commit -m x`);
    assertDeny(`cd ${repoDev}; git merge feat/auto-demo`);
    assertDeny(`cd ${tmp} && rm -rf repo0`);
    assertDeny('cd .. && rm -rf *');
    assertDeny('cd ~ && rm .claude/sessions/1.json');
    assertDeny('cd "$UNKNOWN" && rm -rf build');
    assertAllow(`cd ${repoDev} && git status && cd ${repoAuto} && git commit -m x`, { cwd: repoOther });
    assertAllow(`(cd ${repoDev} && git log -1) && git commit -m x`);
    assertAllow('cd target && rm -rf debug');
  });
});
