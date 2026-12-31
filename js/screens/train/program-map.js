import { $, $$, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { plural } from '../../lib/words.js';
import { SHORTDAY } from '../../program/book.js';
import { isDone, pickup, seqOf, SESS, trackOf, TRACKS } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { setTrainTrack, trainTrack } from '../../store/cycle-tab.js';
import { state } from '../../store/state.js';
import { letGo } from '../../training/workout-state.js';
import { render } from '../../ui/router.js';
import { hasWeekNotes, weekNotesHTML } from './week-notes.js';
/* #map: every cycle, week and session of the program, and the next test. */

const IS_TEST = /Phantoms Combine|\bTest\b|Retest/;
const LOOKS_LIKE_TEST = /combine|test/i; // these get their own color in the grid
const SESSIONS_PER_WEEK = 5;

/** The next session with a test in it, and how many sessions away it is. */
function nextTest(from) {
  const ids = seqOf(from);
  const start = ids.indexOf(from);
  const found = ids.findIndex(
    (id, i) => i >= start && !isDone(id) && IS_TEST.test(SESS[id].day.session),
  );
  return found < 0 ? null : { sid: ids[found], away: found - start };
}

/** How far away a session is, in words. */
function whenText(sessions) {
  if (!sessions) return 'today';
  if (sessions < SESSIONS_PER_WEEK) return `in ${plural(sessions, 'session')}`;
  return `in about ${plural(Math.round(sessions / SESSIONS_PER_WEEK), 'week')}`;
}

/** The line that says when the next test is. */
function nextTestLine() {
  const next = pickup();
  const test = next && nextTest(next);
  return test
    ? `<p class="next-test m0">Next test: <a class="linkbtn" href="#s/${test.sid}">${esc(SESS[test.sid].day.session)}</a>, ${esc(whenText(test.away))}</p>`
    : '';
}

/** How many sessions of the track are done. */
const doneIn = track => track.ids.filter(isDone).length;

/** One tab above the weeks: a track and how far along it is. */
const cycleTab = track =>
  `<button class="cyc" role="tab" data-track="${track.key}" aria-pressed="${track.key === trainTrack}"><small>${esc(track.short)}</small><b>${esc(track.name)}</b><small>${doneIn(track)}/${track.ids.length} done</small></button>`;

/** True for a training cycle, false for the On-Ramp and the Entry Week. */
const isCycle = track => track.key.startsWith('c');

/** The track's name, its goal and its reset button. */
function trackHead(track) {
  const reset = doneIn(track)
    ? `<button class="btn small ghost" id="resetTrack">Reset ${esc(isCycle(track) ? 'cycle' : track.name)}</button>`
    : '';
  return `<div class="cyc-head"><div class="row"><h2>${esc(track.name)}</h2><span class="spacer"></span>${reset}</div>
    <p>${esc(track.objective || '')}</p></div>`;
}

/** One session. It shows if it's done, if it's next, and if it's a test. */
function sessionLink(sid) {
  const { n: number, day } = SESS[sid];
  const name = esc(day.session);
  const isTest = LOOKS_LIKE_TEST.test(day.session);
  return `<a class="sess ${isDone(sid) ? 'done' : ''} ${sid === pickup() ? 'next' : ''} ${isTest ? 'test' : ''}" href="#s/${sid}" title="${name}" aria-label="Session ${number}, ${esc(day.day)}: ${name}${isDone(sid) ? ', done' : ''}"><b>${number}</b><i>${SHORTDAY[day.day] || ''}</i></a>`;
}

/** One week with its sessions and its notes. */
function weekBlock(week, index, isOnlyWeek) {
  const label = isOnlyWeek ? '' : `<b>${esc(week.label)}</b>`;
  const running = week.running ? `<span class="muted">${esc(week.running)}</span>` : '';
  const notesButton = hasWeekNotes(week)
    ? `<button class="wk-info" data-wk="${index}" aria-expanded="false">Week notes</button>`
    : '';
  return `<div><div class="wk-h">${label}${running}${notesButton}</div>
      <div class="days">${week.ids.map(sessionLink).join('')}
      <div class="weekend" id="wk-${index}" hidden>${weekNotesHTML(week)}</div></div></div>`;
}

/** @param {string} [trackKey] the cycle to open; without it, the last one opened or the one the user is in */
export function viewMap(trackKey) {
  const next = pickup();
  if (trackKey) setTrainTrack(trackKey);
  if (!trainTrack) setTrainTrack(next ? SESS[next].track : 'entry');
  const track = trackOf(trainTrack);
  const weeks = track.weeks.map((week, i) => weekBlock(week, i, track.weeks.length === 1));
  return `<button class="back" data-back="#train">← Train</button><div class="cyc-head"><h2>Program map</h2><p>Every cycle and session. Tap a number to open it.</p></div>${nextTestLine()}<div class="cycles" role="tablist" aria-label="Cycles">${TRACKS.map(cycleTab).join('')}</div>${trackHead(track)}<div class="weeks">${weeks.join('')}</div>`;
}

/** Scrolls the row of cycles so the open one is in the middle. */
function centerOpenTab(row) {
  const tab = $('.cyc[aria-pressed="true"]', row);
  if (!tab) return;
  row.scrollLeft = tab.offsetLeft - row.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
}

/** Opens or closes a week's notes. */
function toggleWeekNotes({ currentTarget: button }) {
  const notes = $(`#wk-${button.dataset.wk}`);
  notes.hidden = !notes.hidden;
  button.setAttribute('aria-expanded', !notes.hidden);
  button.textContent = notes.hidden ? 'Week notes' : 'Hide notes';
}

/** Clears the check marks of the open track. */
function resetOpenTrack() {
  const ids = new Set(trackOf(trainTrack).ids);
  ids.forEach(id => delete state.done[id]);
  letGo(id => ids.has(id));
  save();
  toast('Check marks cleared');
  render();
}

/** Makes #map work: its row of cycles, the notes of each week, and clearing the check marks of a cycle. */
export function wireMap() {
  const row = $('.cycles');
  centerOpenTab(row);
  row.addEventListener('click', event => {
    const tab = event.target.closest('.cyc');
    if (!tab) return;
    setTrainTrack(tab.dataset.track);
    render();
  });
  $$('.wk-info').forEach(button => button.addEventListener('click', toggleWeekNotes));
  $('#resetTrack')?.addEventListener('click', event =>
    confirmTap(event.currentTarget, 'Tap again to clear this cycle', resetOpenTrack),
  );
}
