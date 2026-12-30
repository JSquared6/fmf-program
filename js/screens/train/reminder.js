import { daysSince, fmtDate, today } from '../../lib/dates.js';
import { $ } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { SESS, pickup } from '../../program/sessions.js';
import { weighSheet } from '../progress/body.js';
import { testForm } from '../progress/test-sheets.js';
import { exportData } from '../settings/backup.js';
import { backupDue } from '../shared/backup-reminder.js';
import { installBanner } from '../shared/install.js';
import { entryCount } from '../../storage/persist.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { render } from '../../ui/router.js';

function nudgeList() {
  const st = state.settings,
    out = [];
  if (!st.welcomed || st.sample) return out;
  const t = today(),
    shown = k => st.nudged[k] !== t;
  // no test results yet: the program's loads come from them (On-Ramp needs none)
  const nx = pickup(),
    testing = nx && ['entry', 'onramp'].includes(SESS[nx].track); // Today is already the Entry Week tests
  if (
    !st.assessDismissed &&
    !testing &&
    st.start !== 'onramp' &&
    !state.tests.length &&
    !state.combine.length
  )
    out.push({
      k: 'assess',
      b: 'No test results yet',
      s: 'Your weights are worked out from them.',
      act: '<button class="btn small" data-logtest>Log a test</button>',
      x: "Dismiss: I won't be reminded again",
    });
  if (backupDue() && shown('backup')) {
    const n = entryCount() - st.entriesAtBackup,
      last = st.lastBackup;
    out.push({
      k: 'backup',
      b: 'Back up your training',
      s: last
        ? n >= 100
          ? `${n} new entries since ${fmtDate(last)}.`
          : `Last backup ${fmtDate(last)}.`
        : 'It lives only on this phone.',
      act: '<button class="btn small" data-bk>Back up</button>',
      x: 'Hide until tomorrow',
    });
  }
  const lastWeigh = state.body.reduce((m, x) => (x.date > m ? x.date : m), '');
  if (st.remindWeigh && shown('weigh') && daysSince(lastWeigh) >= st.remindWeighDays)
    out.push({
      k: 'weigh',
      b: 'Weigh-in due',
      s: lastWeigh
        ? `Last one ${fmtDate(lastWeigh)}.`
        : 'Some of your weights are worked out from it.',
      act: '<button class="btn small" data-weigh>Weigh in</button>',
      x: 'Hide until tomorrow',
    });
  return out;
}

// One reminder at a time, under today's session. Hiding one keeps the next one quiet for a few hours, so they never queue up.
const QUIET = 3 * 36e5; // kept on this phone, so closing the app doesn't bring the next one up early

let quietUntil = (() => {
  try {
    const t = +localStorage.getItem('fmf-quiet');
    return t <= Date.now() + QUIET ? t || 0 : 0;
  } catch (e) {
    return 0;
  }
})();

export function reminder() {
  if (Date.now() < quietUntil) return '';
  const x = nudgeList()[0];
  if (!x) return installBanner();
  return `<div class="nudge" data-k="${x.k}"><div class="t"><b>${x.b}</b><span>${x.s}</span></div>${x.act}<button class="x" data-nx="${x.k}" aria-label="${x.x}">✕</button></div>`;
}

export function wireReminder() {
  const box = $('.nudge');
  if (!box) return;
  box.addEventListener('click', e => {
    const x = e.target.closest('[data-nx]');
    if (x) {
      const k = x.dataset.nx;
      quietUntil = Date.now() + QUIET;
      try {
        localStorage.setItem('fmf-quiet', quietUntil);
      } catch (e) {}
      if (k === 'assess') {
        state.settings.assessDismissed = true;
        toast('Got it. Log tests any time with the ＋ button.');
      } else state.settings.nudged[k] = today();
      save();
      render();
      return;
    }
    if (e.target.closest('[data-logtest]')) testForm();
    if (e.target.closest('[data-weigh]')) weighSheet();
    if (e.target.closest('[data-bk]')) exportData();
  });
}
