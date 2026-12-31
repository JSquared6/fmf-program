import { fmtDate, formDay, today } from '../../lib/dates.js';
import { $, $$, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { trimN, typedNumber } from '../../lib/numbers.js';
import { uid } from '../../lib/objects.js';
import { mmss, parseDur, SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from '../../lib/time.js';
import { askPersist } from '../../storage/persist.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { fmtW, fromW, isKg, KM_PER_MILE, weightUnit } from '../../store/units.js';
import { cardioBurn, fmtKcal } from '../../training/calories.js';
import { render } from '../../ui/router.js';
import { closeSheet, sheet, sheetHead } from '../../ui/sheet.js';
/* Runs and rucks: the form to log one, the list, and the sheet of a single one. */

const HUNDREDTHS = 100;
const TWO_DIGITS = 2;

/** What a form takes: miles, seconds, miles an hour and pounds. Beyond these it was a slip of the thumb. */
const SANE = {
  miles: { least: 0.1, most: 100 },
  seconds: { least: SECONDS_PER_MINUTE, most: 24 * SECONDS_PER_HOUR },
  fastest: 16,
  pack: { least: 1, most: 200 },
};

/** True when a value is within its limits. */
const isBetween = (value, { least, most }) => value >= least && value <= most;

/** Rounds to two decimals. */
const toHundredths = value => Math.round(value * HUNDREDTHS) / HUNDREDTHS;

/** The word for a run or a ruck. */
const kindWord = kind => (kind === 'ruck' ? 'Ruck' : 'Run');

/** One half of the switch between run and ruck. */
const kindButton = (kind, picked) =>
  `<button type="button" data-v="${kind}" aria-pressed="${kind === picked}">${kindWord(kind)}</button>`;

/** The words and examples of the form, for the user's units. */
const formWords = () =>
  isKg()
    ? { distance: 'km', distanceExample: '5', packExample: '20' }
    : { distance: 'miles', distanceExample: '3.1', packExample: '45' };

/** The form for a run or a ruck. */
function formHTML(kind) {
  const { distance, distanceExample, packExample } = formWords();
  return `${sheetHead('Log a Run or Ruck')}
    <form class="stack" id="cForm" autocomplete="off"><div class="seg" id="cKind">${kindButton('run', kind)}${kindButton('ruck', kind)}</div>
    <div class="grid2"><label class="f">Distance (${distance})<input id="cDist" type="text" inputmode="decimal" placeholder="${distanceExample}"></label><label class="f">Time<input id="cTime" type="text" inputmode="numeric" placeholder="28:30"></label></div>
    <label class="f" id="cPackW" ${kind === 'ruck' ? '' : 'hidden'}>Pack weight (${weightUnit()})<input id="cPack" type="text" inputmode="decimal" placeholder="${packExample}"></label>
    <label class="f">Date<input type="date" id="cDate" value="${today()}" max="${today()}"></label>
    <p class="muted fs12 m0">Time as minutes and seconds (28:30) or hours (1:05:00). Calories burned are estimated from it.</p>
    <button class="btn primary wide">Save</button></form>`;
}

/** Reads the form. @returns {{ run?: any, problem?: string }} the run, or what is wrong with it */
function readForm(kind) {
  const distance = +typedNumber($('#cDist').value);
  const miles = isKg() ? distance / KM_PER_MILE : distance;
  const seconds = parseDur($('#cTime').value);
  if (!isBetween(miles, SANE.miles)) return { problem: 'Check the distance' };
  if (!isBetween(seconds, SANE.seconds)) return { problem: 'Check the time, for example 28:30' };
  if (miles / (seconds / SECONDS_PER_HOUR) > SANE.fastest)
    return { problem: 'That pace is faster than a world record. Check the time.' };
  const typedPack = typedNumber($('#cPack').value);
  const pack = typedPack ? +fromW(typedPack) : null;
  if (kind === 'ruck' && typedPack && !isBetween(pack, SANE.pack))
    return { problem: 'Check the pack weight' };
  const date = formDay($('#cDate').value);
  if (!date) return { problem: 'Check the date' };
  const run = { id: uid(), date, kind, mi: toHundredths(miles), sec: Math.round(seconds) };
  if (kind === 'ruck') run.pack = pack;
  return { run };
}

/** The estimated calories, or nothing when a weigh-in is missing. */
const burnText = burn => (burn.need ? '' : ` · ${fmtKcal(burn.kcal)} (est.)`);

/** Opens the form. @param {'run'|'ruck'} [startKind] */
export function cardioSheet(startKind) {
  let kind = startKind === 'ruck' ? 'ruck' : 'run';
  sheet(formHTML(kind));
  $('#cKind').addEventListener('click', event => {
    const picked = event.target.closest('button');
    if (!picked) return;
    kind = picked.dataset.v;
    $$('#cKind button').forEach(button => button.setAttribute('aria-pressed', button === picked));
    $('#cPackW').hidden = kind !== 'ruck';
  });
  $('#cForm').addEventListener('submit', event => {
    event.preventDefault();
    const { run, problem } = readForm(kind);
    if (problem) {
      toast(problem);
      return;
    }
    state.cardio.push(run);
    save();
    askPersist();
    closeSheet();
    render();
    toast(`${kindWord(kind)} saved${burnText(cardioBurn(run))}`);
  });
}

/** Seconds as "42:30", or with hours as "1:05:00". */
function durationText(seconds) {
  if (seconds < SECONDS_PER_HOUR) return mmss(seconds);
  /** A number with a zero in front if needed. */
  const twoDigits = number => String(number).padStart(TWO_DIGITS, '0');
  const minutes = Math.floor((seconds % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  return `${Math.floor(seconds / SECONDS_PER_HOUR)}:${twoDigits(minutes)}:${twoDigits(seconds % SECONDS_PER_MINUTE)}`;
}

/** What a run says in a list: distance, time, date, pace, pack and estimated calories. */
function runText(run) {
  const { mi: miles, sec: seconds, kind, date, pack } = run;
  const [distance, unit] = isKg() ? [miles * KM_PER_MILE, 'km'] : [miles, 'mi'];
  const packText = kind === 'ruck' && pack ? ` · ${esc(fmtW(pack))} pack` : '';
  const pace = `${mmss(seconds / distance)}/${unit}`;
  return `<div class="t"><b>${kindWord(kind)} · ${esc(`${trimN(toHundredths(distance))} ${unit}`)} in ${esc(durationText(seconds))}</b><span>${fmtDate(date)} · ${esc(pace)}${packText}${burnText(cardioBurn(run))}</span></div>`;
}

/** Every run and ruck as a row, newest first. A tap opens its sheet, where it can be deleted. */
export const cardioList = () =>
  [...state.cardio]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(
      run =>
        `<button class="hrow li-btn" data-run="${esc(run.id)}">${runText(run)}<span class="chev">›</span></button>`,
    )
    .join('');

/** The sheet of one run or ruck, with its Delete button. */
export function runSheet(id) {
  const run = state.cardio.find(other => other.id === id);
  if (!run) return;
  const needsWeighIn = cardioBurn(run).need;
  sheet(`${sheetHead(kindWord(run.kind))}
    <div class="list"><div class="hrow">${runText(run)}</div></div>${needsWeighIn ? '<p class="muted fs13 m0">Add a weigh-in to see calories burned.</p>' : ''}
    <button class="btn wide" id="cDel" data-delc="${esc(id)}">Delete this ${kindWord(run.kind).toLowerCase()}</button>`);
  $('#cDel').addEventListener('click', event =>
    confirmTap(event.currentTarget, 'Tap again to delete', () => {
      state.cardio = state.cardio.filter(other => other.id !== id);
      save();
      closeSheet();
      render();
      toast('Deleted');
    }),
  );
}
