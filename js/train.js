/* FMF Program · Train tab: pick-up card, cycle tabs, numbered session grid, resets. */
'use strict';

/* ======================= TRAIN (HOME) ======================= */
function viewTrain(trackKey) {
  const nx = pickup();
  const allDone = MAIN.every(isDone);
  if (trackKey) trainTrack = trackKey;
  if (!trainTrack) trainTrack = nx ? SESS[nx].track : 'entry';
  const t = trackOf(trainTrack);
  const doneMain = MAIN.filter(isDone).length;
  let h = installBanner() + backupBanner();
  if (allDone) {
    h += `<section class="pickup"><div class="eyebrow">Program complete</div><h2>52 weeks. Done.</h2>
      <p>Every session is checked off. Your logs, PRs, and test results stay. Start again to clear the check marks and run the year one more time.</p>
      <button class="btn primary wide" id="restartAll">Start the program again</button></section>`;
  } else if (nx) {
    const s = SESS[nx], tr = trackOf(s.track);
    h += `<section class="pickup"><div class="eyebrow">Pick up here</div>
      <h2>${esc(s.day.session)}</h2>
      <p>${esc(tr.name)}${tr.weeks.length > 1 ? ' · ' + esc(s.week.label) : ''} · ${esc(s.day.day)} · Session ${s.n} of ${tr.ids.length}</p>
      <a class="btn primary wide" href="#s/${nx}">Open session</a>
      <div class="progress" aria-hidden="true"><span style="width:${(doneMain / MAIN.length * 100).toFixed(1)}%"></span></div>
      <div class="eyebrow">${doneMain} of ${MAIN.length} sessions done</div></section>`;
  }
  h += `<div class="cycles" role="tablist" aria-label="Cycles">${TRACKS.map(x => {
    const d = x.ids.filter(isDone).length;
    return `<button class="cyc" role="tab" style="--c:${x.color}" data-track="${x.key}" aria-pressed="${x.key === trainTrack}"><small>${esc(x.short)}</small><b>${esc(x.name)}</b><small>${d}/${x.ids.length} done</small></button>`;
  }).join('')}</div>`;
  const td = t.ids.filter(isDone).length;
  h += `<div class="cyc-head"><div class="row"><h2 style="color:${t.color === '#2B2B2B' ? 'var(--fg)' : t.color}">${esc(t.name)}</h2><span class="spacer"></span>${td ? `<button class="btn small ghost" id="resetTrack">Reset ${esc(t.key.startsWith('c') ? 'cycle' : t.name)}</button>` : ''}</div>
    <p>${esc(t.objective || '')}</p></div>`;
  h += `<div class="weeks">${t.weeks.map((w, wi) => {
    const hasInfo = w.notes.length || w.weekend.length || w.running;
    return `<div><div class="wk-h">${t.weeks.length > 1 ? `<b>${esc(w.label)}</b>` : ''}${w.running ? `<span class="muted">${esc(w.running)}</span>` : ''}${hasInfo ? `<button class="wk-info" data-wk="${wi}" aria-expanded="false">Week notes</button>` : ''}</div>
      <div class="days">${w.ids.map(id => {
        const s = SESS[id];
        return `<a class="sess ${isDone(id) ? 'done' : ''} ${id === nx ? 'next' : ''} ${/combine|test/i.test(s.day.session) ? 'test' : ''}" href="#s/${id}" title="${esc(s.day.session)}" aria-label="Session ${s.n}, ${esc(s.day.day)}: ${esc(s.day.session)}${isDone(id) ? ', done' : ''}"><b>${s.n}</b><i>${SHORTDAY[s.day.day] || ''}</i></a>`;
      }).join('')}
      <div class="weekend" id="wk-${wi}" hidden>${w.notes.map(n => `<p>${inline(n)}</p>`).join('')}${w.weekend.map(n => `<p>${inline(n)}</p>`).join('')}</div></div></div>`;
  }).join('')}</div>`;
  h += `<div class="sec-h"><h2>Read the Book</h2></div><div class="booklinks" style="margin-top:0">${bookButtons()}</div>`;
  return h;
}
function bookButtons() {
  return `<a class="btn primary" href="${BOOK_FILES.pdf}" target="_blank" rel="noopener">Read the Book (PDF)</a>
    <a class="btn" href="${BOOK_FILES.epub}" download="FMF-Program.epub">Download for Kindle or Apple Books (EPUB)</a>
    <button class="btn ghost" data-kindle>How to open it on Kindle</button>`;
}
// Step-by-step help for getting the EPUB into Kindle (Send to Kindle) or Apple Books.
function kindleHelp() {
  sheet(`<div class="sheet-h"><h2>Open the Book on Kindle</h2><button class="btn small" data-close>Close</button></div>
    <p style="margin:0">First tap <b>Download for Kindle or Apple Books (EPUB)</b>. Then use whichever way is easiest:</p>
    <div class="card stack"><b>From your phone (Kindle app)</b>
      <ol class="lines"><li>Find the downloaded <b>FMF-Program.epub</b> (iPhone: the Files app, Downloads. Android: Files or Downloads).</li>
      <li>Tap <b>Share</b> and choose the <b>Kindle</b> app.</li>
      <li>Tap <b>Send</b>. In a few minutes the book shows up in your Kindle library on every device.</li></ol></div>
    <div class="card stack"><b>By email</b>
      <ol class="lines"><li>Find your Send to Kindle address: on Amazon, open <b>Manage Your Content and Devices → Preferences → Personal Document Settings</b>. It ends in <b>@kindle.com</b>.</li>
      <li>On that same page, add the email you'll send from to the <b>Approved Personal Document E-mail List</b>.</li>
      <li>Email the EPUB as an attachment to your @kindle.com address.</li></ol></div>
    <div class="card stack"><b>From a computer</b>
      <ol class="lines"><li>Go to <b>amazon.com/sendtokindle</b> and sign in.</li><li>Drag in the EPUB file and click <b>Send</b>.</li></ol></div>
    <div class="card stack"><b>Apple Books instead</b>
      <ol class="lines"><li>Tap the downloaded EPUB in the Files app.</li><li>Tap <b>Share</b>, then <b>Books</b>.</li></ol></div>
    <p class="muted" style="margin:0;font-size:13px">The PDF opens right in the app. Open it once with a signal and it's saved on this phone for offline reading.</p>`);
}
document.addEventListener('click', e => { if (e.target.closest('[data-kindle]')) kindleHelp(); });
AFTER.train = () => {
  const v = $('#view'); wireInstallBanner(); wireBackupBanner();
  v.querySelector('.cycles').addEventListener('click', e => { const b = e.target.closest('.cyc'); if (!b) return; trainTrack = b.dataset.track; render(); });
  const sel = v.querySelector('.cyc[aria-pressed="true"]'), row = v.querySelector('.cycles'); if (sel) row.scrollLeft = sel.offsetLeft - row.offsetLeft - (row.clientWidth - sel.offsetWidth) / 2;
  v.querySelectorAll('.wk-info').forEach(b => b.addEventListener('click', () => { const el = $('#wk-' + b.dataset.wk); el.hidden = !el.hidden; b.setAttribute('aria-expanded', !el.hidden); b.textContent = el.hidden ? 'Week notes' : 'Hide notes'; }));
  const rt = $('#resetTrack'); if (rt) rt.addEventListener('click', () => confirmTap(rt, 'Tap again to clear this cycle', () => { trackOf(trainTrack).ids.forEach(id => delete S.done[id]); save(); toast('Check marks cleared'); render(); }));
  const ra = $('#restartAll'); if (ra) ra.addEventListener('click', () => confirmTap(ra, 'Tap again to start over', () => { S.done = {}; save(); trainTrack = 'entry'; toast('Program restarted. Logs and PRs kept.'); render(); }));
};
