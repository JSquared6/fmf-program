import { $, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { inline } from '../../lib/inline-text.js';
import { SHORTDAY } from '../../program/book.js';
import { MAIN, SESS, isDone, mainIds, pickup, trackOf } from '../../program/sessions.js';
import { wireInstallBanner } from '../shared/install.js';
import { flowAttr } from '../shared/links.js';
import { reminder, wireReminder } from './reminder.js';
import { save } from '../../storage/save.js';
import { setTrainTrack } from '../../store/cycle-tab.js';
import { fmtMin, plannedBurn } from '../../training/calories.js';
import { clearAllDone, sessStarted } from '../../training/workout-state.js';
import { render } from '../../ui/router.js';
import { sheet } from '../../ui/sheet.js';

export function viewTrain(trackKey) {
  if (trackKey) setTrainTrack(trackKey); // old #train/<cycle> links: Program map opens on that cycle
  const nx = pickup();
  const main = mainIds(),
    allDone = main.every(isDone);
  let h = `<div class="page-h"><h1>Train</h1><a class="btn small" id="mapBtn" href="#map">Program map</a></div>`;
  if (allDone) {
    h += `<section class="pickup"><div class="eyebrow">Program complete</div><h2>${main === MAIN ? '52 weeks. Done.' : 'You made it to the end.'}</h2>
      <p>${main === MAIN ? 'Every session' : 'Every session from the week you started'} is checked off. Your logs, PRs, and test results stay. Start again to clear the check marks and run the ${main === MAIN ? 'year one more time' : 'whole year from the Entry Week'}.</p>
      <button class="btn primary wide" id="restartAll">Start the program again</button></section>`;
  } else if (nx) {
    const s = SESS[nx],
      tr = trackOf(s.track),
      started = sessStarted(nx),
      ids = tr.key === 'onramp' ? tr.ids : main,
      nDone = ids.filter(isDone).length;
    const pl = plannedBurn(nx),
      min = pl && pl.sec >= 1200 && pl.sec <= 7200 ? `About ${fmtMin(pl.sec)}` : '';
    h += `<section class="pickup"><div class="eyebrow">Today · ${esc(tr.name)}${tr.weeks.length > 1 ? ' · ' + esc(s.week.label) : ''}</div>
      <h2>${esc(s.day.session)}</h2>
      ${min ? `<p>${esc(min)}</p>` : ''}
      <a class="btn primary wide" id="startBtn" href="#s/${nx}">${started ? 'Continue session' : 'Start session'}</a>
      <div class="progress" aria-hidden="true"><span data-pct="${((nDone / ids.length) * 100).toFixed(1)}"></span></div>
      <div class="eyebrow">${nDone} of ${ids.length} ${ids === main ? 'sessions' : 'On-Ramp sessions'} done</div></section>`;
    // This week, one row: tap a day to open it
    const wk = s.week;
    if (wk && wk.ids && wk.ids.length) {
      const info = wk.notes.length || wk.weekend.length || wk.running;
      h += `<div class="sec-h minor"><h2>This week</h2>${info ? `<button class="linkbtn" id="wkNotes">Week notes</button>` : ''}</div>
        <div class="wk-row">${wk.ids
          .map(id => {
            const x = SESS[id];
            return `<a class="wk-day ${isDone(id) ? 'done' : ''} ${id === nx ? 'next' : ''}" href="#s/${id}" aria-label="Session ${x.n}, ${esc(x.day.day)}: ${esc(x.day.session)}${isDone(id) ? ', done' : ''}${id === nx ? ', up next' : ''}"><b>${x.n}</b><i>${esc(SHORTDAY[x.day.day] || '')}</i></a>`;
          })
          .join('')}</div>`;
    }
  }
  h += reminder();
  return h;
}

function weekNotesSheet(w) {
  sheet(`<div class="sheet-h"><h2>${esc(w.label || 'Week notes')}</h2><button class="btn small" data-close>Close</button></div>
    ${w.running ? `<p class="muted m0">${esc(w.running)}</p>` : ''}${w.notes.map(n => `<p>${inline(n)}</p>`).join('')}${w.weekend.map(n => `<p>${weekendLinks(n)}</p>`).join('')}`);
}

// "Weekend Mobility Routine" in the week notes opens the routine, and its Deep Flow opens on its own.
export function weekendLinks(n) {
  return inline(n).replace(
    /Weekend Mobility Routine|Deep Flow \d/g,
    m => `<span class="ex-link" role="button" tabindex="0" ${flowAttr(m)}>${m}</span>`,
  );
}

export const wireTrain = () => {
  const v = $('#view');
  wireInstallBanner();
  wireReminder();
  const wn = $('#wkNotes');
  if (wn)
    wn.addEventListener('click', () => {
      const nx = pickup();
      if (nx) weekNotesSheet(SESS[nx].week);
    });
  const ra = $('#restartAll');
  if (ra)
    ra.addEventListener('click', () =>
      confirmTap(ra, 'Tap again to start over', () => {
        clearAllDone();
        save();
        setTrainTrack('entry');
        toast('Program restarted. Logs and PRs kept.');
        render();
      }),
    );
};
