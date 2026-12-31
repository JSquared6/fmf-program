import { fmtDate, today } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { md } from '../../ui/markdown.js';
import { render } from '../../ui/router.js';
import { liftForm } from '../progress/lift-sheet.js';
import { linkNames } from '../shared/links.js';
import { libraryTimers } from './library-timers.js';
/* #lib/<library>: Gut Checks, Hotel WODs and the WOD Library. #lib/<library>/<group>/<workout> is a single workout; groups and
   workouts go by their place in the book's list. */

/** The libraries: a name, and where in the book's data its groups are. */
export const LIBS = {
  gut: {
    name: 'Gut Check Library',

    /** The gut checks. Read when asked for, because the book's data loads later. */
    data: () => TY.gut,
  },
  hotel: {
    name: 'Hotel WODs',
    /** The hotel workouts. */
    data: () => TY.hotel,
  },
  wod: {
    name: 'WOD Library',
    /** The other workouts. */
    data: () => TY.wods,
  },
};

/** One line under a group, saying when it's for. */
const GROUP_NOTES = {
  'The Scheduled Seven': 'Already in your plan. Each one comes up on its scheduled day.',
  'Additional Gut Checks':
    'Yours any time you want a hard benchmark: between programs, on a long weekend, or to go above and beyond.',
};

/** The key of a workout in state.libDone. */
const workoutKey = (library, groupIndex, itemIndex) => `${library}-${groupIndex}-${itemIndex}`;

/** The page of one workout, with its timers and when it was done. */
function viewWorkout(library, groupIndex, itemIndex) {
  const { name, data } = LIBS[library];
  const { group, items } = data().groups[+groupIndex];
  const { title, md: text } = items[+itemIndex];
  const days = state.libDone[workoutKey(library, groupIndex, itemIndex)] || [];
  const doneText = `<span class="pill">✓ Done ${days.length}× · last ${fmtDate(days[days.length - 1])}</span>`;
  const context = { missing: new Set(), wi: 0, lift: null, links: true };
  return `<button class="back" data-back="#lib/${library}">← ${esc(name)}</button>
      <header class="s-head"><div class="eyebrow">${esc(group)}</div><h1>${esc(title)}</h1>
      ${days.length ? doneText : ''}</header>
      <div class="lib-timers">${libraryTimers(text, library)}</div>
      <div class="card">${linkNames(md(text, context))}</div>
      <div class="complete-bar"><div class="row"><button class="btn" id="libLift">+ Log a lift</button><button class="btn ok grow" id="libDone">✓ Done today</button></div></div>`;
}

const PURPOSE = /\*\*(?:Expect|Objective):\*\*\s*([^\n]+)/;

/** One group of workouts in a library's list. */
function groupHTML(library, { group, items }, groupIndex) {
  const note = GROUP_NOTES[group];
  const rows = items.map(({ title, md: text }, itemIndex) => {
    const isDone = state.libDone[workoutKey(library, groupIndex, itemIndex)]?.length;
    const purpose = PURPOSE.exec(text)?.[1] ?? '';
    return `<a class="li ${isDone ? 'done' : ''}" href="#lib/${library}/${groupIndex}/${itemIndex}"><div class="t"><b>${esc(title)}</b><span>${esc(purpose)}</span></div><span class="chev">›</span></a>`;
  });
  return `<div class="sec-h"><h2 class="h-group">${esc(group)}</h2></div>${note ? `<p class="muted group-note">${note}</p>` : ''}<div class="list">${rows.join('')}</div>`;
}

/** @param {string} library a key of LIBS @param {string} [groupIndex] only this group @param {string} [itemIndex] this workout */
export function viewLib(library, groupIndex, itemIndex) {
  if (groupIndex != null && itemIndex != null) return viewWorkout(library, groupIndex, itemIndex);
  const { name, data } = LIBS[library];
  const { about, groups } = data();
  const shown = groups.map((group, index) =>
    groupIndex == null || index === +groupIndex ? groupHTML(library, group, index) : '',
  );
  return `<button class="back" data-back="#more/workouts">← Additional Workouts</button><div class="cyc-head"><h2>${esc(name)}</h2></div>
    <details class="card m0 mt10 mb10"><summary><b>How to use it</b></summary>${md(about)}</details>
    ${shown.join('')}`;
}

/** Makes one workout of the library work: its timers and the button that marks it done. */
export function wireLibrary(library, groupIndex, itemIndex) {
  $('#libDone')?.addEventListener('click', () => {
    const key = workoutKey(library, groupIndex, itemIndex);
    state.libDone[key] = [...(state.libDone[key] || []), today()];
    save();
    render();
    toast('Logged as done today');
  });
  $('#libLift')?.addEventListener('click', liftForm);
}
