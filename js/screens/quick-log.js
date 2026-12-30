import { Haptic, Sfx } from '../device/sound.js';
import { daysSince } from '../lib/dates.js';
import { $, esc } from '../lib/dom.js';
import { weighSheet } from './progress/body.js';
import { cardioSheet } from './progress/cardio-sheets.js';
import { testForm } from './progress/test-sheets.js';
import { fmtW } from '../store/units.js';
import { Clock } from '../timers/clock.js';
import { lastBody } from '../training/body.js';
import { go } from '../ui/router.js';
import { closeSheet, sheet } from '../ui/sheet.js';

const QL_ICO = {
  weigh:
    '<path d="M5 20h14l-2-11H7zM9 9a3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  run: '<circle cx="13" cy="4" r="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 21l3-6 3 2v4M10 15l1-6 4 3h3M11 9l-4 2v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  test: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  watch:
    '<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4l3 2M9 2h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
};

function quickLog() {
  const lb = lastBody();
  const row = (id, ic, t, s) =>
    `<button class="ql-row" data-ql="${id}"><span class="ql-ico" aria-hidden="true"><svg viewBox="0 0 24 24">${QL_ICO[ic]}</svg></span><span class="t"><b>${t}</b>${s ? `<span>${s}</span>` : ''}</span></button>`;
  sheet(`<div class="sheet-h"><h2>Log</h2><button class="btn small" data-close>Close</button></div>
    <div class="ql">${row('weigh', 'weigh', 'Weigh in', lb && lb.bw ? `Last: ${esc(fmtW(lb.bw))}, ${daysSince(lb.date) === 0 ? 'today' : daysSince(lb.date) === 1 ? 'yesterday' : daysSince(lb.date) + ' days ago'}` : 'Bodyweight and waist')}
    ${row('run', 'run', 'Run or ruck', 'Distance and time, no GPS')}
    ${row('test', 'test', 'Test result', '2-mile, push-ups, plank, 1RM…')}
    <div class="ql-tools">${row('watch', 'watch', 'Stopwatch', '')}${row('combine', 'star', 'Combine', '')}</div></div>`);
  $('#sheetBody')
    .querySelector('.ql')
    .addEventListener('click', e => {
      const b = e.target.closest('[data-ql]');
      if (!b) return;
      const k = b.dataset.ql;
      closeSheet();
      Sfx.click();
      if (k === 'weigh') weighSheet();
      else if (k === 'run') cardioSheet();
      else if (k === 'test') testForm('two');
      else if (k === 'watch') Clock.start({ mode: 'up', label: 'Stopwatch' }, 'Stopwatch');
      else if (k === 'combine') go('#combine');
    });
}

document.addEventListener('click', e => {
  if (e.target.closest('#quickBtn')) {
    Haptic.tap();
    quickLog();
  }
});
