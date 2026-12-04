/* FMF Program · Settings, backup export/import, theme, start over, and sharing. */
'use strict';

/* ======================= SETTINGS + BACKUP ======================= */
function viewSettings() {
  const st = S.settings;
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Settings</h2></div>
  <div class="stack" style="margin-top:10px">
    <div class="card stack"><b>Units</b><div class="seg" id="setU"><button data-v="lb" aria-pressed="${st.units === 'lb'}">Pounds (lb)</button><button data-v="kg" aria-pressed="${st.units === 'kg'}">Kilograms (kg)</button></div><p class="muted" style="margin:0;font-size:13px">Switching converts how everything shows. Nothing you logged changes.</p></div>
    <div class="card stack"><b>Combine bracket</b><div class="seg" id="setBr"><button data-v="M" aria-pressed="${st.bracket === 'M'}">Male</button><button data-v="F" aria-pressed="${st.bracket === 'F'}">Female</button></div><p class="muted" style="margin:0;font-size:13px">Sets Combine loads, scoring, and target standards.</p></div>
    <div class="card stack"><b>Theme</b><div class="grid3" id="setTheme">${['system', 'dark', 'light'].map(t => `<button class="btn small ${st.theme === t ? 'primary' : ''}" data-v="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>
    <div class="card stack"><b>Maintenance calories</b><input id="setMaint" type="number" min="0" inputmode="numeric" placeholder="e.g. 2800" value="${esc(st.maint || '')}"><p class="muted" style="margin:0;font-size:13px">Track 2 weeks without changing anything. If your weight held steady in week 2, that week's daily average is your maintenance.</p></div>
    <div class="card stack"><b>Back up your data</b><p class="muted" style="margin:0;font-size:13px">Everything lives on this phone only. Export a backup about once a month, and before you switch phones. ${st.lastBackup ? `Last backup: <b>${fmtDate(st.lastBackup)}</b>.` : '<b>No backup yet.</b>'}</p>
      <div class="grid2"><button class="btn" id="exp">Export backup</button><button class="btn" id="imp">Import backup</button></div><input type="file" id="impFile" accept="application/json,.json" hidden>
      ${undoDate() ? `<button class="btn" id="undoImp">Undo the import from ${fmtDate(undoDate())}</button><p class="muted" style="margin:0;font-size:13px">Puts back the data this phone had before that backup was imported.</p>` : ''}</div>
    <div class="card stack"><b>Start over</b><p class="muted" style="margin:0;font-size:13px">Clear every check mark and run the program again. Your logs, PRs, tests, and food history stay. To clear one cycle, use the Reset button on that cycle. To clear one session, open it and tap Reset this session.</p>
      <button class="btn" id="clrDone">Clear all check marks</button>
      ${st.sample ? '<button class="btn" id="clrSample">Remove the sample data</button>' : ''}
      <button class="btn" id="wipe" style="color:var(--bad)">Erase everything on this phone</button></div>
    <div class="card stack"><b>About</b>
      <dl class="about"><dt>App version</dt><dd>${APP_VERSION}</dd><dt>Data version</dt><dd>${SCHEMA_VERSION}</dd><dt>Installed</dt><dd>${isStandalone() ? 'Yes, running from the home screen' : 'No, running in the browser'}</dd><dt>Storage</dt><dd>${DB.db ? 'On this phone (IndexedDB)' : 'On this phone (backup storage)'}</dd></dl>
      <p class="muted" style="margin:0;font-size:13px">Stuck on an old version, or a screen won't load? Reset the app files. Your training data stays.</p>
      <button class="btn" id="resetCache">Reset app files</button>
      <p class="muted" style="margin:0;font-size:12px">${esc(TY.title)} by ${esc(TY.author)}. Fonts: Oswald and Inter (SIL Open Font License). QR codes: qrcode-generator (MIT).</p></div>
  </div>`;
}
AFTER.settings = () => {
  const v = $('#view');
  v.addEventListener('click', e => { const bk = e.target.closest('[data-back]'); if (bk) go(bk.dataset.back); });
  $('#setU').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.settings.units = b.dataset.v; save(); render(); });
  $('#resetCache').addEventListener('click', e => confirmTap(e.currentTarget, 'Tap again to reset app files', resetCache));
  const cs = $('#clrSample'); if (cs) cs.addEventListener('click', () => confirmTap(cs, 'Tap again to remove the sample', clearSample));
  $('#setBr').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.settings.bracket = b.dataset.v; save(); render(); });
  $('#setTheme').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.settings.theme = b.dataset.v; applyTheme(); save(); render(); });
  $('#setMaint').addEventListener('input', e => { S.settings.maint = numText(e.target.value, 'cal', n => Math.round(n)); save(); });
  $('#exp').addEventListener('click', exportData);
  $('#imp').addEventListener('click', () => $('#impFile').click());
  $('#impFile').addEventListener('change', importData);
  const ui = $('#undoImp'); if (ui) ui.addEventListener('click', e => confirmTap(e.currentTarget, 'Tap again to undo the import', undoImport));
  $('#clrDone').addEventListener('click', e => confirmTap(e.currentTarget, 'Tap again to clear all check marks', () => { S.done = {}; save(); toast('All check marks cleared'); }));
  $('#wipe').addEventListener('click', e => confirmTap(e.currentTarget, 'Tap again: this deletes everything', () => { S = BLANK(); save(); clearUndo(); applyTheme(); toast('Everything erased'); go('#train'); }));
};
// On phones that can share files (iPhone, most Android), the backup opens the share sheet: Save to Files, Drive, email, or a message.
// Elsewhere it downloads.
async function exportData() {
  flush();
  const name = `fmf-backup-${today()}.json`;
  const text = JSON.stringify({ app: 'fmf-program', appVersion: APP_VERSION, schemaVersion: SCHEMA_VERSION, exported: new Date().toISOString(), data: S }, null, 1);
  const done = () => { S.settings.lastBackup = today(); save(); if (route.name === 'settings' || route.name === 'tests' || route.name === 'train') render(); };
  try {
    const file = new File([text], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'FMF Program backup' }); done(); toast('Backup saved'); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); done(); toast('Backup saved to your downloads');
}
// Importing replaces everything on the phone, so the data from before is kept and can be put back from Settings.
// Nothing changes unless the whole file checks out and the new data is safely saved.
function importData(e) {
  const f = e.target.files[0]; e.target.value = '';   // cleared now, so the same file can be picked again
  if (!f) return;
  if (f.size > 20e6) return toast('That file is too big to be a backup');
  const r = new FileReader();
  r.onload = async () => {
    let j, d, next;
    try {
      j = JSON.parse(r.result); d = j && (j.data || j);
      if (!d || typeof d !== 'object' || Array.isArray(d) || !('done' in d) || !('tests' in d)) throw 0;
    } catch (err) { return toast("That file isn't an FMF backup"); }
    // A newer app may have saved data this version doesn't know about. Importing would quietly drop it.
    if (Math.max(schemaOf(d.schemaVersion), schemaOf(j.schemaVersion)) > SCHEMA_VERSION) return toast('This backup came from a newer version of the app. Update the app, then import it again.');
    try { next = hydrate(d); } catch (err) { return toast("That file isn't an FMF backup"); }
    flush();
    const prev = S, kept = await DB.keep('preimport', prev);
    S = next;
    if (!(await flush())) { S = prev; if (kept) DB.drop('preimport'); return toast("Can't save the backup on this phone. Nothing was changed."); }
    try { if (kept) localStorage.setItem('fmf-undo-import', today()); else localStorage.removeItem('fmf-undo-import'); } catch (x) { }
    applyTheme(); toast('Backup restored'); go('#train');
  };
  r.onerror = () => toast("Couldn't read that file");
  r.readAsText(f);
}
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
}
/* ======================= SHARE ======================= */
function appUrl() { return location.href.split('#')[0].replace(/index\.html$/, ''); }
async function share() {
  const url = appUrl();
  const data = { title: 'FMF Program', text: 'The Force Multiplication Fitness Program: the full one-year military training program on your phone. Free, works offline.', url };
  if (navigator.share && /^https?:/.test(url)) { try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  let qr = '';
  try { const q = qrcode(0, 'M'); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { }
  sheet(`<div class="sheet-h"><h2>Share the App</h2><button class="btn small" data-close>Close</button></div>
    <p style="margin:0">Have a friend scan this with their phone camera, or send them the link.</p>
    ${qr ? `<div class="qr">${qr}</div>` : ''}
    <input readonly value="${esc(url)}" id="shareUrl"><button class="btn primary wide" id="copyUrl">Copy link</button>
    <div class="card" style="font-size:14px"><b>Then add it to the home screen</b><ul class="lines" style="margin-top:6px"><li><b>iPhone:</b> open the link in Safari, tap Share, then Add to Home Screen.</li><li><b>Android:</b> open the link in Chrome, tap ⋮, then Install app or Add to Home screen.</li></ul><p class="muted" style="margin:6px 0 0;font-size:13px">After the first open it works with no signal.</p></div>`);
  $('#copyUrl').addEventListener('click', () => { const i = $('#shareUrl'); i.select(); try { navigator.clipboard.writeText(url).then(() => toast('Link copied'), () => { document.execCommand('copy'); toast('Link copied'); }); } catch (e) { document.execCommand('copy'); toast('Link copied'); } });
}
$('#shareBtn').addEventListener('click', share);
