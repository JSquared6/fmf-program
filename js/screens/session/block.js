import { esc } from '../../lib/dom.js';
import { blockExName } from '../../program/sessions.js';
import { cfgSummary } from '../../program/timer-config.js';
import { askForm } from './ask-numbers.js';
import { exItem, lineItem, lineRounds } from './exercise-item.js';
import { testBox, testLine } from './test-boxes.js';
import { flowLink, linkNames } from '../shared/links.js';
import { timerBtn } from '../../timers/clock.js';
import { blockTests, isCombineBlk } from '../../training/block-tests.js';
import { effort, effortKind, noRpe, plainMax } from '../../training/effort.js';
import { annotate, liftOf } from '../../training/loads.js';
import { lineEx } from '../../training/logging-kinds.js';
import { HARD_RUN } from '../../training/readiness.js';
import { bodyweight } from '../../training/results.js';
import { blockTimer } from '../../training/timer-text.js';

// A block's key for logs[id]._bd: its letter, or one from its place in the session.
export const blockKey = (b, i) =>
  /^[A-Z]{1,2}$/.test(b.id || '') ? b.id : String.fromCharCode(65 + Math.min(25, i));

// The book's rest, as it reads on its own: "Rest 60 s", "Walk back to the start", "Start a set every 2 min", "No rest".
function restText(r) {
  r = String(r || '').trim();
  if (/^none\b/i.test(r)) return r.replace(/^none/i, 'No rest');
  return /^(walk|start|rest)\b/i.test(r) ? r[0].toUpperCase() + r.slice(1) : `Rest ${r}`;
}

// The short line a folded block shows: "4 rounds · Rest 60 s", or the minutes in its title.
function blockPresc(b) {
  const bits = [];
  if (b.rounds) bits.push(`${b.rounds} rounds`);
  else if (b.sets) bits.push(`${b.sets} sets`);
  if (b.rest)
    bits.push(
      restText(b.rest)
        .replace(/ \([^)]*\)$/, '')
        .replace(/^No rest\..*/, 'No rest'),
    );
  if (!bits.length) {
    const m =
      /(\d{1,3})\s*min\b/i.exec(b.title || '') ||
      /(\d{1,3})\s*min\b/i.exec(b.distance_or_time || '');
    if (m) bits.push(`${m[1]} min`);
  }
  return bits.join(' · ');
}

export function blockHTML(sid, b, ctx, i) {
  const id = b.id || '',
    bk = blockKey(b, i),
    title = plainMax(noRpe(b.title));
  ctx.asked = new Set();
  const tc = blockTimer(b),
    pr = blockPresc(b),
    isCb = isCombineBlk(b),
    bt = blockTests(b),
    rr = b.type === 'superset' || b.type === 'circuit' || /^Circuit\b/.test(b.title || ''); // the Combine has its own clock and scorer
  // supersets are named for the muscles they hit, so two can share a name: the folded row names the exercises too
  const exs = b.type !== 'exercise' && b.exercises ? b.exercises.map(x => x.name).join(' + ') : '';
  let h = `<section class="blk fold-blk" data-bi="${i}" data-bk="${bk}"${rr ? ' data-rr="1"' : ''}><div class="blk-h" data-open="${i}"><button class="blk-tick" data-bd="${bk}" aria-label="Block ${esc(id || bk)} done" aria-pressed="false">✓</button><span class="blk-id">${esc(id)}</span><div class="blk-t"><h3>${b.type === 'exercise' || /Flow|Routine/.test(b.title) ? flowLink(title) : linkNames(esc(title))}</h3>${pr ? `<span class="blk-pr muted">${esc(pr)}</span>` : ''}${exs ? `<span class="blk-ex muted">${esc(exs)}</span>` : ''}</div></div><div class="blk-body">${tc && !isCb && !(b.exercises || []).some(x => x.test) ? `<div class="blk-timer">${timerBtn(tc, noRpe(b.title))}<span class="muted">${esc(cfgSummary(tc))}</span></div>` : ''}`;
  const meta = [];
  if (b.type === 'superset' || b.type === 'circuit')
    meta.push(`${b.type === 'superset' ? 'Superset' : 'Circuit'} · ${esc(b.rounds)} rounds`);
  if (b.sets) meta.push(`${esc(b.sets)} sets`);
  if (b.rest) meta.push(esc(restText(b.rest)));
  if (b.cut) meta.push(esc(b.cut));
  if (b.rpe && b.type !== 'superset')
    meta.push(
      esc(
        effort(
          b.rpe,
          b.type === 'run'
            ? 'pace'
            : b.type === 'exercise'
              ? effortKind({ name: blockExName(b), reps: b.reps, load: b.load })
              : /^(?:Builder|Superset)|\(Ramp\)/.test(b.title)
                ? 'reps'
                : effortKind({ name: b.title }),
        ),
      ),
    );
  if (ctx.sick && HARD_RUN.test(b.title) && b.type !== 'warm_up')
    h += '<p class="hint m0">Sick today: skip this one.</p>';
  if (meta.length)
    h += `<div class="meta">${meta.map(x => `<span class="pill">${x}</span>`).join('')}</div>`;
  if (b.type === 'exercise') {
    ctx.lift = liftOf(b.title);
    const ex = { name: blockExName(b), reps: b.reps, rpe: '', load: b.load };
    h += exItem(sid, id, ex, b.sets, ctx, true, b.rest);
    if (b.note) h += `<div class="ex-sub">${linkNames(annotate(b.note, ctx))}</div>`;
  } else if (b.exercises) {
    b.exercises.forEach((ex, k) => {
      h += exItem(
        sid,
        `${id}:${k}`,
        ex,
        ex.test ? 1 : b.rounds,
        ctx,
        false,
        ex.test ? ex.rest : k === b.exercises.length - 1 ? b.rest : '',
      );
    });
    if (b.note) h += `<div class="ex-sub">${linkNames(annotate(b.note, ctx))}</div>`;
  } else if (b.type === 'run') {
    const rows = [
      ['Distance / time', b.distance_or_time],
      ['Pace', b.pace],
      ['Zone', b.zone],
      ['Indoors', b.indoors],
      ['Note', b.note],
    ].filter(r => r[1]);
    h += `<ul class="lines">${rows.map(([k, v]) => `<li><b>${k}:</b> ${linkNames(annotate(v, ctx))}</li>`).join('')}</ul>`;
  }
  if (b.lines && b.lines.length) {
    let li = '',
      items = '';
    const rounds = lineRounds(b);
    b.lines.forEach((l, k) => {
      if (bt.length && !(l = testLine(l))) return;
      const it = lineItem(sid, `${id}:L${k}`, l, ctx, rounds);
      if (it) items += it;
      else li += `<li>${linkNames(annotate(l, ctx))}</li>`;
    });
    if (li) h += `<ul class="lines">${li}</ul>`;
    // "25% of bodyweight for curls" in a sentence: ask here, since no exercise below does
    if (
      li &&
      !bodyweight() &&
      !ctx.asked.has('bw') &&
      b.lines.some(l => !lineEx(l) && /\d% (?:of )?(?:your )?(?:BW|bodyweight)\b/.test(l))
    ) {
      ctx.asked.add('bw');
      ctx.askedAny.add('bw');
      h += askForm('bw', '');
    }
    h += items;
  }
  h += bt.map(x => testBox(sid, x)).join('');
  return h + '</div></section>';
}

export const blockName = b =>
  plainMax(noRpe(b.title))
    .replace(/\s*\([^)]*\)$/, '')
    .replace(/ · \d+ min$/, '')
    .replace(/^Circuit: /, '');
