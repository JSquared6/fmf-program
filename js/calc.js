/* FMF Program · Turns the book's load rules into numbers, and renders the book's markdown. */
'use strict';

/* ======================= LOAD RULES → NUMBERS ======================= */
const LADDER = [82, 86, 89, 93, 96, 100];
function liftOf(name) {
  const n = (name || '').toLowerCase();
  if (/front squat|goblet|split squat|half squat|pause/.test(n)) return null;
  if (/back squat|^squat|\bsquat \(strength ladder\)/.test(n)) return 'squat';
  if (/bench press/.test(n) && !/dumbbell|incline|close-grip/.test(n)) return 'bench';
  if (/hex bar|trap bar/.test(n)) return 'hex';
  if (/^(?:conventional )?deadlift/.test(n)) return 'dead';
  if (/^overhead press/.test(n)) return 'ohp';
  return null;
}
/* ---------- plain words for effort (v1.17.0) ----------
   The book rates effort 1 to 10 (RPE). A new lifter can't read "RPE 8", so workouts say it in words, by what is being done:
     reps  "Hard: 2 reps left"      pace  "Hard: a few words at a time"      word  "Hard" (sprints, holds, carries, jumps)
   The numbers stay in data.js and in the glossary. */
const EFFORT = {
  5: 'Easy',
  6: 'Fairly easy',
  7: 'Medium',
  8: 'Hard',
  9: 'Very hard',
  10: 'All out',
};
const EFFORT_TALK = {
  5: 'you can chat',
  6: 'you can talk in full sentences',
  7: 'short sentences only',
  8: 'a few words at a time',
  9: 'no talking',
  10: 'no talking',
};
const repsLeft = (lo, hi) => {
  const a = 10 - hi,
    b = 10 - lo;
  return a === b ? `${a} ${a === 1 ? 'rep' : 'reps'}` : `${a}–${b} reps`;
};
function effort(rpe, how = 'word') {
  const m = /^(\d+)(?:[–-](\d+))?(.*)$/.exec(String(rpe ?? '').trim());
  if (!m) return String(rpe ?? '');
  const lo = +m[1],
    hi = +(m[2] || m[1]),
    k = Math.min(10, Math.max(5, hi)),
    w = EFFORT[k];
  return (
    (how === 'pace'
      ? `${w}: ${EFFORT_TALK[k]}`
      : how === 'reps' && hi < 10
        ? `${w}: ${repsLeft(lo, hi)} left`
        : w) + m[3]
  );
}
// The kind of words a movement needs. Reps in the tank only mean something for sets of reps.
function effortKind(ex) {
  const n = String(ex.name || '');
  if (/\b(?:run|jog|ruck|intervals?|repeats?|circuit|emom|amrap|cardio|race-pace)\b/i.test(n))
    return 'pace';
  if (/jump|sprint|shuttle|throw|slam|blaster|complex|for time/i.test(n)) return 'word';
  return ['wr', 'r'].includes(moveKind(ex)) ? 'reps' : 'word';
}
const noRpe = t => String(t || '').replace(/ · (?:ramp to )?RPE \d+(?:[–-]\d+)?/g, '');
// RPE inside a sentence or a "Name · RPE 6 · 10 reps" line.
function plainRpe(t) {
  if (!/RPE/.test(t)) return t;
  const N = '(\\d+)(?:[–-](\\d+))?',
    R = (a, b) => repsLeft(+a, +(b || a));
  return t
    .replace(/If it isn't RPE 7 or lighter/g, "If you don't have at least 3 reps left")
    .replace(new RegExp(`at RPE ${N} or less`, 'g'), (m, a, b) => `with at least ${R(a, b)} left`)
    .replace(/your choice for the target RPE/g, 'pick a weight that feels like this')
    .replace(/for the target RPE/g, 'that feels like this')
    .replace(
      new RegExp(`ramp to RPE ${N}`, 'g'),
      (m, a, b) => `add weight until you have ${R(a, b)} left`,
    )
    .replace(/steady work at RPE 5–7/g, 'steady, medium work')
    .replace(new RegExp(`\\(RPE ${N}\\)`, 'g'), (m, a, b) => `(${R(a, b)} left)`)
    .replace(
      new RegExp(`· RPE ${N}`, 'g'),
      (m, a, b) => '· ' + EFFORT[Math.min(10, Math.max(5, +(b || a)))].toLowerCase(),
    )
    .replace(new RegExp(`at RPE ${N}`, 'g'), (m, a, b) => `with ${R(a, b)} left`);
}
const plainMax = t =>
  t
    .replace(
      /(\d+(?:\.\d+)?)% BW M \/ (\d+(?:\.\d+)?)% BW F/g,
      (m, a, b) => `${S.settings.bracket === 'F' ? b : a}% of your bodyweight`,
    )
    .replace(/% BW\b(?! [MF]\b)/g, '% of your bodyweight')
    .replace(/% of (?:your )?1RM/g, '% of your max')
    .replace(/% of your (back squat|bench press|deadlift) 1RM/g, '% of your $1 max')
    .replace(/\b1RMs\b/g, 'one-rep maxes')
    .replace(/\b1RM\b/g, 'one-rep max');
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
function annotate(text, ctx) {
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
          U()
        );
      },
    ],
    [
      /((?:\d+(?:\.\d+)?\s*\/\s*)*\d+(?:\.\d+)?)%\s+of\s+(?:your\s+)?Ladder Max/gi,
      (m, p) => {
        const lift = ctx.lift,
          g = lift && +S.goals[lift];
        if (!g) return need(ctx, 'goal', 'goal', lift);
        const wk = Math.min(ctx.wi, 5);
        const lm = r5((g * LADDER[wk]) / 100);
        return (
          p
            .split('/')
            .map(x => trimN(roundLoad((lm * parseFloat(x)) / 100)))
            .join(' / ') + ` ${U()} (Ladder Max ${fmtLoad(lm)})`
        );
      },
    ],
    [
      /\b(\d+)% of G\b/g,
      (m, p) => {
        const lift = ctx.lift,
          g = lift && +S.goals[lift];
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
        return fmtLoad((b * (S.settings.bracket === 'F' ? pf : pm)) / 100);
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
function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
}
/* ======================= MARKDOWN ======================= */
function md(src, ctx) {
  const L = String(src || '').split('\n');
  let h = '',
    i = 0;
  const A = t => (ctx ? annotate(t, ctx) : inline(t));
  // With ctx.links, a list item shaped "Name · reps · load" gets a how-to link on a known exercise name.
  const LI = t => {
    const k = t.indexOf(' · ');
    if (!ctx || !ctx.links || k < 1) return A(t);
    const name = t.slice(0, k).trim(),
      i = exIndex(name) ?? exIndex(name.replace(/\s*\([^)]*\)$/, ''));
    return i == null
      ? A(t)
      : `<span class="ex-link" role="button" tabindex="0" data-ex="${i}">${esc(name)}</span>${A(t.slice(k))}`;
  };
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) {
      i++;
      continue;
    }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) {
      const n = Math.min(4, m[1].length + 1);
      h += `<h${n}>${A(m[2])}</h${n}>`;
      i++;
      continue;
    }
    if (l.startsWith('|')) {
      const rows = [];
      while (i < L.length && L[i].startsWith('|')) {
        rows.push(L[i]);
        i++;
      }
      const cells = r =>
        r
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map(c => c.trim());
      const head = cells(rows[0]);
      const body = rows.slice(2).map(cells);
      h += `<div class="tbl"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${A(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      continue;
    }
    if (/^\s*[-*] /.test(l)) {
      let li = '';
      while (i < L.length && /^\s*[-*] /.test(L[i])) {
        li += `<li>${LI(L[i].replace(/^\s*[-*] /, ''))}</li>`;
        i++;
      }
      h += `<ul>${li}</ul>`;
      continue;
    }
    if (/^\s*\d+\. /.test(l)) {
      let li = '';
      while (i < L.length && /^\s*\d+\. /.test(L[i])) {
        li += `<li>${LI(L[i].replace(/^\s*\d+\. /, ''))}</li>`;
        i++;
      }
      h += `<ol>${li}</ol>`;
      continue;
    }
    if (l.startsWith('>')) {
      let q = '';
      while (i < L.length && L[i].startsWith('>')) {
        q += L[i].replace(/^>\s?/, '') + ' ';
        i++;
      }
      h += `<blockquote>${A(q)}</blockquote>`;
      continue;
    }
    const ps = [l];
    i++;
    while (i < L.length && L[i].trim() && !/^(#|\||>|\s*[-*] |\s*\d+\. )/.test(L[i])) {
      ps.push(L[i]);
      i++;
    }
    h += `<p>${ps.map(A).join('<br>')}</p>`;
  }
  return `<div class="md">${h}</div>`;
}
