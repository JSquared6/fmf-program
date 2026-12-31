import { APP_VERSION } from '../../config.js';
import { isStandalone } from '../../device/platform.js';
import { fmtDate } from '../../lib/dates.js';
import { esc } from '../../lib/dom.js';
import { hasData } from '../../storage/persist.js';
import { state } from '../../store/state.js';
import { canCompress, storageLine } from './backup.js';
import { undoDate } from './import.js';
/* The cards of the Settings screen. settings.js handles the taps. */

/** Marks the picked button. */
const pressed = isOn => `aria-pressed="${isOn}"`;

/** Pounds or kilograms. */
const unitsCard = ({ units }) =>
  `<div class="card stack"><b>Units</b><div class="seg" id="setU"><button data-v="lb" ${pressed(units === 'lb')}>Pounds (lb)</button><button data-v="kg" ${pressed(units === 'kg')}>Kilograms (kg)</button></div><p class="muted m0 fs13">Switching converts how everything shows. Nothing you logged changes.</p></div>`;

/** Male or female standards. */
const genderCard = ({ bracket }) =>
  `<div class="card stack"><b>Gender</b><div class="seg" id="setBr"><button data-v="M" ${pressed(bracket === 'M')}>Male</button><button data-v="F" ${pressed(bracket === 'F')}>Female</button></div><p class="muted note">Sets your Combine bracket: loads, scoring, and target standards.</p></div>`;

const WEIGH_IN_EVERY = [
  { days: 1, name: 'day' },
  { days: 3, name: '3 days' },
  { days: 7, name: 'week' },
  { days: 14, name: '2 weeks' },
];

/** The weigh-in reminder, and how often it comes. */
function remindersCard({ remindWeigh, remindWeighDays }) {
  const options = WEIGH_IN_EVERY.map(
    ({ days, name }) =>
      `<option value="${days}" ${remindWeighDays === days ? 'selected' : ''}>${name}</option>`,
  );
  return `<div class="card stack"><b>Reminders</b><p class="muted note">Shown on the Train screen when you open the app. They can't alert you while the app is closed.</p>
      <label class="tgl-row"><input type="checkbox" id="rWeigh" ${remindWeigh ? 'checked' : ''}><span>Weigh-in, every <select id="rWeighD" aria-label="Weigh-in reminder interval">${options.join('')}</select></span></label></div>`;
}

/** The tips on or off, and a button to see them again. */
const tipsCard = ({ tips }) =>
  `<div class="card stack"><b>Tips</b><label class="tgl-row"><input type="checkbox" id="tipsOn" ${tips ? 'checked' : ''}><span>Show tips the first time you open a screen</span></label>
      <button class="btn small" id="tipsAgain">Show all tips again</button></div>`;

/** The sounds on or off. */
const soundCard = ({ sound }) =>
  `<div class="card stack"><b>Sound effects</b><label class="tgl-row"><input type="checkbox" id="sfxOn" ${sound ? 'checked' : ''}><span>Clicks, the rest-over chime, timer beeps and celebrations</span></label>
      <p class="muted m0 fs13">Made on the phone, nothing downloaded. Vibration still works on phones that have it.</p></div>`;

const THEMES = { system: 'System', dark: 'Dark', light: 'Light' };

/** The app's colors: light, dark or as the phone. */
function themeCard({ theme }) {
  const buttons = Object.entries(THEMES).map(
    ([key, name]) =>
      `<button class="btn small ${theme === key ? 'primary' : ''}" data-v="${key}">${name}</button>`,
  );
  return `<div class="card stack"><b>Theme</b><div class="grid3" id="setTheme">${buttons.join('')}</div></div>`;
}

/** The button that undoes the last import, while that is possible. */
function undoImportButton() {
  const date = undoDate();
  return date
    ? `<button class="btn" id="undoImp">Undo the import from ${fmtDate(date)}</button><p class="muted m0 fs13">Puts back the data this phone had before that backup was imported.</p>`
    : '';
}

/** Export and import. */
const backupCard = ({ lastBackup }) =>
  `<div class="card stack"><b>Back up your data</b><p class="muted m0 fs13">Everything lives on this phone only. Export a backup about once a month, and before you switch phones. ${lastBackup ? `Last backup: <b>${fmtDate(lastBackup)}</b>.` : '<b>No backup yet.</b>'}</p>
      <div class="grid2"><button class="btn" id="exp">Export backup</button><button class="btn" id="imp">Import backup</button></div><input type="file" id="impFile" accept="application/json,.json,application/gzip,.gz" hidden>
      <div class="minor-links">${canCompress() ? '<button class="linkbtn" id="expGz">Save a smaller backup file</button>' : ''}<button class="linkbtn" id="impMerge">Merge a backup with what's here</button></div>
      <p class="muted m0 fs12">Import replaces what's on this phone, and you can undo it. Merge keeps both, and where an entry is in both, the newer one wins.</p>
      ${undoImportButton()}</div>`;

/** How much room the data takes. The last two lines are filled in later. */
const storageCard = () =>
  `<div class="card stack"><b>Storage</b>
      <dl class="about"><dt>Your data</dt><dd id="stData">${storageLine()}</dd><dt>Phone allows</dt><dd id="stUse">Checking…</dd><dt>Safe from clean-up</dt><dd id="stPersist">Checking…</dd></dl>
      <p class="muted m0 fs13">Saved on this phone, one month at a time, so saving stays quick as your log grows.</p></div>`;

/** Adds the sample data, or removes it. Someone with data of their own gets no button. */
function sampleButton({ sample }) {
  if (sample) return '<button class="btn" id="clrSample">Remove the sample data</button>';
  return hasData() ? '' : '<button class="btn" id="addSample">Load sample data</button>';
}

/** The buttons that clear or erase. */
const startOverCard = settings =>
  `<div class="card stack"><b>Start over</b><p class="muted m0 fs13">Clear every check mark and run the program again. Your logs, PRs and tests stay. To clear one cycle, use the Reset button on that cycle. To clear one session, open it and tap Reset this session.</p>
      <button class="btn" id="clrDone">Clear all check marks</button>
      ${sampleButton(settings)}
      <button class="btn c-bad" id="wipe">Erase everything on this phone</button></div>`;

/** The version, and the reset for a stuck app. */
const aboutCard = () =>
  `<div class="card stack"><b>About</b>
      <dl class="about"><dt>App version</dt><dd>${APP_VERSION}</dd><dt>Installed</dt><dd>${isStandalone() ? 'Yes, running from the home screen' : 'No, running in the browser'}</dd></dl>
      <p class="muted m0 fs13">Stuck on an old version, or a screen won't load? Reset the app files. Your training data stays.</p>
      <button class="btn" id="resetCache">Reset app files</button>
      <p class="muted m0 fs12">${esc(TY.title)} by ${esc(TY.author)}. QR codes: qrcode-generator (MIT).</p></div>`;

/** The link to the profile. */
function profileRow() {
  const { preferred } = state.profile;
  return `<a class="li" href="#settings/profile"><div class="t"><b>Your profile</b><span>${preferred ? `${esc(preferred)} · ` : ''}Name, birthday, gender, height</span></div><span class="chev">›</span></a>`;
}

/** The whole of #settings. */
export function settingsHTML() {
  const { settings } = state;
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Settings</h2></div>
  <div class="stack mt10">
    ${profileRow()}
    ${unitsCard(settings)}
    ${genderCard(settings)}
    ${remindersCard(settings)}
    ${tipsCard(settings)}
    ${soundCard(settings)}
    ${themeCard(settings)}
    ${backupCard(settings)}
    ${storageCard()}
    ${startOverCard(settings)}
    ${aboutCard()}
  </div>`;
}
