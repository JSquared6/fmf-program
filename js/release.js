/* FMF Program · Release layer: first-run welcome, sample data, install banner, update prompt, backup reminder, cache reset. */
'use strict';

/* ---------- platform ---------- */
const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  if (route.name === 'train' || route.name === 'more') render();
});
window.addEventListener('appinstalled', () => {
  deferredInstall = null;
  toast('Installed. Open it from your home screen.');
  render();
});

/* ---------- first-open tip: how to save the app to the home screen ----------
   v1.19.0: shown after the first question is answered, never over it, and before the first set: an iPhone gives the
   installed app its own empty storage, so anything logged in Safari first would stay behind. */
let tipDue = false;
function firstTip(force) {
  if (!force && (isStandalone() || S.settings.tipShown)) return;
  try {
    if (!force && localStorage.getItem('fmf-notip')) return;
  } catch (e) {} // automated tests only
  const ios = isIOS(),
    android = /android/i.test(navigator.userAgent),
    safari =
      ios &&
      /safari/i.test(navigator.userAgent) &&
      !/crios|fxios|edgios/i.test(navigator.userAgent);
  const shareIcon =
    '<svg viewBox="0 0 24 24" class="ico" aria-label="Share icon" role="img"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const plusIcon =
    '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  let steps;
  if (ios)
    steps = `${safari ? '' : '<li><b>Open this page in Safari</b> first (copy the link, paste it in Safari).</li>'}
      <li>Tap ${shareIcon} <b>Share</b> at the bottom of Safari (top right on iPad).</li>
      <li>Scroll down and tap ${plusIcon} <b>Add to Home Screen</b>.</li>
      <li>Tap <b>Add</b>. Then open FMF Program from your home screen.</li>`;
  else if (android)
    steps = deferredInstall
      ? `<li>Tap <b>Install app</b> below.</li><li>Open FMF Program from your home screen or app drawer.</li>`
      : `<li>Tap <b>⋮</b> at the top right of Chrome.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Tap <b>Install</b>. Then open FMF Program from your home screen.</li>`;
  else
    steps = `<li>Open this link on your phone for the full app.</li><li>On a computer, click the install icon at the right end of the address bar (Chrome or Edge).</li>`;
  sheet(`<div class="tip">
    <div class="tip-mark"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="none" stroke="var(--muted)" stroke-width="4" stroke-dasharray="7 6"/><path d="M32 32 L68 68 M68 32 L32 68" stroke="var(--accent)" stroke-width="12"/></svg></div>
    <h2>Save it as an app</h2>
    <p>${ios && !force ? 'Do this before your first workout. The home screen app keeps its own log, so start there.' : 'Put FMF Program on your home screen. It opens full screen, like a regular app, and works with no signal.'}</p>
    <ol class="tip-steps">${steps}</ol>
    <div class="bt-btns">${android && deferredInstall ? '<button class="btn primary" id="tipInstall">Install app</button>' : ''}<button class="btn ${android && deferredInstall ? '' : 'primary'}" data-close id="tipOk">Got it</button></div>
    <p class="muted fs12 m0">Find these steps again any time under More.</p></div>`);
  S.settings.tipShown = true;
  save();
  const i = $('#tipInstall');
  if (i)
    i.addEventListener('click', async () => {
      closeSheet();
      if (deferredInstall) {
        deferredInstall.prompt();
        try {
          await deferredInstall.userChoice;
        } catch (e) {}
        deferredInstall = null;
      }
    });
}

/* ---------- install banner (shown on Train until installed or dismissed for 14 days) ---------- */
function installBanner() {
  if (isStandalone()) return '';
  const d = S.settings.installDismissed;
  if (d && Date.now() - new Date(d).getTime() < 14 * 864e5) return '';
  if (deferredInstall)
    return `<div class="banner" id="instBanner"><div class="t"><b>Install the app</b><span>Full screen, works with no signal, opens from your home screen.</span></div>
    <button class="btn small primary" data-inst>Install</button><button class="x" data-dismiss aria-label="Dismiss">✕</button></div>`;
  if (isIOS())
    return `<div class="banner" id="instBanner"><div class="t"><b>Add it to your home screen</b>
    <span class="steps"><span>1. Tap <svg viewBox="0 0 24 24" aria-label="the Share icon" role="img"><path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg> Share in Safari</span><span>2. Tap <b>Add to Home Screen</b></span></span>
    <span>Full screen, and it works with no signal.</span></div><button class="x" data-dismiss aria-label="Dismiss">✕</button></div>`;
  return '';
}
function wireInstallBanner() {
  const b = $('#instBanner');
  if (!b) return;
  b.addEventListener('click', async e => {
    if (e.target.closest('[data-dismiss]')) {
      S.settings.installDismissed = today();
      save();
      b.remove();
    }
    if (e.target.closest('[data-inst]') && deferredInstall) {
      deferredInstall.prompt();
      try {
        await deferredInstall.userChoice;
      } catch (x) {}
      deferredInstall = null;
      render();
    }
  });
}

/* ---------- backup reminder (once you have data, every 30 days) ---------- */
function hasData() {
  return (
    Object.keys(S.done).length ||
    S.tests.length ||
    Object.keys(S.logs).length ||
    S.fuel.length ||
    S.body.length ||
    S.cardio.length
  );
}
// Everything the user has entered, counted, so a busy month asks for a backup sooner than every 30 days.
function entryCount() {
  let n =
    S.tests.length +
    S.fuel.length +
    S.cardio.length +
    S.body.length +
    S.extra.length +
    S.combine.length;
  for (const o of Object.values(S.logs))
    for (const [k, a] of Object.entries(o))
      if (!k.startsWith('_') && Array.isArray(a)) n += a.length;
  return n;
}
function backupDue() {
  if (!hasData() || S.settings.sample) return false;
  const last = S.settings.lastBackup;
  return (
    !last ||
    Date.now() - new Date(last).getTime() > 30 * 864e5 ||
    entryCount() - S.settings.entriesAtBackup >= 100
  );
}
// A small row at the bottom of the screen: important, but not more important than training.
function backupBanner() {
  if (!backupDue()) return '';
  const n = entryCount() - S.settings.entriesAtBackup,
    last = S.settings.lastBackup;
  return `<div class="minor-bar" id="bkBanner"><span><b>Back up your training.</b> ${last ? (n >= 100 ? `${n} new entries since ${fmtDate(last)}.` : `Last backup ${fmtDate(last)}.`) : 'No backup yet.'} It lives only on this phone.</span><button class="btn small" data-bk>Back up</button></div>`;
}
function wireBackupBanner() {
  const b = $('#bkBanner');
  if (b)
    b.addEventListener('click', e => {
      if (e.target.closest('[data-bk]')) exportData();
    });
}

/* ---------- first-run guide: js/onboard.js ---------- */
function loadSample() {
  S = hydrate(buildSample());
  save();
  trainTrack = null;
  toast('Sample loaded. Remove it in Settings when you start for real.');
  go('#train');
}
function buildSample() {
  const keep = { ...S.settings };
  const d = BLANK();
  d.settings = { ...keep, welcomed: true, sample: true };
  const t = today(),
    back = n => {
      const x = new Date();
      x.setDate(x.getDate() - n);
      return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    };
  d.tests = [
    ['squat', 315],
    ['bench', 245],
    ['dead', 385],
    ['hex', 405],
    ['two', 870],
    ['pushups', 62],
    ['situps', 70],
    ['plank', 140],
    ['pullups', 14],
    ['broad', 94],
    ['snatch', 118],
  ].map(([type, value], i) => ({ id: 's' + i, ts: i, type, date: back(30), value }));
  d.combine = [
    {
      id: 'sc',
      date: back(30),
      br: keep.bracket,
      fields: {
        date: back(30),
        r1: '3:20',
        r2: '3:35',
        dl: '22',
        carry: '2:20',
        pp: '18',
        gu: '21',
        pu: '14',
      },
      tot: 21,
    },
  ];
  d.body = [
    { id: 'sb1', date: back(14), bw: 186.4, waist: 34.3 },
    { id: 'sb2', date: back(7), bw: 185, waist: 34 },
  ];
  d.cardio = [
    { id: 'sk2', date: back(6), kind: 'ruck', mi: 4, sec: 3300, pack: 45 },
    { id: 'sk1', date: back(3), kind: 'run', mi: 3.1, sec: 1590 },
  ];
  d.profile = { ...d.profile, height: '70' };
  d.goals = { squat: '335', dead: '405', bench: '260' };
  [
    'entry-0-0',
    'entry-0-1',
    'entry-0-2',
    'entry-0-3',
    'entry-0-4',
    'c1-0-0',
    'c1-0-1',
    'c1-0-2',
  ].forEach((id, i) => (d.done[id] = back(20 - i)));
  [
    [56, 205, 5],
    [49, 210, 5],
    [42, 215, 5],
    [35, 215, 6],
    [28, 225, 5],
    [21, 230, 5],
    [14, 235, 4],
    [7, 235, 5],
  ].forEach(([n, w, r], i) => {
    d.logs['sample-' + i] = {
      _date: back(n),
      _names: { B: 'Bench Press' },
      B: [
        { w: String(w), r: String(r), ok: true },
        { w: String(w), r: String(r), ok: true },
        { w: String(w - 10), r: String(r + 2), ok: true },
      ],
    };
  });
  d.routines = [
    {
      id: 'sr',
      name: 'Upper Pump (sample)',
      notes: 'Upper Flow first.',
      items: [
        { name: 'Bench Press', sets: '4', reps: '8', rest: '90 s', load: '75% of 1RM' },
        { name: 'Strict Pull-Up', sets: '4', reps: '8', rest: '60 s', load: '' },
        { name: 'Hammer Curl', sets: '3', reps: '12', rest: '45 s', load: '' },
      ],
    },
  ];
  return d;
}
function clearSample() {
  const keep = { ...S.settings, sample: false, welcomed: false, maint: '' };
  S = BLANK();
  S.settings = Object.assign(S.settings, keep);
  save();
  trainTrack = null;
  toast('Sample removed');
  go('#train');
}

/* ---------- saving trouble: a plain-words warning with a backup button (core.js saveTrouble() decides the level) ---------- */
const SaveWarn = {
  level: '',
  later: '',
  MSG: {
    failed:
      "Your latest changes couldn't be saved on this phone. Save a backup now so nothing is lost.",
    full: "This phone is out of space, so your latest changes couldn't be saved. Save a backup now, then free up some space.",
    low: 'This phone is almost out of space for app data. Save a backup to be safe.',
  },
  show(level) {
    const urgent = level !== 'low';
    if (SaveWarn.later === level || (SaveWarn.level && SaveWarn.level !== 'low' && !urgent)) return; // dismissed, or already showing something worse
    SaveWarn.level = level;
    const el = $('#saveWarn');
    if (!el) return;
    $('#saveWarnT').textContent = SaveWarn.MSG[level];
    el.classList.toggle('urgent', urgent);
    el.hidden = false;
    updSync();
  },
  ok() {
    if (!SaveWarn.level) return;
    const was = SaveWarn.level;
    SaveWarn.level = '';
    SaveWarn.later = '';
    const el = $('#saveWarn');
    if (el) el.hidden = true;
    updSync();
    if (was !== 'low') toast('Saving works again');
  },
};
$('#saveWarn').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'saveWarnX') {
    SaveWarn.later = SaveWarn.level;
    $('#saveWarn').hidden = true;
    updSync();
  } else exportData(); // the backup is built from what's in memory, so it works even when nothing can be saved
});

/* ---------- updates: a new version waits, and never interrupts a workout ---------- */
// The banner only shows between workouts: not while a session or custom workout is open, and not while the rest timer,
// stopwatch or Combine clock is running. Tapping it applies the update; ✕ leaves it for the next full restart of the app.
let swReg = null,
  updateRequested = false,
  updPending = false,
  updLater = false,
  updTick = null;
const workoutActive = () =>
  !!(
    S.timer ||
    (S.bt && S.bt.segStart) ||
    (S.clock && S.clock.start !== null) ||
    route.name === 's' ||
    (route.name === 'my' && route.args[0] === 'run')
  );
function updSync() {
  const b = $('#updBanner');
  if (!b) return;
  const warn = $('#saveWarn');
  b.hidden = !(updPending && !updLater && !workoutActive() && !(warn && !warn.hidden));
}
function showUpdate() {
  updPending = true;
  updSync();
  if (!updTick) updTick = setInterval(updSync, 2000); // picks the moment a workout ends
}
async function registerSW() {
  if (!('serviceWorker' in navigator) || !/^https?:/.test(location.protocol)) return;
  try {
    swReg = await navigator.serviceWorker.register('sw.js');
    const watch = w =>
      w &&
      w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) showUpdate();
      });
    if (swReg.waiting && navigator.serviceWorker.controller) showUpdate();
    swReg.addEventListener('updatefound', () => watch(swReg.installing));
    // look for a new version when the app comes back to the front, at most every 30 minutes
    let lastCheck = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && Date.now() - lastCheck > 30 * 60e3) {
        lastCheck = Date.now();
        swReg.update().catch(() => {});
      }
    });
    // The first install also fires controllerchange. Only reload when the user asked for the update.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!updateRequested) return;
      updateRequested = false;
      flush();
      location.reload();
    });
  } catch (e) {}
}
$('#updGo').addEventListener('click', () => {
  if (workoutActive()) {
    updSync();
    return;
  } // a workout started since the banner appeared: wait for it to end
  flush();
  updateRequested = true;
  if (swReg && swReg.waiting) swReg.waiting.postMessage('SKIP_WAITING');
  else location.reload();
});
$('#updX').addEventListener('click', () => {
  updLater = true;
  updSync();
  toast('The update installs the next time the app is fully closed and reopened.');
});

/* ---------- troubleshooting: clear the app's saved files, keep the user's data ---------- */
async function resetCache() {
  flush();
  // the files have to download again, so check for a signal first. The unknown name is never in a cache (v1.19.0)
  try {
    const r = await fetch(`sw.js/online?${Date.now()}`, { cache: 'no-store', method: 'HEAD' });
    if (!navigator.onLine || r.type === 'error') throw 0;
  } catch (e) {
    return toast('No signal. Try again when you are online.');
  }
  // only this app's caches and service worker: other apps on the same site are left alone
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('fmf-')).map(k => caches.delete(k)));
  } catch (e) {}
  try {
    const here = new URL('./', location.href).href,
      regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.filter(r => r.scope === here).map(r => r.unregister()));
  } catch (e) {}
  toast('App files cleared. Reloading…');
  setTimeout(() => location.reload(), 700);
}
