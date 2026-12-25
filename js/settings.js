/* FMF Program · Settings, backup export/import, theme, start over, and sharing. */
'use strict';

/* ======================= SETTINGS + BACKUP ======================= */
function viewProfile() {
  const P = S.profile, st = S.settings, age = obAge(P.birthday);
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Your Profile</h2><p>Optional. It stays on this phone and goes into your backups.</p></div>
  <form class="stack mt10" id="pForm" autocomplete="off">
    <div class="card stack"><label class="f">Preferred name or username<input id="pPref" maxlength="40" value="${esc(P.preferred)}" placeholder="What the app calls you"></label>
      <div class="grid3"><label class="f">First<input id="pFirst" maxlength="40" value="${esc(P.first)}"></label><label class="f">Middle<input id="pMid" maxlength="40" value="${esc(P.middle)}"></label><label class="f">Last<input id="pLast" maxlength="40" value="${esc(P.last)}"></label></div>
      <div class="grid2"><label class="f">Birthday<input id="pBday" type="date" value="${esc(P.birthday)}"></label><div class="f ob-age"><span>Age</span><b id="pAge">${age ?? '—'}</b></div></div>
      <label class="f">Height (${isKg() ? 'cm' : 'inches'})<input id="pHt" type="text" inputmode="decimal" value="${P.height ? esc(isKg() ? String(Math.round(P.height * 2.54)) : trimN(P.height)) : ''}" placeholder="${isKg() ? '178' : '70'}"></label>
      <p class="muted note">Sets your broad jump tiers and your waist-to-height ratio.</p></div>
    <div class="card stack"><b>Gender</b><div class="seg" id="pG"><button type="button" data-v="M" aria-pressed="${st.bracket === 'M'}">Male</button><button type="button" data-v="F" aria-pressed="${st.bracket === 'F'}">Female</button></div>
      <p class="muted note">Sets your Phantoms Combine bracket and the book's loads for men or women.</p></div>
    <button class="btn primary wide">Save</button>
  </form>`;
}
AFTER.settings = sub => sub === 'profile' ? wireProfile() : wireSettings();
function wireProfile() {
  $('#view').addEventListener('click', e => { const bk = e.target.closest('[data-back]'); if (bk) go(bk.dataset.back); });
  $('#pBday').addEventListener('input', e => { $('#pAge').textContent = obAge(e.target.value) ?? '—'; });
  $('#pG').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.settings.bracket = S.profile.gender = b.dataset.v; save(); $$('#pG button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#pForm').addEventListener('submit', e => {
    e.preventDefault(); const v = id => $('#' + id).value.trim().slice(0, 40), bd = $('#pBday').value;
    if (bd && !isDay(bd)) return toast('Check the birthday');
    const hv = $('#pHt').value.trim().replace(',', '.'), ht = hv ? Math.round((isKg() ? +hv / 2.54 : +hv) * 10) / 10 : '';
    if (hv && !inRange(ht, 'height')) return toast(isKg() ? 'Check the height, in cm' : 'Check the height, in inches');
    Object.assign(S.profile, { preferred: v('pPref'), first: v('pFirst'), middle: v('pMid'), last: v('pLast'), birthday: bd, height: ht === '' ? '' : String(ht) }); save(); toast('Profile saved'); go('#more');
  });
}
function viewSettings(sub) {
  if (sub === 'profile') return viewProfile();
  const st = S.settings, hours = [17, 18, 19, 20, 21];
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Settings</h2></div>
  <div class="stack mt10">
    <a class="li" href="#settings/profile"><div class="t"><b>Your profile</b><span>${S.profile.preferred ? esc(S.profile.preferred) + ' · ' : ''}Name, birthday, gender, height</span></div><span class="chev">›</span></a>
    <div class="card stack"><b>Units</b><div class="seg" id="setU"><button data-v="lb" aria-pressed="${st.units === 'lb'}">Pounds (lb)</button><button data-v="kg" aria-pressed="${st.units === 'kg'}">Kilograms (kg)</button></div><p class="muted m0 fs13">Switching converts how everything shows. Nothing you logged changes.</p></div>
    <div class="card stack"><b>Gender</b><div class="seg" id="setBr"><button data-v="M" aria-pressed="${st.bracket === 'M'}">Male</button><button data-v="F" aria-pressed="${st.bracket === 'F'}">Female</button></div><p class="muted note">Sets your Combine bracket: loads, scoring, and target standards.</p></div>
    <div class="card stack"><b>Reminders</b><p class="muted note">Shown on the Train screen when you open the app. They can't alert you while the app is closed.</p>
      <label class="tgl-row"><input type="checkbox" id="rFuel" ${st.remindFuel ? 'checked' : ''}><span>Log today's fuel, after <select id="rFuelH" aria-label="Fuel reminder time">${hours.map(h => `<option value="${h}" ${st.remindFuelHour === h ? 'selected' : ''}>${h - 12} pm</option>`).join('')}</select></span></label>
      <label class="tgl-row"><input type="checkbox" id="rWeigh" ${st.remindWeigh ? 'checked' : ''}><span>Weigh-in, every <select id="rWeighD" aria-label="Weigh-in reminder interval">${[[1, 'day'], [3, '3 days'], [7, 'week'], [14, '2 weeks']].map(([d, l]) => `<option value="${d}" ${st.remindWeighDays === d ? 'selected' : ''}>${l}</option>`).join('')}</select></span></label></div>
    <div class="card stack"><b>Tips</b><label class="tgl-row"><input type="checkbox" id="tipsOn" ${st.tips ? 'checked' : ''}><span>Show tips the first time you open a screen</span></label>
      <button class="btn small" id="tipsAgain">Show all tips again</button></div>
    <div class="card stack"><b>Sound effects</b><label class="tgl-row"><input type="checkbox" id="sfxOn" ${st.sound ? 'checked' : ''}><span>Clicks, the rest-over chime, timer beeps and celebrations</span></label>
      <p class="muted m0 fs13">Made on the phone, nothing downloaded. Vibration still works on phones that have it.</p></div>
    <div class="card stack"><b>Theme</b><div class="grid3" id="setTheme">${['system', 'dark', 'light'].map(t => `<button class="btn small ${st.theme === t ? 'primary' : ''}" data-v="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>
    <div class="card stack"><b>Fuel</b><label class="tgl-row"><input type="checkbox" id="fuelTotal" ${st.fuelTotal ? 'checked' : ''}><span>Day total only: one entry a day instead of meals</span></label>
      <p class="muted m0 fs13">Switching keeps everything you logged. Totals stay the same either way.</p></div>
    <div class="card stack"><b>Maintenance calories</b><input id="setMaint" type="number" min="0" inputmode="numeric" placeholder="e.g. 2800" value="${esc(st.maint || '')}"><p class="muted m0 fs13">Track 2 weeks without changing anything. If your weight held steady in week 2, that week's daily average is your maintenance.</p></div>
    <div class="card stack"><b>Back up your data</b><p class="muted m0 fs13">Everything lives on this phone only. Export a backup about once a month, and before you switch phones. ${st.lastBackup ? `Last backup: <b>${fmtDate(st.lastBackup)}</b>.` : '<b>No backup yet.</b>'}</p>
      <div class="grid2"><button class="btn" id="exp">Export backup</button><button class="btn" id="imp">Import backup</button></div><input type="file" id="impFile" accept="application/json,.json,application/gzip,.gz" hidden>
      <div class="minor-links">${typeof CompressionStream === 'function' ? '<button class="linkbtn" id="expGz">Save a smaller backup file</button>' : ''}<button class="linkbtn" id="impMerge">Merge a backup with what's here</button></div>
      <p class="muted m0 fs12">Import replaces what's on this phone, and you can undo it. Merge keeps both, and where an entry is in both, the newer one wins.</p>
      ${undoDate() ? `<button class="btn" id="undoImp">Undo the import from ${fmtDate(undoDate())}</button><p class="muted m0 fs13">Puts back the data this phone had before that backup was imported.</p>` : ''}</div>
    <div class="card stack"><b>Storage</b>
      <dl class="about"><dt>Your data</dt><dd id="stData">${storageLine()}</dd><dt>Phone allows</dt><dd id="stUse">Checking…</dd><dt>Safe from clean-up</dt><dd id="stPersist">Checking…</dd></dl>
      <p class="muted m0 fs13">Saved on this phone, one month at a time, so saving stays quick as your log grows.</p></div>
    <div class="card stack"><b>Start over</b><p class="muted m0 fs13">Clear every check mark and run the program again. Your logs, PRs, tests, and food history stay. To clear one cycle, use the Reset button on that cycle. To clear one session, open it and tap Reset this session.</p>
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
  storageStatus().then(s => { const p = $('#stPersist'), u = $('#stUse'); if (p) p.textContent = s.persisted; if (u) u.textContent = s.use; }).catch(() => { });
  $('#rFuel').addEventListener('change', e => { S.settings.remindFuel = e.target.checked; save(); });
  $('#fuelTotal').addEventListener('change', e => { S.settings.fuelTotal = e.target.checked; save(); });
  $('#rWeigh').addEventListener('change', e => { S.settings.remindWeigh = e.target.checked; save(); });
  $('#rFuelH').addEventListener('change', e => { S.settings.remindFuelHour = +e.target.value; save(); });
  $('#rWeighD').addEventListener('change', e => { S.settings.remindWeighDays = +e.target.value; save(); });
  $('#tipsOn').addEventListener('change', e => { S.settings.tips = e.target.checked; save(); });
  $('#sfxOn').addEventListener('change', e => { S.settings.sound = e.target.checked; save(); Sfx.click(); });
  $('#tipsAgain').addEventListener('click', () => { S.settings.tipsSeen = {}; S.settings.tips = true; save(); toast('Tips will show again'); go('#train'); });
  v.addEventListener('click', e => { const bk = e.target.closest('[data-back]'); if (bk) go(bk.dataset.back); });
  $('#setU').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.settings.units = b.dataset.v; save(); render(); });
  $('#resetCache').addEventListener('click', e => confirmTap(e.currentTarget, 'Tap again to reset app files', resetCache));
  const as = $('#addSample'); if (as) as.addEventListener('click', loadSample);
  const cs = $('#clrSample'); if (cs) cs.addEventListener('click', () => confirmTap(cs, 'Tap again to remove the sample', clearSample));
  $('#setBr').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.settings.bracket = S.profile.gender = b.dataset.v; save(); render(); });
  $('#setTheme').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.settings.theme = b.dataset.v; applyTheme(); save(); render(); });
  $('#setMaint').addEventListener('input', e => { S.settings.maint = numText(e.target.value, 'cal', n => Math.round(n)); save(); });
  $('#exp').addEventListener('click', exportData);
  $('#imp').addEventListener('click', () => { impMode = 'replace'; $('#impFile').click(); });
  $('#impMerge').addEventListener('click', () => { impMode = 'merge'; $('#impFile').click(); });
  $('#impFile').addEventListener('change', e => importData(e, impMode));
  const eg = $('#expGz'); if (eg) eg.addEventListener('click', () => exportData(true));
  const ui = $('#undoImp'); if (ui) ui.addEventListener('click', e => confirmTap(e.currentTarget, 'Tap again to undo the import', undoImport));
  $('#clrDone').addEventListener('click', e => confirmTap(e.currentTarget, 'Tap again to clear all check marks', () => { clearAllDone(); save(); toast('All check marks cleared'); }));
  $('#wipe').addEventListener('click', e => confirmTap(e.currentTarget, 'Tap again: this deletes everything', () => { S = BLANK(); save(); clearUndo(); applyTheme(); toast('Everything erased'); go('#train'); }));
}
// On phones that can share files (iPhone, most Android), the backup opens the share sheet: Save to Files, Drive, email, or a message.
// Elsewhere it downloads.
// gz === true (v1.7.0): the same backup, compressed (.json.gz), where the browser can compress. Plain JSON otherwise.
async function exportData(gz) {
  flush();
  let name = `fmf-backup-${today()}.json`, type = 'application/json';
  const text = JSON.stringify({ app: 'fmf-program', appVersion: APP_VERSION, schemaVersion: SCHEMA_VERSION, exported: new Date().toISOString(), data: S }, null, gz === true ? 0 : 1);
  let body = new Blob([text], { type });
  if (gz === true && typeof CompressionStream === 'function') {
    try { body = new Blob([await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()], { type: 'application/gzip' }); name += '.gz'; type = 'application/gzip'; } catch (e) { body = new Blob([text], { type }); }
  }
  const done = () => { S.settings.lastBackup = today(); S.settings.entriesAtBackup = entryCount(); save(); if (route.name === 'settings' || route.name === 'tests' || route.name === 'progress' || route.name === 'train') render(); };
  try {
    const file = new File([body], name, { type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'FMF Program backup' }); done(); toast('Backup saved'); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(body); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); done(); toast('Backup saved to your downloads');
}
// Importing replaces everything on the phone, so the data from before is kept and can be put back from Settings.
// Nothing changes unless the whole file checks out and the new data is safely saved.
// mode 'merge' (v1.7.0): keep what's here and add the backup's entries, the newer copy winning where both have one.
// The undo works the same for both.
let impMode = 'replace';
const readAs = (blob, how) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error || new Error('read')); r[how](blob); });
// A backup file as text: plain JSON, or a .json.gz (detected by its first two bytes), capped so a tiny file can't unpack into gigabytes.
async function readBackup(f) {
  const h = new Uint8Array(await readAs(f.slice(0, 2), 'readAsArrayBuffer'));
  if (h[0] !== 0x1f || h[1] !== 0x8b) return readAs(f, 'readAsText');
  if (typeof DecompressionStream !== 'function' || typeof TextDecoderStream !== 'function') throw new Error('gzip');
  const rd = f.stream().pipeThrough(new DecompressionStream('gzip')).pipeThrough(new TextDecoderStream()).getReader();
  let out = '';
  for (;;) { const { done, value } = await rd.read(); if (done) return out; out += value; if (out.length > 40e6) { try { rd.cancel(); } catch (x) { } throw new Error('big'); } }
}
function importData(e, mode) {
  const f = e.target.files[0]; e.target.value = '';   // cleared now, so the same file can be picked again
  if (!f) return;
  if (f.size > 20e6) return toast('That file is too big to be a backup');
  (async () => {
    let j, d, next, text;
    try { text = await readBackup(f); } catch (err) {
      return toast(err && err.message === 'big' ? 'That file is too big to be a backup' : err && err.message === 'gzip' ? "This phone can't open the smaller backup file. On the other phone, tap Export backup and use that file." : "Couldn't read that file");
    }
    try {
      j = JSON.parse(text); d = j && (j.data || j);
      if (!d || typeof d !== 'object' || Array.isArray(d) || !('done' in d) || !('tests' in d)) throw 0;
    } catch (err) { return toast("That file isn't an FMF backup"); }
    // A newer app may have saved data this version doesn't know about. Importing would quietly drop it.
    if (Math.max(schemaOf(d.schemaVersion), schemaOf(j.schemaVersion)) > SCHEMA_VERSION) return toast('This backup came from a newer version of the app. Update the app, then import it again.');
    try { next = hydrate(d); if (mode === 'merge') next = hydrate(mergeState(S, next, Date.parse(j.exported) || +d._saved || 0, S._saved)); } catch (err) { return toast("That file isn't an FMF backup"); }
    // this phone's own screen state stays: the What's new list it has seen, its tours, the opening animation
    for (const k of ['lastSeenVersion', 'toursSeen', 'splashSeen', 'ui']) next.settings[k] = S.settings[k];   // ui: this phone's view choices (v1.9.0)
    flush();
    const prev = S, kept = await DB.keep('preimport', prev);
    S = next;
    if (!(await flush())) { S = prev; if (kept) DB.drop('preimport'); return toast("Can't save the backup on this phone. Nothing was changed."); }
    try { if (kept) localStorage.setItem('fmf-undo-import', today()); else localStorage.removeItem('fmf-undo-import'); } catch (x) { }
    persistAsked = false; askPersist(); applyTheme(); toast(mode === 'merge' ? 'Backup merged' : 'Backup restored'); go('#train');
  })();
}
// Settings → Storage: how much this app's own data takes (the saved months and meta), as last saved.
function storageLine() {
  const n = dataBytes(), months = [...Store.size.keys()].filter(k => MONTH_KEY.test(k)).length;
  if (!n) return 'Nothing saved yet';
  return `${fmtBytes(n)} · ${months} ${months === 1 ? 'month' : 'months'} of entries`;
}
const fmtBytes = n => n < 1024 ? `${n} bytes` : n < 1048576 ? `${Math.round(n / 1024)} KB` : `${(n / 1048576).toFixed(1)} MB`;
function undoDate() { try { return localStorage.getItem('fmf-undo-import') || ''; } catch (e) { return ''; } }
function clearUndo() { DB.drop('preimport'); try { localStorage.removeItem('fmf-undo-import'); } catch (e) { } }
async function undoImport() {
  const prev = await DB.get('preimport');
  if (!prev) { clearUndo(); render(); return toast('Nothing to undo'); }
  const cur = S; S = hydrate(prev);
  if (!(await flush())) { S = cur; return toast("Can't save on this phone right now. Nothing was changed."); }
  clearUndo(); applyTheme(); toast('Import undone'); render();
}
function applyTheme() {
  const t = S.settings.theme; if (t === 'system') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t;
  // the status bar follows the theme chosen here, not only the phone's
  const m = $$('meta[name="theme-color"]'); m.forEach(x => { x.dataset.own = x.dataset.own || x.content; });
  m.forEach((x, i) => { x.content = m[t === 'dark' ? 0 : t === 'light' ? 1 : i].dataset.own; });
}
/* ======================= SHARE ======================= */
function appUrl() { return location.href.split('#')[0].replace(/index\.html$/, ''); }
async function share() {
  const url = appUrl();
  const data = { title: 'FMF Program', text: 'The Force Multiplication Fitness Program: the full one-year military training program on your phone. Free, works offline.', url };
  if (navigator.share && /^https?:/.test(url)) { try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  let qr = '';
  try { const q = qrcode(0, 'M'); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { }
  sheet(`<div class="sheet-h"><h2>Share with a Friend</h2><button class="btn small" data-close>Close</button></div>
    <p class="m0">Training partner, teammate, or anyone getting ready for selection: have them scan this with their phone camera, or send them the link. It's free, and everything they log stays on their own phone.</p>
    ${qr ? `<div class="qr">${qr}</div>` : ''}
    <input readonly value="${esc(url)}" id="shareUrl"><button class="btn primary wide" id="copyUrl">Copy link</button>
    <div class="card fs14"><b>Then add it to the home screen</b><ul class="lines mt6"><li><b>iPhone:</b> open the link in Safari, tap Share, then Add to Home Screen.</li><li><b>Android:</b> open the link in Chrome, tap ⋮, then Install app or Add to Home screen.</li></ul><p class="muted m0 mt6 fs13">After the first open it works with no signal.</p></div>`);
  $('#copyUrl').addEventListener('click', () => { const i = $('#shareUrl'); i.select(); try { navigator.clipboard.writeText(url).then(() => toast('Link copied'), () => { document.execCommand('copy'); toast('Link copied'); }); } catch (e) { document.execCommand('copy'); toast('Link copied'); } });
}
