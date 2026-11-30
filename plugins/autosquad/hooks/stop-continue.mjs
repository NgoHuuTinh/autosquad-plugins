#!/usr/bin/env node
// Hook `Stop` của plugin autosquad: nối vòng lặp L3 (run) — khi agent định dừng mà run chưa ở pha kết thúc,
// trả `{"decision":"block","reason":"…"}` để agent chạy tiếp pha kế.
// Thiết kế: docs/plans/20261130_agile_team_skill.md Mục 3.4, 3.6, 3.9, 3.10 (ADR-1..3), 3.11 (R8.7: kiểm tra plan).
//
// Hợp đồng đầu ra:
//   - Chạy tiếp: stdout JSON `{"decision":"block","reason":…}`, exit 0.
//   - Cho dừng:  exit 0, không in gì ra stdout (lý do — nếu có — ghi stderr).
//   - FAIL-SAFE = CHO DỪNG: mọi lỗi nội bộ → cho dừng + log stderr. (Ngược với plan-gate: ở đây cố chạy tiếp
//     khi đang lỗi nguy hiểm hơn là dừng.)
//
// Trạng thái riêng của hook ghi ở `hook-state.json` cạnh `state.json` (ADR-2): SM không ghi file này,
// hook không ghi `state.json`.
//
// Lưu ý: Claude Code tự buộc dừng sau 8 lần Stop hook nối tiếp liên tiếp; khi đó người dùng (hoặc
// `bin/autosquad-run`) chạy `/autosquad:resume <run-id> [ý tưởng nguyên văn]`.

import { existsSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import {
  TERMINAL_PHASES,
  effectiveBudget,
  findSessionRun,
  git,
  isValidState,
  log,
  readJson,
  readStdinJson,
  readText,
  runHookStateWritable,
  runWorktree,
  sha1,
  storyPlanCheck,
} from './lib.mjs';

const TAG = 'autosquad stop-continue';
const STALL_LIMIT = 3; // số lần nối tiếp liên tiếp không tiến triển → STALLED
const REPEAT_ERROR_LIMIT = 3; // cùng hash lỗi ≥ 3 lần → WAITING
const OSCILLATION_LIMIT = 2; // passing → failing quá 2 lần → WAITING
const CLAUDE_FORCED_STOP = 8; // giới hạn nối tiếp của Claude Code

/** Bước kế tiếp gợi ý theo pha (Mục 3.2). */
const NEXT_STEP = {
  INTAKE: 'hoàn tất INTAKE (state.json, worktree, nhánh feat/auto-*) rồi sang DISCOVERY',
  DISCOVERY: 'gọi product-owner sinh vision.md, backlog.md, features.json (toàn bộ failing) rồi sang SPRINT_PLANNING',
  SPRINT_PLANNING: 'chọn ≤ 3 story cho sprint_<n>.md rồi sang PLAN cho story đầu tiên',
  PLAN: 'hoàn tất plan của story hiện tại rồi sang INTERNAL_APPROVAL',
  INTERNAL_APPROVAL: 'PO + Reviewer duyệt nội bộ plan; đạt → BUILD, không đạt → BA sửa (≤ 2 vòng) rồi WAITING',
  BUILD: 'giao developer hiện thực story theo plan rồi sang TEST',
  TEST: 'chạy CI/scope-check và verify_cmd của các tiêu chí; PASS → REVIEW, lỗi → FIX',
  FIX: 'sửa lỗi (≤ max_fix_rounds, rồi leo thang model, rồi WAITING) và quay lại TEST',
  REVIEW: 'Reviewer thẩm định; APPROVED → STORY_DONE, REJECTED → FIX',
  STORY_DONE: 'commit cục bộ trên nhánh feat/auto-*, cập nhật backlog/features, chọn story kế hoặc sang RETRO',
  RETRO: 'ghi velocity/bài học/harness-proposals rồi mở sprint mới hoặc sang FINAL_REPORT',
  FINAL_REPORT: 'viết REPORT.md rồi đặt phase = DONE (dừng ở Chốt Chặn 2)',
};

// Không gọi process.exit sau khi ghi stdout: trên macOS stdout dạng pipe ghi bất đồng bộ, exit sớm có thể cắt JSON.
function allowStop(reason) {
  if (reason) log(TAG, reason);
}

function block(reason) {
  process.stdout.write(JSON.stringify({ decision: 'block', reason }));
}

/** Ghi JSON nguyên tử (file tạm + rename) để SM/hook đọc không gặp file dở. */
function writeJsonAtomic(file, value) {
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(tmp, file);
}

function loadHookState(file) {
  const h = readJson(file);
  const o = h && typeof h === 'object' && !Array.isArray(h) ? h : {};
  return {
    continuations: Number.isFinite(Number(o.continuations)) ? Number(o.continuations) : 0,
    stall_count: Number.isFinite(Number(o.stall_count)) ? Number(o.stall_count) : 0,
    last_fingerprint: typeof o.last_fingerprint === 'string' ? o.last_fingerprint : '',
    criteria_history:
      o.criteria_history && typeof o.criteria_history === 'object' && !Array.isArray(o.criteria_history)
        ? o.criteria_history
        : {},
    stopped_reason: typeof o.stopped_reason === 'string' ? o.stopped_reason : '',
  };
}

/** Danh sách tiêu chí từ features.json (mảng, hoặc object có `features`/`criteria`). */
function criteriaOf(features) {
  const arr = Array.isArray(features)
    ? features
    : Array.isArray(features?.features)
      ? features.features
      : Array.isArray(features?.criteria)
        ? features.criteria
        : [];
  return arr.filter((c) => c && typeof c === 'object' && (typeof c.id === 'string' || typeof c.id === 'number'));
}

/** Fingerprint chống kẹt = sha1(diff --stat HEAD + HEAD + features.json + phase). */
function fingerprint(worktree, featuresRaw, phase) {
  // Loại state.json / hook-state.json khỏi diff: hook-state đổi mỗi lần hook chạy, state.json đã đại diện bởi `phase`.
  const diff = git(worktree, [
    'diff',
    '--stat',
    'HEAD',
    '--',
    '.',
    ':(exclude)docs/autopilot/*/hook-state.json',
    ':(exclude)docs/autopilot/*/state.json',
  ]);
  const head = git(worktree, ['rev-parse', 'HEAD']);
  return sha1([diff, head, featuresRaw, phase].join('\n\u0000\n'));
}

/** Cập nhật lịch sử tiêu chí; trả danh sách id dao động quá ngưỡng. */
function updateCriteriaHistory(history, criteria) {
  const oscillating = [];
  for (const c of criteria) {
    const id = String(c.id);
    const status = String(c.status ?? '');
    const prev = history[id] && typeof history[id] === 'object' ? history[id] : { last: '', regressions: 0 };
    let regressions = Number(prev.regressions) || 0;
    if (prev.last === 'passing' && status === 'failing') regressions += 1;
    history[id] = { last: status, regressions };
    if (regressions > OSCILLATION_LIMIT) oscillating.push(id);
  }
  return oscillating;
}

/** Hash lỗi lặp ≥ ngưỡng trong last_errors. */
function repeatedErrors(lastErrors) {
  if (!Array.isArray(lastErrors)) return [];
  const count = new Map();
  for (const e of lastErrors) if (typeof e === 'string' && e) count.set(e, (count.get(e) ?? 0) + 1);
  return [...count].filter(([, n]) => n >= REPEAT_ERROR_LIMIT).map(([h]) => h);
}

function main() {
  const data = readStdinJson();
  const cwd = typeof data.cwd === 'string' && data.cwd ? data.cwd : process.cwd();
  const { run, errors } = findSessionRun(data.transcript_path, cwd);
  for (const e of errors) log(TAG, `bỏ qua state.json hỏng: ${e}`);
  if (!run) return allowStop(); // SC-01, SC-06: không có run của session này

  const state = run.state;
  if (!isValidState(state)) {
    return allowStop(`state.json thiếu run_id/phase (${run.stateFile}) — cho dừng (fail-safe)`); // SC-05
  }
  const phase = state.phase;
  const runId = state.run_id;
  if (TERMINAL_PHASES.has(phase)) return allowStop(); // SC-03
  if (!runHookStateWritable(run)) {
    // SC-10: không ghi hook-state.json vào checkout gốc/hub (develop/main) hay HEAD detached.
    return allowStop(`run ${runId} không nằm trong worktree có nhánh riêng (develop/main/detached: ${run.dir}) — không ghi hook-state, cho dừng (fail-safe)`);
  }

  const hookFile = path.join(run.dir, 'hook-state.json');
  const hs = loadHookState(hookFile);
  const budget = effectiveBudget(state);
  const resumeHint = `Chạy tiếp bằng \`/autosquad:resume ${runId} <ý tưởng nguyên văn>\` (ý tưởng cần khi story mới phải duyệt plan).`;

  const save = () => {
    try {
      writeJsonAtomic(hookFile, hs);
    } catch (err) {
      log(TAG, `không ghi được hook-state.json: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  // SC-04 — trần số lần nối tiếp và trần giờ chạy.
  if (hs.continuations >= budget.max_continuations) {
    hs.stopped_reason = 'BUDGET_EXHAUSTED';
    save();
    return allowStop(
      `BUDGET_EXHAUSTED: run ${runId} đã nối tiếp ${hs.continuations}/${budget.max_continuations} lần. SM cần đặt phase = BUDGET_EXHAUSTED và viết REPORT.md.`,
    );
  }
  const started = Date.parse(String(state.started_at ?? ''));
  if (Number.isFinite(started)) {
    const hours = (Date.now() - started) / 3_600_000;
    if (hours > budget.max_hours) {
      hs.stopped_reason = 'BUDGET_EXHAUSTED';
      save();
      return allowStop(
        `BUDGET_EXHAUSTED: run ${runId} đã chạy ${hours.toFixed(2)} h > max_hours ${budget.max_hours}. SM cần đặt phase = BUDGET_EXHAUSTED và viết REPORT.md.`,
      );
    }
  }

  // SC-07 — phát hiện không tiến triển.
  const worktree = runWorktree(run);
  const featuresFile = path.join(run.dir, 'features.json');
  const featuresRaw = existsSync(featuresFile) ? readText(featuresFile) : '';
  const fp = fingerprint(worktree, featuresRaw, phase);
  hs.stall_count = hs.last_fingerprint && hs.last_fingerprint === fp ? hs.stall_count + 1 : 0;
  hs.last_fingerprint = fp;

  // SC-09 — dao động tiêu chí.
  let features = null;
  try {
    features = featuresRaw ? JSON.parse(featuresRaw) : null;
  } catch {
    log(TAG, `features.json hỏng (${featuresFile}) — bỏ qua kiểm tra dao động`);
  }
  const oscillating = updateCriteriaHistory(hs.criteria_history, criteriaOf(features));

  if (hs.stall_count >= STALL_LIMIT) {
    hs.stopped_reason = 'STALLED';
    save();
    return allowStop(
      `STALLED: run ${runId} không tiến triển qua ${hs.stall_count} lần nối tiếp liên tiếp (diff, features.json, phase không đổi). SM cần đặt phase = STALLED và viết REPORT.md. ${resumeHint}`,
    );
  }

  // SC-08 — lặp cùng lỗi.
  const repeated = repeatedErrors(state.last_errors);

  // R8.7 — từ INTERNAL_APPROVAL trở về sau, story hiện tại phải có plan hợp lệ trong docs/plans/. Đây là chặn có chủ đích
  // (không phải lỗi nội bộ): chỉ đổi nội dung lý do chạy tiếp; ngân sách/kẹt/pha kết thúc ở trên vẫn ưu tiên cho dừng.
  const plan = storyPlanCheck(run.dir, state);

  hs.continuations += 1;
  hs.stopped_reason = '';
  save();

  const story = typeof state.current_story === 'string' && state.current_story ? state.current_story : '(story hiện tại)';
  const parts = [
    `[autosquad] Run ${runId} chưa kết thúc — pha hiện tại: ${phase}${state.current_story ? `, story ${story}` : ''}.`,
  ];
  if (!plan.ok) {
    parts.push(
      `CHƯA CÓ PLAN HỢP LỆ: tạo/sửa plan của story ${plan.story || story} trong docs/plans/ trước khi đi tiếp — ${plan.problem}. ` +
        `Plan nằm ở docs/plans/YYYYMMDD_<slug>.md của dự án, có dòng \`> **Chốt Chặn 1**:\` ngay dưới tiêu đề (trong 20 dòng đầu); ` +
        `ghi đường dẫn vào state.json: stories.${plan.story || '<id>'}.plan_path.`,
    );
  }
  if (repeated.length || oscillating.length) {
    const why = [];
    if (repeated.length) why.push(`cùng một lỗi lặp ≥ ${REPEAT_ERROR_LIMIT} lần (hash ${repeated.map((h) => h.slice(0, 12)).join(', ')})`);
    if (oscillating.length) why.push(`tiêu chí dao động passing→failing > ${OSCILLATION_LIMIT} lần (${oscillating.join(', ')})`);
    parts.push(
      `KHÔNG thử sửa lại: ${why.join('; ')}. Bước kế tiếp: chuyển ${story} sang WAITING (ghi lý do vào state.json.waiting), cập nhật progress.md, rồi chọn story kế tiếp hoặc sang RETRO/FINAL_REPORT nếu không còn story Ready.`,
    );
  } else {
    parts.push(
      `${plan.ok ? '' : 'Sau khi plan hợp lệ — '}Bước kế tiếp: ${NEXT_STEP[phase] ?? 'tiếp tục theo máy trạng thái trong skill autosquad:run'}.`,
    );
  }
  parts.push(
    `Đọc ${path.join(run.dir, 'progress.md')} trước khi làm; hoàn tất trọn một pha lớn rồi cập nhật state.json + progress.md.`,
    `Nối tiếp ${hs.continuations}/${budget.max_continuations}. Claude Code buộc dừng sau ${CLAUDE_FORCED_STOP} lần nối tiếp liên tiếp — khi đó ${resumeHint.charAt(0).toLowerCase()}${resumeHint.slice(1)}`,
  );
  return block(parts.join('\n'));
}

try {
  main();
} catch (err) {
  // Fail-safe: cho dừng.
  log(TAG, `lỗi nội bộ, cho dừng (${err instanceof Error ? err.message : String(err)})`);
}
process.exitCode = 0;
