import { $, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { SECONDS_PER_HOUR, SECONDS_PER_MINUTE } from '../../lib/time.js';
import { SHORTDAY } from '../../program/book.js';
import { isDone, MAIN, mainIds, pickup, SESS, trackOf } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { setTrainTrack } from '../../store/cycle-tab.js';
import { fmtMin, plannedBurn } from '../../training/calories.js';
import { clearAllDone, sessStarted } from '../../training/workout-state.js';
import { render } from '../../ui/router.js';
import { sheet, sheetHead } from '../../ui/sheet.js';
import { wireInstallBanner } from '../shared/install.js';
import { reminder, wireReminder } from './reminder.js';
import { hasWeekNotes, weekNotesHTML } from './week-notes.js';
/* #train: today's session, this week in one row, and at most one reminder. Nothing else goes here. The cycles, all 52 weeks and
   the next test are on Program map (program-map.js); Hotel WODs and extra work are under More. */

/** Shorter or longer than this is not a time to plan with, so Train doesn't say it. */
const SHORTEST_SHOWN = 20 * SECONDS_PER_MINUTE;
const LONGEST_SHOWN = 2 * SECONDS_PER_HOUR;

/** About how long the session takes. A very short or very long estimate is left out. */
function durationText(sid) {
  const seconds = plannedBurn(sid)?.sec;
  return seconds >= SHORTEST_SHOWN && seconds <= LONGEST_SHOWN
    ? `<p>${esc(`About ${fmtMin(seconds)}`)}</p>`
    : '';
}

/** The card of today's session, with how much of the program is done. */
function todayCard(sid) {
  const { day, week, track: trackKey } = SESS[sid];
  const track = trackOf(trackKey);
  const isOnRamp = track.key === 'onramp';
  const ids = isOnRamp ? track.ids : mainIds();
  const done = ids.filter(isDone).length;
  const percent = ((done / ids.length) * 100).toFixed(1);
  const weekName = track.weeks.length > 1 ? ` · ${esc(week.label)}` : '';
  return `<section class="pickup"><div class="eyebrow">Today · ${esc(track.name)}${weekName}</div>
      <h2>${esc(day.session)}</h2>
      ${durationText(sid)}
      <a class="btn primary wide" id="startBtn" href="#s/${sid}">${sessStarted(sid) ? 'Continue session' : 'Start session'}</a>
      <div class="progress" aria-hidden="true"><span data-pct="${percent}"></span></div>
      <div class="eyebrow">${done} of ${ids.length} ${isOnRamp ? 'On-Ramp sessions' : 'sessions'} done</div></section>`;
}

/** A day of this week. @param {string} next the session up next */
function dayLink(sid, next) {
  const { n: number, day } = SESS[sid];
  const isNext = sid === next;
  return `<a class="wk-day ${isDone(sid) ? 'done' : ''} ${isNext ? 'next' : ''}" href="#s/${sid}" aria-label="Session ${number}, ${esc(day.day)}: ${esc(day.session)}${isDone(sid) ? ', done' : ''}${isNext ? ', up next' : ''}"><b>${number}</b><i>${esc(SHORTDAY[day.day] || '')}</i></a>`;
}

/** The days of this week. */
function weekRow(sid) {
  const { week } = SESS[sid];
  if (!week?.ids?.length) return '';
  const notes = hasWeekNotes(week)
    ? `<button class="linkbtn" id="wkNotes">Week notes</button>`
    : '';
  return `<div class="sec-h minor"><h2>This week</h2>${notes}</div>
        <div class="wk-row">${week.ids.map(id => dayLink(id, sid)).join('')}</div>`;
}

/** For someone who finished: `mainIds()` is the whole year, or what was left of it from the week they started in. */
function completeCard() {
  const isWholeYear = mainIds() === MAIN;
  const text = isWholeYear
    ? {
        title: '52 weeks. Done.',
        what: 'Every session',
        again: 'year one more time',
      }
    : {
        title: 'You made it to the end.',
        what: 'Every session from the week you started',
        again: 'whole year from the Entry Week',
      };
  return `<section class="pickup"><div class="eyebrow">Program complete</div><h2>${text.title}</h2>
      <p>${text.what} is checked off. Your logs, PRs, and test results stay. Start again to clear the check marks and run the ${text.again}.</p>
      <button class="btn primary wide" id="restartAll">Start the program again</button></section>`;
}

/** @param {string} [trackKey] from an old #train/<cycle> link: Program map opens on that cycle */
export function viewTrain(trackKey) {
  if (trackKey) setTrainTrack(trackKey);
  const head = `<div class="page-h"><h1>Train</h1><a class="btn small" id="mapBtn" href="#map">Program map</a></div>`;
  const next = pickup();
  let body = '';
  if (mainIds().every(isDone)) body = completeCard();
  else if (next) body = todayCard(next) + weekRow(next);
  return head + body + reminder();
}

/** The sheet with this week's notes. */
function weekNotesSheet(week) {
  sheet(`${sheetHead(week.label || 'Week notes')}
    ${week.running ? `<p class="muted m0">${esc(week.running)}</p>` : ''}${weekNotesHTML(week)}`);
}

/** Clears every check mark and starts at the Entry Week. */
function restartProgram() {
  clearAllDone();
  save();
  setTrainTrack('entry');
  toast('Program restarted. Logs and PRs kept.');
  render();
}

/** Makes Train work. */
export function wireTrain() {
  wireInstallBanner();
  wireReminder();
  $('#wkNotes')?.addEventListener('click', () => {
    const next = pickup();
    if (next) weekNotesSheet(SESS[next].week);
  });
  $('#restartAll')?.addEventListener('click', event =>
    confirmTap(event.currentTarget, 'Tap again to start over', restartProgram),
  );
}
