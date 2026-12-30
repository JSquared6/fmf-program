import { APP_VERSION } from '../../config.js';
import { isStandalone } from '../../device/platform.js';
import { Sfx } from '../../device/sound.js';
import { fmtDate } from '../../lib/dates.js';
import { $, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { clearUndo, exportData, importData, storageLine, undoDate, undoImport } from './backup.js';
import { viewProfile, wireProfile } from './profile.js';
import { resetCache } from './reset-app-files.js';
import { clearSample, loadSample } from './sample-data.js';
import { applyTheme } from '../shared/theme.js';
import { hasData, storageStatus } from '../../storage/persist.js';
import { save } from '../../storage/save.js';
import { BLANK } from '../../store/defaults.js';
import { state, setState } from '../../store/state.js';
import { clearAllDone } from '../../training/workout-state.js';
import { go, render } from '../../ui/router.js';

// Importing replaces everything on the phone, so the data from before is kept and can be put back from Settings.
// Nothing changes unless the whole file checks out and the new data is safely saved.
// mode 'merge' (v1.7.0): keep what's here and add the backup's entries, the newer copy winning where both have one.
// The undo works the same for both.
let impMode = 'replace';

export function viewSettings(sub) {
  if (sub === 'profile') return viewProfile();
  const st = state.settings;
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Settings</h2></div>
  <div class="stack mt10">
    <a class="li" href="#settings/profile"><div class="t"><b>Your profile</b><span>${state.profile.preferred ? esc(state.profile.preferred) + ' · ' : ''}Name, birthday, gender, height</span></div><span class="chev">›</span></a>
    <div class="card stack"><b>Units</b><div class="seg" id="setU"><button data-v="lb" aria-pressed="${st.units === 'lb'}">Pounds (lb)</button><button data-v="kg" aria-pressed="${st.units === 'kg'}">Kilograms (kg)</button></div><p class="muted m0 fs13">Switching converts how everything shows. Nothing you logged changes.</p></div>
    <div class="card stack"><b>Gender</b><div class="seg" id="setBr"><button data-v="M" aria-pressed="${st.bracket === 'M'}">Male</button><button data-v="F" aria-pressed="${st.bracket === 'F'}">Female</button></div><p class="muted note">Sets your Combine bracket: loads, scoring, and target standards.</p></div>
    <div class="card stack"><b>Reminders</b><p class="muted note">Shown on the Train screen when you open the app. They can't alert you while the app is closed.</p>
      <label class="tgl-row"><input type="checkbox" id="rWeigh" ${st.remindWeigh ? 'checked' : ''}><span>Weigh-in, every <select id="rWeighD" aria-label="Weigh-in reminder interval">${[
        [1, 'day'],
        [3, '3 days'],
        [7, 'week'],
        [14, '2 weeks'],
      ]
        .map(
          ([d, l]) =>
            `<option value="${d}" ${st.remindWeighDays === d ? 'selected' : ''}>${l}</option>`,
        )
        .join('')}</select></span></label></div>
    <div class="card stack"><b>Tips</b><label class="tgl-row"><input type="checkbox" id="tipsOn" ${st.tips ? 'checked' : ''}><span>Show tips the first time you open a screen</span></label>
      <button class="btn small" id="tipsAgain">Show all tips again</button></div>
    <div class="card stack"><b>Sound effects</b><label class="tgl-row"><input type="checkbox" id="sfxOn" ${st.sound ? 'checked' : ''}><span>Clicks, the rest-over chime, timer beeps and celebrations</span></label>
      <p class="muted m0 fs13">Made on the phone, nothing downloaded. Vibration still works on phones that have it.</p></div>
    <div class="card stack"><b>Theme</b><div class="grid3" id="setTheme">${['system', 'dark', 'light'].map(t => `<button class="btn small ${st.theme === t ? 'primary' : ''}" data-v="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>
    <div class="card stack"><b>Back up your data</b><p class="muted m0 fs13">Everything lives on this phone only. Export a backup about once a month, and before you switch phones. ${st.lastBackup ? `Last backup: <b>${fmtDate(st.lastBackup)}</b>.` : '<b>No backup yet.</b>'}</p>
      <div class="grid2"><button class="btn" id="exp">Export backup</button><button class="btn" id="imp">Import backup</button></div><input type="file" id="impFile" accept="application/json,.json,application/gzip,.gz" hidden>
      <div class="minor-links">${typeof CompressionStream === 'function' ? '<button class="linkbtn" id="expGz">Save a smaller backup file</button>' : ''}<button class="linkbtn" id="impMerge">Merge a backup with what's here</button></div>
      <p class="muted m0 fs12">Import replaces what's on this phone, and you can undo it. Merge keeps both, and where an entry is in both, the newer one wins.</p>
      ${undoDate() ? `<button class="btn" id="undoImp">Undo the import from ${fmtDate(undoDate())}</button><p class="muted m0 fs13">Puts back the data this phone had before that backup was imported.</p>` : ''}</div>
    <div class="card stack"><b>Storage</b>
      <dl class="about"><dt>Your data</dt><dd id="stData">${storageLine()}</dd><dt>Phone allows</dt><dd id="stUse">Checking…</dd><dt>Safe from clean-up</dt><dd id="stPersist">Checking…</dd></dl>
      <p class="muted m0 fs13">Saved on this phone, one month at a time, so saving stays quick as your log grows.</p></div>
    <div class="card stack"><b>Start over</b><p class="muted m0 fs13">Clear every check mark and run the program again. Your logs, PRs and tests stay. To clear one cycle, use the Reset button on that cycle. To clear one session, open it and tap Reset this session.</p>
      <button class="btn" id="clrDone">Clear all check marks</button>
      ${st.sample ? '<button class="btn" id="clrSample">Remove the sample data</button>' : !hasData() ? '<button class="btn" id="addSample">Load sample data</button>' : ''}
      <button class="btn c-bad" id="wipe">Erase everything on this phone</button></div>
    <div class="card stack"><b>About</b>
      <dl class="about"><dt>App version</dt><dd>${APP_VERSION}</dd><dt>Installed</dt><dd>${isStandalone() ? 'Yes, running from the home screen' : 'No, running in the browser'}</dd></dl>
      <p class="muted m0 fs13">Stuck on an old version, or a screen won't load? Reset the app files. Your training data stays.</p>
      <button class="btn" id="resetCache">Reset app files</button>
      <p class="muted m0 fs12">${esc(TY.title)} by ${esc(TY.author)}. QR codes: qrcode-generator (MIT).</p></div>
  </div>`;
}

function wireSettings() {
  const v = $('#view');
  // fills in a moment later; the screen may be gone by then
  storageStatus()
    .then(s => {
      const p = $('#stPersist'),
        u = $('#stUse');
      if (p) p.textContent = s.persisted;
      if (u) u.textContent = s.use;
    })
    .catch(() => {});
  $('#rWeigh').addEventListener('change', e => {
    state.settings.remindWeigh = e.target.checked;
    save();
  });
  $('#rWeighD').addEventListener('change', e => {
    state.settings.remindWeighDays = +e.target.value;
    save();
  });
  $('#tipsOn').addEventListener('change', e => {
    state.settings.tips = e.target.checked;
    save();
  });
  $('#sfxOn').addEventListener('change', e => {
    state.settings.sound = e.target.checked;
    save();
    Sfx.click();
  });
  $('#tipsAgain').addEventListener('click', () => {
    state.settings.tipsSeen = {};
    state.settings.tips = true;
    save();
    toast('Tips will show again');
    go('#train');
  });
  v.addEventListener('click', e => {
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
  $('#setU').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    state.settings.units = b.dataset.v;
    save();
    render();
  });
  $('#resetCache').addEventListener('click', e =>
    confirmTap(e.currentTarget, 'Tap again to reset app files', resetCache),
  );
  const as = $('#addSample');
  if (as) as.addEventListener('click', loadSample);
  const cs = $('#clrSample');
  if (cs)
    cs.addEventListener('click', () =>
      confirmTap(cs, 'Tap again to remove the sample', clearSample),
    );
  $('#setBr').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    state.settings.bracket = state.profile.gender = b.dataset.v;
    save();
    render();
  });
  $('#setTheme').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    state.settings.theme = b.dataset.v;
    applyTheme();
    save();
    render();
  });
  $('#exp').addEventListener('click', exportData);
  $('#imp').addEventListener('click', () => {
    impMode = 'replace';
    $('#impFile').click();
  });
  $('#impMerge').addEventListener('click', () => {
    impMode = 'merge';
    $('#impFile').click();
  });
  $('#impFile').addEventListener('change', e => importData(e, impMode));
  const eg = $('#expGz');
  if (eg) eg.addEventListener('click', () => exportData(true));
  const ui = $('#undoImp');
  if (ui)
    ui.addEventListener('click', e =>
      confirmTap(e.currentTarget, 'Tap again to undo the import', undoImport),
    );
  $('#clrDone').addEventListener('click', e =>
    confirmTap(e.currentTarget, 'Tap again to clear all check marks', () => {
      clearAllDone();
      save();
      toast('All check marks cleared');
    }),
  );
  $('#wipe').addEventListener('click', e =>
    confirmTap(e.currentTarget, 'Tap again: this deletes everything', () => {
      setState(BLANK());
      save();
      clearUndo();
      applyTheme();
      toast('Everything erased');
      go('#train');
    }),
  );
}

export const wireSettingsScreens = sub => (sub === 'profile' ? wireProfile() : wireSettings());
