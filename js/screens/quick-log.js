import { Haptic, Sfx } from '../device/sound.js';
import { daysSince } from '../lib/dates.js';
import { $, esc } from '../lib/dom.js';
import { fmtW } from '../store/units.js';
import { Clock } from '../timers/clock.js';
import { lastBody } from '../training/body.js';
import { go } from '../ui/router.js';
import { closeSheet, sheet, sheetHead } from '../ui/sheet.js';
import { cardioSheet } from './progress/cardio-sheets.js';
import { testForm } from './progress/test-sheets.js';
import { weighSheet } from './progress/weigh-in-sheet.js';
/* The Log tab: a sheet with the things to log outside a workout. */

const QUICK_LOG_ICONS = {
  weigh:
    '<path d="M5 20h14l-2-11H7zM9 9a3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  run: '<circle cx="13" cy="4" r="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 21l3-6 3 2v4M10 15l1-6 4 3h3M11 9l-4 2v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  test: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  watch:
    '<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4l3 2M9 2h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  combine:
    '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
};

const DEFAULT_TEST = 'two'; // the 2-mile run

const ACTIONS = {
  /** The weigh-in form. */
  weigh: () => weighSheet(),
  /** The form for a run or a ruck. */
  run: () => cardioSheet(),
  /** The test form. */
  test: () => testForm(DEFAULT_TEST),
  /** A stopwatch, already running. */
  watch: () => Clock.start({ mode: 'up', label: 'Stopwatch' }, 'Stopwatch'),
  /** The Combine. */
  combine: () => go('#combine'),
};

/** One row of the sheet. */
const quickLogRow = (action, title, detail = '') =>
  `<button class="ql-row" data-ql="${action}"><span class="ql-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${QUICK_LOG_ICONS[action]}</svg></span><span class="t"><b>${title}</b>${detail && `<span>${detail}</span>`}</span></button>`;

/** "Last: 185 lb, 3 days ago" */
function lastWeighIn() {
  const last = lastBody();
  if (!last?.bw) return 'Bodyweight and waist';
  const days = daysSince(last.date);
  const when = ['today', 'yesterday'][days] ?? `${days} days ago`;
  return `Last: ${esc(fmtW(last.bw))}, ${when}`;
}

/** Opens the sheet of the Log tab. */
function quickLog() {
  sheet(`${sheetHead('Log')}
    <div class="ql">${quickLogRow('weigh', 'Weigh in', lastWeighIn())}
    ${quickLogRow('run', 'Run or ruck', 'Distance and time, no GPS')}
    ${quickLogRow('test', 'Test result', '2-mile, push-ups, plank, 1RM…')}
    <div class="ql-tools">${quickLogRow('watch', 'Stopwatch')}${quickLogRow('combine', 'Combine')}</div></div>`);
  $('#sheetBody .ql').addEventListener('click', event => {
    const row = event.target.closest('[data-ql]');
    if (!row) return;
    closeSheet();
    Sfx.click();
    ACTIONS[row.dataset.ql]();
  });
}

document.addEventListener('click', event => {
  if (!event.target.closest('#quickBtn')) return;
  Haptic.tap();
  quickLog();
});
