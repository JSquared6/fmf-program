import { $, esc } from '../../lib/dom.js';
import { HOUR_MS, MINUTE_MS } from '../../lib/time.js';
import { isDone, seqOf, SESS, trackOf } from '../../program/sessions.js';
import { TESTS } from '../../program/standards.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { showW, weightUnit } from '../../store/units.js';
import { workoutBurn } from '../../training/calories.js';
import { fmtVal } from '../../training/standards.js';
import { sessStart, sessVolume } from '../../training/workout-state.js';
import { sheet, sheetHead } from '../../ui/sheet.js';
import { sessPRs } from './check-set.js';

/* The sheet after a finished workout: time, calories, sets, results, new PRs, volume against last week, notes, what's next. */

const LONGEST_WORKOUT_MS = 6 * HOUR_MS; // more than this, and it was started on another visit
const SESSIONS_PER_WEEK = 5;
const PERCENT = 100;

/** How long the workout really took, in milliseconds; 0 when that isn't known. */
function realDuration(id) {
  const start = sessStart(id);
  const elapsed = start ? Date.now() - start : 0;
  return elapsed > 0 && elapsed < LONGEST_WORKOUT_MS ? elapsed : 0;
}

/** Tests and Combine scores saved in this workout: [name, result]. */
function resultsOf(id) {
  const tests = state.tests
    .filter(test => test.sid === id)
    .map(({ type, value }) => [TESTS[type].label, fmtVal(type, value)]);
  const [lastCombine] = state.combine.filter(score => score.sid === id).slice(-1);
  return lastCombine ? [...tests, ['Phantoms Combine', `${lastCombine.tot} / 36`]] : tests;
}

/** One big number with its name. */
const statHTML = (number, unit, name) =>
  `<div class="sum-stat"><b class="big-v">${number}${unit ? `<small> ${unit}</small>` : ''}</b><span>${name}</span></div>`;

/** Time, calories, and sets or results. */
function statsHTML(id, results, setCount) {
  const duration = realDuration(id);
  const isQuick = duration > 0 && duration < MINUTE_MS;
  const burn = workoutBurn(id, state.done[id]);
  let minutes = '—';
  if (isQuick) minutes = 'Under 1';
  else if (duration) minutes = String(Math.round(duration / MINUTE_MS));
  const calories = burn?.kcal && !isQuick ? `~${burn.kcal.toLocaleString('en-US')}` : '—';
  const work =
    results.length && !setCount
      ? statHTML(results.length, '', results.length === 1 ? 'Result' : 'Results')
      : statHTML(setCount, '', 'Sets');
  return (
    statHTML(minutes, duration ? 'min' : '', 'Time') +
    statHTML(calories, '', burn?.need ? 'kcal (needs a weigh-in)' : 'kcal (est.)') +
    work
  );
}

/** A card with rows, or nothing without rows. */
const cardHTML = (title, rows) =>
  rows.length
    ? `<section class="card mt10"><span class="eyebrow">${title}</span><div class="list">${rows.join('')}</div></section>`
    : '';

/** The records of this session. */
function recordsHTML(id) {
  const rows = [...(sessPRs.get(id) || [])].map(([name, { w: weight, r: reps }]) => {
    const set = weight ? `${esc(showW(weight))} × ${esc(reps)}` : `${esc(reps)} reps`;
    return `<div class="hrow"><span class="pr-tag">PR</span><div class="t"><b>${esc(name)}</b></div><span>${set}</span></div>`;
  });
  return cardHTML('New PRs', rows);
}

/** All the weight lifted, against the same day a week earlier. */
function volumeHTML(id, volume) {
  if (!volume) return '';
  const sequence = seqOf(id);
  const weekBefore = sequence[sequence.indexOf(id) - SESSIONS_PER_WEEK];
  const volumeBefore = weekBefore ? sessVolume(weekBefore).vol : 0;
  let change = '';
  if (volumeBefore) {
    const percent = Math.round(((volume - volumeBefore) / volumeBefore) * PERCENT);
    change = `<span class="${percent >= 0 ? 'c-ok' : 'muted'} ml8">${percent >= 0 ? '▲' : '▼'} ${Math.abs(percent)}% vs last week</span>`;
  }
  return `<div class="card row mt10"><span>Volume</span><span class="spacer"></span><b>${esc(showW(volume))} ${weightUnit()}</b>${change}</div>`;
}

/** This week: one mark per day, and the day just done fills in. */
function weekRow(id) {
  const { ids } = SESS[id].week;
  if (ids.length < 2) return '';
  const doneCount = ids.filter(isDone).length;
  const marks = ids.map(
    day =>
      `<i class="${isDone(day) ? 'ok' : ''}${day === id ? ' new' : ''}">${isDone(day) ? '✓' : ''}</i>`,
  );
  const text =
    doneCount === ids.length
      ? 'Week done. Every session.'
      : `${doneCount} of ${ids.length} this week`;
  return `<div class="wk-fin"><div class="wk-pips" aria-hidden="true">${marks.join('')}</div><span>${text}</span></div>`;
}

/** Shows the summary of a workout that was just finished. */
export function celebrate(id) {
  const session = SESS[id];
  const track = trackOf(session.track);
  const sequence = seqOf(id);
  const next = SESS[sequence[sequence.indexOf(id) + 1]];
  const { vol: volume, sets: setCount } = sessVolume(id);
  const results = resultsOf(id);
  const resultRows = results.map(
    ([name, result]) =>
      `<div class="hrow"><div class="t"><b>${esc(name)}</b></div><span>${esc(result)}</span></div>`,
  );
  const weekName = track.weeks.length > 1 ? ` · ${esc(session.week.label)}` : '';
  sheet(`${sheetHead('Workout done')}<p class="saved-msg" role="status">Done. Saved on this phone.</p>${weekRow(id)}
    <section class="card sum-card"><div class="eyebrow">${esc(track.name)}${weekName} · Session ${session.n}</div><h3 class="m0">${esc(session.day.session)}</h3>
      <div class="sum-row">${statsHTML(id, results, setCount)}</div></section>
    ${cardHTML('Saved to Progress', resultRows)}
    ${recordsHTML(id)}
    ${volumeHTML(id, volume)}
    <label class="f mt10">How did it go? (optional)<textarea class="notes" id="sumNotes">${esc(state.notes[id] || '')}</textarea></label>
    ${next ? `<a class="btn primary wide" href="#s/${next.id}" data-close>Next: ${esc(next.day.day)} · ${esc(next.day.session)}</a>` : ''}
    <a class="btn wide" href="#train" data-close>Back to Train</a>`);
  $('#sumNotes')?.addEventListener('input', event => {
    const { value } = event.target;
    state.notes[id] = value;
    save();
    const pageNotes = $('#sNotes');
    if (pageNotes) pageNotes.value = value;
  });
}
