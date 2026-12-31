import { Sfx } from '../../device/sound.js';
import { $ } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { storageStatus } from '../../storage/persist.js';
import { save } from '../../storage/save.js';
import { BLANK } from '../../store/defaults.js';
import { setState, state } from '../../store/state.js';
import { clearAllDone } from '../../training/workout-state.js';
import { go, render } from '../../ui/router.js';
import { setGender, setUnits, wireChoice } from '../shared/choice-buttons.js';
import { applyTheme } from '../shared/theme.js';
import { exportData } from './backup.js';
import { clearUndo, importData, undoImport } from './import.js';
import { viewProfile, wireProfile } from './profile.js';
import { resetCache } from './reset-app-files.js';
import { clearSample, loadSample } from './sample-data.js';
import { settingsHTML } from './settings-html.js';
/* #settings, and #settings/profile. */

/** @param {string} [page] 'profile' */
export const viewSettings = page => (page === 'profile' ? viewProfile() : settingsHTML());

/** Runs something on a tap, if the button is there. */
const onClick = (id, action) => $(id)?.addEventListener('click', action);

/** A button that asks for a second tap first. */
const onSecondTap = (id, question, action) =>
  onClick(id, event => confirmTap(event.currentTarget, question, action));

/** The cards that change a setting. */
function wirePreferences() {
  const { settings } = state;
  wireChoice('#setU', units => {
    setUnits(units);
    render();
  });
  wireChoice('#setBr', gender => {
    setGender(gender);
    render();
  });
  wireChoice('#setTheme', theme => {
    settings.theme = theme;
    applyTheme();
    save();
    render();
  });
  /** Saves a checkbox in the settings when it changes. */
  const wireCheckbox = (id, name, then) =>
    $(id).addEventListener('change', ({ target }) => {
      settings[name] = target.checked;
      save();
      then?.();
    });
  wireCheckbox('#rWeigh', 'remindWeigh');
  wireCheckbox('#tipsOn', 'tips');
  wireCheckbox('#sfxOn', 'sound', Sfx.click);
  $('#rWeighD').addEventListener('change', ({ target }) => {
    settings.remindWeighDays = +target.value;
    save();
  });
  onClick('#tipsAgain', () => {
    settings.tipsSeen = {};
    settings.tips = true;
    save();
    toast('Tips will show again');
    go('#train');
  });
}

/** The buttons for export, import and undo. */
function wireBackup() {
  /** @type {'replace'|'merge'} */
  let importMode = 'replace';
  /** Opens the phone's file picker, for a replace or a merge. */
  const pickFile = mode => {
    importMode = mode;
    $('#impFile').click();
  };
  onClick('#exp', () => exportData());
  onClick('#expGz', () => exportData(true));
  onClick('#imp', () => pickFile('replace'));
  onClick('#impMerge', () => pickFile('merge'));
  $('#impFile').addEventListener('change', ({ target }) => {
    const [file] = target.files;
    target.value = ''; // so the same file can be picked again
    if (file) importData(file, importMode);
  });
  onSecondTap('#undoImp', 'Tap again to undo the import', undoImport);
}

/** Clears every check mark. The logs stay. */
function clearCheckMarks() {
  clearAllDone();
  save();
  toast('All check marks cleared');
}

/** Deletes everything, also the data kept to undo an import. */
function eraseEverything() {
  setState(BLANK());
  save();
  clearUndo();
  applyTheme();
  toast('Everything erased');
  go('#train');
}

/** The buttons that clear or erase. Each needs a second tap. */
function wireStartOver() {
  onClick('#addSample', loadSample);
  onSecondTap('#clrSample', 'Tap again to remove the sample', clearSample);
  onSecondTap('#clrDone', 'Tap again to clear all check marks', clearCheckMarks);
  onSecondTap('#wipe', 'Tap again: this deletes everything', eraseEverything);
  onSecondTap('#resetCache', 'Tap again to reset app files', resetCache);
}

/** Fills in the two lines the phone needs a moment for. The screen may be gone by then. */
async function showStorage() {
  const { persisted, use } = await storageStatus();
  if (!$('#stPersist')) return;
  $('#stPersist').textContent = persisted;
  $('#stUse').textContent = use;
}

/** Makes #settings work, and #settings/profile. @param {string} [page] */
export function wireSettings(page) {
  if (page === 'profile') {
    wireProfile();
    return;
  }
  showStorage();
  wirePreferences();
  wireBackup();
  wireStartOver();
}
