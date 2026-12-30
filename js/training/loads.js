import { esc } from '../lib/dom.js';
import { inline } from '../lib/inline-text.js';
import { r5, trimN } from '../lib/numbers.js';
import { mmss } from '../lib/time.js';
import { state } from '../store/state.js';
import { weightUnit, atLeast, fmtLoad, roundLoad } from '../store/units.js';
import { plainMax, plainRpe } from './effort.js';
import {
  ONRAMP_TEST_KEYS,
  bw,
  combinePace,
  lastCombine,
  latest,
  maxFor,
  onrampTest,
  paces,
  pullMax,
  ruckPace,
} from './results.js';

const LADDER = [82, 86, 89, 93, 96, 100];

export function liftOf(name) {
  const n = (name || '').toLowerCase();
  if (/front squat|goblet|split squat|half squat|pause/.test(n)) return null;
  if (/back squat|^squat|\bsquat \(strength ladder\)/.test(n)) return 'squat';
  if (/bench press/.test(n) && !/dumbbell|incline|close-grip/.test(n)) return 'bench';
  if (/hex bar|trap bar/.test(n)) return 'hex';
  if (/^(?:conventional )?deadlift/.test(n)) return 'dead';
  if (/^overhead press/.test(n)) return 'ohp';
  return null;
}

// A number the app needs and doesn't have (v1.19.0): in a workout, a button right there asks for it, so a percentage never stands alone.
const NEED = {
  pull: 'Add your pull-up max',
  pushups: 'Add your push-up score',
  situps: 'Add your sit-up score',
  two: 'Add your 2-mile time',
  ruck: 'Add your ruck test time',
  combine: 'Add your Combine result',
  goal: 'Set your goal max',
  ort: 'Add your test result',
};

function need(ctx, miss, k, arg) {
  ctx.missing.add(miss);
  if (!ctx.asked || (k === 'goal' && !arg)) return null;
  ctx.askedAny.add(miss);
  return {
    html: `<button class="add-num" data-num="${k}${arg == null ? '' : ':' + esc(arg)}">${NEED[k]}</button>`,
  };
}

// Returns HTML: the rule text as written, plus a highlighted number when we can work it out.
export function annotate(text, ctx) {
  if (!text) return '';
  text = plainRpe(text);
  const rules = [
    [
      /((?:\d+(?:\.\d+)?\s*\/\s*)*\d+(?:\.\d+)?)%\s+of\s+(?:your\s+)?(back squat |bench press |bench |deadlift |hex bar |overhead press )?1RM/gi,
      (m, p, l) => {
        const lift = l ? liftOf(l.trim() === 'bench' ? 'bench press' : l.trim()) : ctx.lift;
        if (!lift) return null;
        const rm = maxFor(lift);
        if (!rm) {
          ctx.missing.add('1rm');
          return null;
        }
        return (
          p
            .split('/')
            .map(x => trimN(roundLoad((rm * parseFloat(x)) / 100)))
            .join(' / ') +
          ' ' +
          weightUnit()
        );
      },
    ],
    [
      /((?:\d+(?:\.\d+)?\s*\/\s*)*\d+(?:\.\d+)?)%\s+of\s+(?:your\s+)?Ladder Max/gi,
      (m, p) => {
        const lift = ctx.lift,
          g = lift && +state.goals[lift];
        if (!g) return need(ctx, 'goal', 'goal', lift);
        const wk = Math.min(ctx.wi, 5);
        const lm = r5((g * LADDER[wk]) / 100);
        return (
          p
            .split('/')
            .map(x => trimN(roundLoad((lm * parseFloat(x)) / 100)))
            .join(' / ') + ` ${weightUnit()} (Ladder Max ${fmtLoad(lm)})`
        );
      },
    ],
    [
      /\b(\d+)% of G\b/g,
      (m, p) => {
        const lift = ctx.lift,
          g = lift && +state.goals[lift];
        if (!g) return need(ctx, 'goal', 'goal', lift);
        return fmtLoad((g * p) / 100);
      },
    ],
    [
      /(\d+)% of your Combine pull-up max(?: \(round up\))?/gi,
      (m, p) => {
        const x = pullMax();
        if (x == null) return need(ctx, 'pull', 'pull');
        return Math.max(1, Math.ceil((x * p) / 100)) + ' reps';
      },
    ],
    [
      /(\d+)% of your last 2-minute (push-up|sit-up) score/gi,
      (m, p, k) => {
        const t = latest(k === 'push-up' ? 'pushups' : 'situps');
        if (!t) return need(ctx, 'pt', k === 'push-up' ? 'pushups' : 'situps');
        return Math.ceil((t.value * p) / 100) + ' reps';
      },
    ],
    [
      /(\d+)% of your Combine (push press|deadlift) reps(?: \(round up\))?/gi,
      (m, p, k) => {
        const c = lastCombine();
        const v = c && c.fields[k === 'push press' ? 'pp' : 'dl'];
        if (v === undefined || v === '' || v == null) return need(ctx, 'combine', 'combine');
        return Math.max(1, Math.ceil((+v * p) / 100)) + ' reps';
      },
    ],
    [
      /(\d+)% of your test max/gi,
      (m, p) => {
        const t = onrampTest(ctx.name, ctx.sid);
        if (!t) {
          const k = ONRAMP_TEST_KEYS.indexOf(ctx.name);
          return k < 0 ? null : need(ctx, 'ort', 'ort', k);
        }
        return Math.max(1, Math.ceil((t.v * p) / 100)) + ' reps';
      },
    ],
    [
      /(\d+(?:\.\d+)?)% BW M \/ (\d+(?:\.\d+)?)% BW F/g,
      (m, pm, pf) => {
        const b = bw();
        if (!b) {
          ctx.missing.add('bw');
          return null;
        }
        return fmtLoad((b * (state.settings.bracket === 'F' ? pf : pm)) / 100);
      },
    ],
    [
      /(at least )?(\d+(?:\.\d+)?)% (?:of )?(?:your )?(?:BW|bodyweight)\b(?! M)/g,
      (m, min, p) => {
        const b = bw();
        if (!b) {
          ctx.missing.add('bw');
          return null;
        }
        return fmtLoad(min ? atLeast((b * p) / 100) : (b * p) / 100);
      },
    ],
    [
      /\b(1-mile pace|800m pace|threshold pace|Combine pace|ruck interval pace)\b/gi,
      (m, k) => {
        k = k.toLowerCase();
        if (k === 'combine pace') {
          const c = combinePace();
          if (!c) return need(ctx, 'combine', 'combine');
          return `${mmss(c)} per 800m · 800s ${mmss(c - 5)} · 400s ${mmss(c / 2 - 5)}`;
        }
        if (k === 'ruck interval pace') {
          const r = ruckPace();
          if (!r) return need(ctx, 'ruck', 'ruck');
          return `${mmss(r)}/mi`;
        }
        const p = paces();
        if (!p) return need(ctx, 'two', 'two');
        if (k === '1-mile pace') return `${mmss(p.mile)}/mi`;
        if (k === '800m pace')
          return `${mmss(p.m800)}/mi · 800 in ${mmss(p.m800 / 2)} · 400 in ${mmss(p.m800 / 4)}`;
        return `${mmss(p.thrLo)}–${mmss(p.thrHi)}/mi`;
      },
    ],
    [
      /\bcurrent pace\b/gi,
      () => {
        const p = paces();
        if (!p) return need(ctx, 'two', 'two');
        return `${mmss(p.cur)}/mi`;
      },
    ],
  ];
  // collect matches without overlaps
  const hits = [];
  rules.forEach(([re, fn]) => {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) {
      const s = m.index,
        e = s + m[0].length;
      if (hits.some(h => s < h.e && e > h.s)) continue;
      const v = fn(...m);
      hits.push({ s, e, v });
    }
  });
  hits.sort((a, b) => a.s - b.s);
  let out = '',
    i = 0;
  const say = s => inline(plainMax(s));
  hits.forEach(h => {
    out += say(text.slice(i, h.e));
    if (h.v && h.v.html) out += ' ' + h.v.html;
    else if (h.v) out += `<span class="calc">→ ${esc(h.v)}</span>`;
    i = h.e;
  });
  return out + say(text.slice(i));
}

export function loadsFor(rule, ctx) {
  const p = /^(\d+(?:\.\d+)?)% BW M \/ (\d+(?:\.\d+)?)% BW F(?: per dumbbell)?$/.exec(
    String(rule || ''),
  );
  if (p) {
    const b = bw();
    return b ? [Math.max(5, (b * (state.settings.bracket === 'F' ? p[2] : p[1])) / 100)] : null;
  }
  const l = /^at least (\d+)% of your bodyweight$/.exec(String(rule || ''));
  if (l) {
    const b = bw();
    return b ? [atLeast((b * l[1]) / 100)] : null;
  }
  const o = /^(\d+)% of your (back squat|bench press|deadlift) 1RM$/.exec(String(rule || ''));
  if (o) {
    const x = maxFor(liftOf(o[2]));
    return x ? [r5((x * o[1]) / 100)] : null;
  }
  const m = String(rule || '').match(
    /^((?:\d+(?:\.\d+)?\s*\/\s*)*\d+(?:\.\d+)?)% of (1RM|Ladder Max)$/,
  );
  if (!m || !ctx.lift) return null;
  let base = null;
  if (m[2] === '1RM') base = maxFor(ctx.lift);
  else if (+state.goals[ctx.lift])
    base = r5((+state.goals[ctx.lift] * LADDER[Math.min(ctx.wi, 5)]) / 100);
  return base ? m[1].split('/').map(x => r5((base * parseFloat(x)) / 100)) : null;
}
