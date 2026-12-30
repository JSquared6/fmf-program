import { esc } from '../../lib/dom.js';
import { own } from '../../lib/objects.js';
import { mmss } from '../../lib/time.js';
import { REAR_DELT } from '../../program/flow-list.js';
import { askHTML } from './ask-numbers.js';
import { setRows } from './set-rows.js';
import { exLink } from '../shared/links.js';
import { state } from '../../store/state.js';
import { timerBtn } from '../../timers/clock.js';
import { effort, effortKind, plainRpe } from '../../training/effort.js';
import { annotate, liftOf, loadsFor } from '../../training/loads.js';
import { lineEx, logKind } from '../../training/logging-kinds.js';

function numList(s) {
  return String(s || '')
    .split('/')
    .map(x => x.trim());
}

export function exItem(sid, key, ex, rounds, ctx, open, rest) {
  // A session where face pulls were logged before v1.13.0 keeps showing them as face pulls, not as the fly that replaced them.
  const was = own(state.logs, sid) && state.logs[sid]._names;
  if (ex.name === REAR_DELT && was && was[key] === 'Face Pull') ex = { ...ex, name: 'Face Pull' };
  ctx.lift = liftOf(ex.name);
  ctx.name = ex.name;
  ctx.sid = sid;
  // a lighter day never hides a set that is already logged
  const n = Math.min(
    /^\d+$/.test(rounds) ? 12 : 10,
    Math.max(
      parseInt(rounds) || 3,
      ctx.light && own(state.logs, sid) ? (state.logs[sid][key] || []).length : 0,
    ),
  );
  // reps written as a share of a test ("25% of your Combine pull-up max"): the number shows beside the rule and in the boxes
  const rule = /\d% of/.test(ex.reps || '') ? annotate(ex.reps, ctx) : '',
    rn = /→ (\d+) reps/.exec(rule);
  const reps = rn ? [rn[1]] : numList(ex.reps);
  // pre-fill weights from a computed load when the rule is a single % of 1RM
  const loads = loadsFor(ex.load, ctx);
  const kind = logKind(ex),
    rp = kind === 'done' && /^\d+(?:–\d+)?$/.test(ex.reps) ? ex.reps + ' reps' : ex.reps; // no reps column to say so
  const sub = [
    rp && `<b>${rule || esc(plainRpe(rp))}</b>`,
    ex.rpe && esc(effort(ex.rpe, effortKind(ex))),
  ]
    .filter(Boolean)
    .join(' · ');
  const load =
    ex.load && ex.load !== 'bodyweight'
      ? `<div class="ex-sub">${annotate(ex.load, ctx)}</div>`
      : '';
  // v1.9.0: no Log button. The set rows are always there; the block around them folds.
  return `<div class="ex"><div class="ex-name">${exLink(ex.name)}</div>
    <div class="ex-sub">${sub}</div>${load}${ex.how ? `<div class="ex-sub">${esc(ex.how)}</div>` : ''}${ex.secs ? `<div class="blk-timer">${timerBtn({ mode: 'down', secs: ex.secs, label: `${mmss(ex.secs)} test` }, '2-minute timer')}<span class="muted">Counts down ${mmss(ex.secs)}</span></div>` : ''}${askHTML(ex, ctx)}
    <div class="logwrap" data-for="${esc(key)}">${setRows(sid, key, ex.name, n, reps, loads, rest, kind, ex.test)}</div></div>`;
}

export function lineItem(sid, key, line, ctx, rounds) {
  const ex = lineEx(line);
  return ex
    ? exItem(sid, key, ex, (ex.reps.match(/^(\d+) ×/) || [])[1] || rounds || 3, ctx, false)
    : null;
}

// "4 rounds. Work steadily…" above a block's exercises: one check per round.
export const lineRounds = b => {
  for (const l of b.lines || []) {
    const m = /^(\d+) rounds?\./.exec(l);
    if (m) return m[1];
  }
  return 0;
};
