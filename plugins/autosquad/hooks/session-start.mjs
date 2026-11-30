#!/usr/bin/env node
// Hook `SessionStart` của plugin autosquad (matcher startup|resume|clear|compact).
// Khi toplevel của cwd có run chưa kết thúc: bơm `progress.md` (cắt ≤ ~4000 ký tự) + tóm tắt `state.json`
// vào ngữ cảnh bằng `hookSpecificOutput.additionalContext` — để run tự phục hồi sau nén ngữ cảnh / resume.
// Thiết kế: docs/plans/20261130_agile_team_skill.md Mục 3.8 (trạng thái ngoài ngữ cảnh), SS-01/SS-02.
//
// Lúc startup chưa có tin nhắn người dùng nên KHÔNG ràng buộc session ↔ run (khác stop-continue/guard);
// chỉ tìm trong toplevel của cwd, không quét worktree khác.
// Không có run / file hỏng / lỗi nội bộ → không in gì, exit 0.

import path from 'node:path';
import { effectiveBudget, findActiveRunInToplevel, log, readStdinJson, readText } from './lib.mjs';

const TAG = 'autosquad session-start';
const MAX_PROGRESS = 4000;

/** Cắt theo ký tự Unicode (không cắt giữa cặp surrogate), giữ phần CUỐI vì phần mới nhất nằm cuối sổ. */
function tail(text, max) {
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  return `…(đã cắt ${chars.length - max} ký tự đầu)\n${chars.slice(chars.length - max).join('')}`;
}

function summarize(state) {
  const b = effectiveBudget(state);
  const lines = [
    `- run_id: ${state.run_id}`,
    `- phase: ${state.phase}`,
    `- sprint: ${state.sprint ?? '?'} · story hiện tại: ${state.current_story ?? '-'}`,
    `- nhánh: ${state.branch ?? '?'} · worktree: ${state.worktree ?? '?'}`,
    `- bắt đầu: ${state.started_at ?? '?'}`,
    `- ngân sách: ${b.max_sprints} sprint, ${b.max_stories} story, ${b.max_hours} h, ${b.max_continuations} lần nối tiếp, FIX ≤ ${b.max_fix_rounds}`,
  ];
  if (typeof state.idea === 'string') lines.push(`- ý tưởng: ${Array.from(state.idea).slice(0, 200).join('')}`);
  if (Array.isArray(state.waiting) && state.waiting.length) {
    const w = state.waiting
      .filter((x) => x && typeof x === 'object')
      .map((x) => `${x.story ?? '?'} (${x.reason ?? ''})`)
      .join('; ');
    lines.push(`- WAITING: ${w}`);
  }
  return lines.join('\n');
}

function main() {
  const data = readStdinJson();
  const cwd = typeof data.cwd === 'string' && data.cwd ? data.cwd : process.cwd();
  const run = findActiveRunInToplevel(cwd);
  if (!run) return; // SS-02

  const progressFile = path.join(run.dir, 'progress.md');
  const progress = readText(progressFile).trim();
  const ctx = [
    `[autosquad] Có run autopilot chưa kết thúc trong repo này (${run.stateFile}).`,
    'Tóm tắt state.json:',
    summarize(run.state),
    '',
    progress ? `progress.md (${progressFile}):\n${tail(progress, MAX_PROGRESS)}` : 'progress.md: (chưa có)',
    '',
    `Nếu đây là session autopilot: đọc state.json + progress.md rồi tiếp tục pha hiện tại. Nếu không: bỏ qua; chạy tiếp bằng \`/autosquad:resume ${run.state.run_id} <ý tưởng nguyên văn>\`.`,
  ].join('\n');
  process.stdout.write(
    JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: ctx } }),
  );
}

try {
  main();
} catch (err) {
  log(TAG, `lỗi nội bộ, bỏ qua (${err instanceof Error ? err.message : String(err)})`);
}
// Không gọi process.exit: tránh cắt stdout (pipe bất đồng bộ trên macOS).
process.exitCode = 0;
