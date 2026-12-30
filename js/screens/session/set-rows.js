import { fmtDate } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { trimN } from '../../lib/numbers.js';
import { mmss } from '../../lib/time.js';
import { state } from '../../store/state.js';
import { weightUnit, fmtW, isKg, roundLoad, showW } from '../../store/units.js';
import { onrampTest } from '../../training/results.js';
import { lastTime } from '../../training/workout-state.js';

// What each movement logs (v1.9.2): only what Progress tracks. Everything else is one ✓ per set (kind 'done').
//   loaded lifts: weight and reps (Lift PRs)            pull-ups, push-ups, sit-ups, Combine sets: reps
//   plank, for-time work, runs of 400m and up: time     farmer carry: weight (the Combine carry)
// moveKind() reads what a set is made of; logKind() keeps the boxes only when the result is worth tracking.
const KIND_FIELDS = { wr: ['w', 'r'], r: ['r'], t: ['t'], wt: ['w', 't'], w: ['w'], done: [] };

const KIND_NOTE = {
  t: 'Log the time you held or finished',
  wt: 'Log the weight and the time',
  w: 'Log the weight you carried',
  done: '',
  r: '',
  wr: '',
};

// What you typed for one set is the grey suggestion for the sets after it (v1.19.0). A set with its own planned number,
// different from the one you changed, keeps it: a ramp stays a ramp. Call it once per set, in order.
function carrier() {
  let v = '',
    from = '';
  return (base, typed) => {
    const s = v !== '' && (base === '' || base === from) ? v : base;
    if (typed !== '') {
      v = String(typed);
      from = base;
    }
    return s;
  };
}

export function carrySets(box) {
  for (const f of box.dataset.kind === 'wr' ? ['w', 'r'] : ['w']) {
    const next = carrier();
    box.querySelectorAll(`[data-f=${f}]`).forEach(i => {
      const s = next(i.dataset.base, i.value.trim());
      i.dataset.ph = s;
      i.placeholder = s || (f === 'w' ? weightUnit() : 'reps');
    });
  }
}

export function setRows(sid, key, name, n, reps, loads, rest, kind, test) {
  kind = kind || 'wr';
  const F = KIND_FIELDS[kind];
  const L = (state.logs[sid] && state.logs[sid][key]) || [];
  if (kind === 'done') return checkRow(sid, key, name, n, reps, rest, L);
  const prev = test ? null : lastTime(name, sid, F),
    tp = test && onrampTest(name, sid, true);
  let h = prev
    ? `<div class="last">Last time (${fmtDate(prev.date)}): ${prev.sets
        .filter(Boolean)
        .map(x =>
          kind === 'w'
            ? esc(fmtW(x.w))
            : `${x.w ? showW(x.w) + '×' : ''}${esc(x.r || (x.t ? '' : '?'))}${x.t ? (x.r ? ' · ' : '') + mmss(x.t) : ''}`,
        )
        .join(', ')}</div>`
    : tp
      ? `<div class="last">Last test${tp.date ? ` (${fmtDate(tp.date)})` : ''}: ${esc(tp.v)} reps</div>`
      : '';
  const cw = carrier(),
    cr = carrier();
  for (let k = 0; k < n; k++) {
    const x = L[k] || {},
      pv = prev && (prev.sets[k] || prev.sets[prev.sets.length - 1]);
    const tr = String(reps[k] ?? reps[0] ?? '').replace(/ reps?$/, '');
    const bl = loads ? trimN(roundLoad(loads[k] ?? loads[0])) : pv && pv.w ? showW(pv.w) : '';
    const br = String(/^\d+$/.test(tr) ? tr : pv && pv.r ? pv.r : '');
    const tl = cw(bl, showW(x.w ?? '')),
      rr = kind === 'wr' ? cr(br, x.r ?? '') : br;
    const tt = timeTarget(tr) || (pv && pv.t ? mmss(pv.t) : '');
    const cells = {
      w: `<input type="number" min="0" step="any" inputmode="decimal" placeholder="${esc(tl || weightUnit())}" data-ph="${esc(tl)}" data-base="${esc(bl)}" value="${esc(showW(x.w ?? ''))}" data-f="w" aria-label="Set ${k + 1} weight in ${isKg() ? 'kilograms' : 'pounds'}">`,
      r: `<input type="number" min="0" step="1" inputmode="numeric" placeholder="${esc(rr || 'reps')}" data-ph="${esc(rr)}" data-base="${esc(br)}" value="${esc(x.r ?? '')}" data-f="r" aria-label="Set ${k + 1} reps">`,
      t: `<input type="text" inputmode="numeric" placeholder="${esc(tt || 'm:ss')}" data-ph="${esc(tt)}" value="${esc(x.t ? mmss(x.t) : '')}" data-f="t" aria-label="Set ${k + 1} time, minutes and seconds" autocomplete="off">`,
    };
    const hold =
      kind !== 'wr' && kind !== 'r' && timeTarget(tr)
        ? `<button class="hold-btn" data-hold="${k}" data-secs="${timeTarget(tr)}" aria-label="Start a ${timeTarget(tr)} timer for set ${k + 1}">⏱</button>`
        : '';
    h += `<div class="set ${hold ? 'has-hold' : ''}" data-k="${k}"><span class="sn">${k + 1}</span>${F.map(f => cells[f]).join('')}${hold}<button class="chk ${x.ok ? 'on' : ''}" data-f="ok" aria-label="Set ${k + 1} done" aria-pressed="${!!x.ok}">✓</button></div>`;
  }
  const lab = { w: weightUnit(), r: 'reps', t: 'time' },
    cols = F.length,
    hasHold =
      kind !== 'wr' && kind !== 'r' && timeTarget(String(reps[0] || '').replace(/ reps?$/, ''));
  return `<div class="sets k-${kind}" ${test ? 'data-test="1" ' : ''}data-cols="${cols}" data-sid="${sid}" data-key="${esc(key)}" data-name="${esc(name)}" data-rest="${esc(rest || '')}" data-kind="${kind}">${KIND_NOTE[kind] ? `<div class="kind-note">${KIND_NOTE[kind]}</div>` : ''}<div class="set-h ${hasHold ? 'has-hold' : ''}"><span></span>${F.map(f => `<span>${lab[f]}</span>`).join('')}${hasHold ? '<span></span>' : ''}<span></span></div>${h}</div>`;
}

const setText = x =>
  [
    x.w && x.r ? `${showW(x.w)} × ${x.r}` : x.w ? fmtW(x.w) : x.r ? `${x.r} reps` : '',
    x.t ? mmss(x.t) : '',
  ]
    .filter(Boolean)
    .join(' · ');

// A movement that is only checked off: its sets side by side, one ✓ each, with a ⏱ when it is a timed hold.
// Results typed here before v1.9.2 are kept, and shown under the checks.
function checkRow(sid, key, name, n, reps, rest, L) {
  let h = '';
  for (let k = 0; k < n; k++) {
    const x = L[k] || {},
      tt = timeTarget(reps[k] ?? reps[0]);
    h += `<div class="set" data-k="${k}">${n > 1 ? `<span class="sn">${k + 1}</span>` : ''}${tt ? `<button class="hold-btn" data-hold="${k}" data-secs="${tt}" aria-label="Start a ${tt} timer for set ${k + 1}">⏱</button>` : ''}<button class="chk ${x.ok ? 'on' : ''}" data-f="ok" aria-label="Set ${k + 1} done" aria-pressed="${!!x.ok}">✓</button></div>`;
  }
  const old = L.map(x => (x ? setText(x) : '')).filter(Boolean);
  return `<div class="sets k-done" data-sid="${sid}" data-key="${esc(key)}" data-name="${esc(name)}" data-rest="${esc(rest || '')}" data-kind="done">${h}</div>${old.length ? `<div class="last mt8">Logged: ${esc(old.join(', '))}</div>` : ''}`;
}

// The most recent other session or extra lift where this exercise was logged.
// "30 s each side" → 0:30, "2 min" → 2:00, "1:30" → 1:30. Anything else has no time target.
function timeTarget(reps) {
  const s = String(reps || '').toLowerCase();
  let m;
  if ((m = s.match(/^(\d+):(\d{2})/))) return `${+m[1]}:${m[2]}`;
  if ((m = s.match(/^(\d+)(?:[–-]\d+)?\s*s\b/))) return mmss(+m[1]);
  if ((m = s.match(/^(\d+)(?:[–-]\d+)?\s*min/))) return mmss(+m[1] * 60);
  return '';
}
