import { Awake } from '../../device/wake-lock.js';
import { $ } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { seqOf } from '../../program/sessions.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { sheet, sheetHead } from '../../ui/sheet.js';

const AWAKE_LABEL = 'Screen stays on';
const AUTO_REST_LABEL = 'Auto rest timer';

/** The word on a switch. */
const onOff = isOn => (isOn ? 'On' : 'Off');

/** One switch in the menu. */
const toggleHTML = (id, label, isOn) =>
  `<button class="btn wide tgl" id="${id}" aria-pressed="${!!isOn}">${label}: ${onOff(isOn)}</button>`;

/** Makes a button switch a setting on and off. */
function wireToggle(id, label, setting, afterwards) {
  const button = $(`#sheetBody #${id}`);
  button.addEventListener('click', () => {
    const isOn = !state.settings[setting];
    state.settings[setting] = isOn;
    save();
    afterwards?.(isOn);
    button.setAttribute('aria-pressed', isOn);
    button.textContent = `${label}: ${onOff(isOn)}`;
  });
}

/** Keeps the screen on, or says how to do it on a phone that can't. */
async function keepScreenOn(isOn) {
  if (!isOn) {
    Awake.off('page');
    return;
  }
  const isHeld = await Awake.on('page');
  if (!isHeld && !Awake.supported())
    toast(
      "This phone can't hold the screen on from a web app. Set Auto-Lock to Never while you train.",
    );
}

/** The ⋯ menu of a workout: screen on, auto rest, and the previous or next session. */
export function sessionMenu(id) {
  const sequence = seqOf(id);
  const place = sequence.indexOf(id);
  const previous = sequence[place - 1];
  const next = sequence[place + 1];
  sheet(`${sheetHead('Session options')}
    <div class="stack">${toggleHTML('awake', AWAKE_LABEL, state.settings.keepAwake)}
    ${toggleHTML('autorest', AUTO_REST_LABEL, state.settings.autoRest)}
    <div class="grid2">${previous ? `<a class="btn" href="#s/${previous}" data-close>← Previous</a>` : '<span></span>'}${next ? `<a class="btn" href="#s/${next}" data-close>Skip to next →</a>` : ''}</div></div>`);
  wireToggle('awake', AWAKE_LABEL, 'keepAwake', keepScreenOn);
  wireToggle('autorest', AUTO_REST_LABEL, 'autoRest');
}
