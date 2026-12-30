import { Awake } from '../../device/wake-lock.js';
import { $ } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { seqOf } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { sheet } from '../../ui/sheet.js';

// ⋯: screen on, auto rest, and moving to the previous or next session.
export function sessionMenu(id) {
  const seq = seqOf(id),
    pos = seq.indexOf(id),
    pv = seq[pos - 1],
    nx = seq[pos + 1];
  sheet(`<div class="sheet-h"><h2>Session options</h2><button class="btn small" data-close>Close</button></div>
    <div class="stack"><button class="btn wide tgl" id="awake" aria-pressed="${!!state.settings.keepAwake}">Screen stays on: ${state.settings.keepAwake ? 'On' : 'Off'}</button>
    <button class="btn wide tgl" id="autorest" aria-pressed="${!!state.settings.autoRest}">Auto rest timer: ${state.settings.autoRest ? 'On' : 'Off'}</button>
    <div class="grid2">${pv ? `<a class="btn" href="#s/${pv}" data-close>← Previous</a>` : '<span></span>'}${nx ? `<a class="btn" href="#s/${nx}" data-close>Skip to next →</a>` : ''}</div></div>`);
  const sb = $('#sheetBody');
  const aw = sb.querySelector('#awake'),
    ar = sb.querySelector('#autorest');
  aw.addEventListener('click', () => {
    state.settings.keepAwake = !state.settings.keepAwake;
    save();
    if (state.settings.keepAwake)
      Awake.on('page').then(ok => {
        if (!ok && !Awake.supported())
          toast(
            "This phone can't hold the screen on from a web app. Set Auto-Lock to Never while you train.",
          );
      });
    else Awake.off('page');
    aw.setAttribute('aria-pressed', state.settings.keepAwake);
    aw.textContent = `Screen stays on: ${state.settings.keepAwake ? 'On' : 'Off'}`;
  });
  ar.addEventListener('click', () => {
    state.settings.autoRest = !state.settings.autoRest;
    save();
    ar.setAttribute('aria-pressed', state.settings.autoRest);
    ar.textContent = `Auto rest timer: ${state.settings.autoRest ? 'On' : 'Off'}`;
  });
}
