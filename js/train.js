/* FMF Program · Train tab: Today card, this week, next test, shortcuts. Program map: cycle tabs, the session grid, resets. */
'use strict';

/* ======================= TRAIN (HOME) ======================= */
// v1.9.0: today's session first, this week in one row, the next test, and shortcuts. The cycles and the full
// 52-week grid live on Program map (#map), one tap from the header.
const TEST_RE = /Phantoms Combine|\bTest\b|Retest/;
function nextTest(from) {
  if (!from) return null;
  const seq = seqOf(from), i = seq.indexOf(from);
  for (let k = i; k < seq.length; k++) { const id = seq[k]; if (!isDone(id) && TEST_RE.test(SESS[id].day.session)) return { id, away: k - i }; }
  return null;
}
function viewTrain(trackKey) {
  if (trackKey) trainTrack = trackKey;   // old #train/<cycle> links: Program map opens on that cycle
  const nx = pickup();
  const allDone = MAIN.every(isDone);
  const doneMain = MAIN.filter(isDone).length;
  let h = `<div class="page-h"><h1>Train</h1><a class="btn small" id="mapBtn" href="#map">Program map</a></div>` + installBanner() + nudges();
  if (allDone) {
    h += `<section class="pickup"><div class="eyebrow">Program complete</div><h2>52 weeks. Done.</h2>
      <p>Every session is checked off. Your logs, PRs, and test results stay. Start again to clear the check marks and run the year one more time.</p>
      <button class="btn primary wide" id="restartAll">Start the program again</button></section>`;
  } else if (nx) {
    const s = SESS[nx], tr = trackOf(s.track), started = own(S.logs, nx);
    const pl = plannedBurn(nx), bits = [`Session ${s.n} of ${tr.ids.length}`];
    if (pl && pl.sec >= 1200 && pl.sec <= 7200) bits.push(`about ${fmtMin(pl.sec)}`);
    if (pl && pl.kcal) bits.push(`${fmtKcal(pl.kcal)} (est.)`);
    h += `<section class="pickup" data-c="${tr.color}"><div class="eyebrow">Today · ${esc(tr.name)}${tr.weeks.length > 1 ? ' · ' + esc(s.week.label) : ''}</div>
      <h2>${esc(s.day.session)}</h2>
      <p>${esc(bits.join(' · '))}</p>
      <a class="btn primary wide" id="startBtn" href="#s/${nx}">${started ? 'Continue session' : 'Start session'}</a>
      <div class="progress" aria-hidden="true"><span data-pct="${(doneMain / MAIN.length * 100).toFixed(1)}"></span></div>
      <div class="eyebrow">${doneMain} of ${MAIN.length} sessions done</div></section>`;
    // This week, one row: tap a day to open it
    const wk = s.week;
    if (wk && wk.ids && wk.ids.length) {
      const info = wk.notes.length || wk.weekend.length || wk.running;
      h += `<div class="sec-h minor"><h2>This week</h2>${info ? `<button class="linkbtn" id="wkNotes">Week notes</button>` : ''}</div>
        <div class="wk-row">${wk.ids.map(id => { const x = SESS[id]; return `<a class="wk-day ${isDone(id) ? 'done' : ''} ${id === nx ? 'next' : ''}" href="#s/${id}" aria-label="Session ${x.n}, ${esc(x.day.day)}: ${esc(x.day.session)}${isDone(id) ? ', done' : ''}${id === nx ? ', up next' : ''}"><b>${x.n}</b><i>${esc(SHORTDAY[x.day.day] || '')}</i></a>`; }).join('')}</div>`;
    }
    const nt = nextTest(nx);
    if (nt) {
      const x = SESS[nt.id], when = nt.away === 0 ? 'today' : nt.away < 5 ? `in ${nt.away} session${nt.away > 1 ? 's' : ''}` : `in about ${Math.round(nt.away / 5)} week${Math.round(nt.away / 5) > 1 ? 's' : ''}`;
      h += `<a class="li next-test" href="#s/${nt.id}"><div class="t"><span class="eyebrow">Next test</span><b>${esc(x.day.session)}${trackOf(x.track).weeks.length > 1 ? ' · ' + esc(x.week.label) : ''}</b><span>${esc(when)}</span></div><span class="chev">›</span></a>`;
    }
    // Combine left the tab bar in v1.8.0: when one is next, its clock is one tap from Train
    if (/combine/i.test(s.day.session)) h += `<a class="li combine-card" href="#combine"><div class="t"><b>Combine day</b><span>Open the Phantoms Combine clock and scorer</span></div><span class="chev">›</span></a>`;
  }
  // outside the 52 weeks: small shortcuts, so they never compete with today's session
  h += `<div class="quick"><a class="qlink" href="#lib/hotel" data-c="${COLORS.hotel}"><b>Traveling?</b><span>Hotel WODs</span></a><a class="qlink" href="#more/workouts" data-c="${COLORS.wod}"><b>Extra work</b><span>WODs &amp; Gut Checks</span></a></div>`;
  h += backupBanner();
  return h;
}
function weekNotesSheet(w) {
  sheet(`<div class="sheet-h"><h2>${esc(w.label || 'Week notes')}</h2><button class="btn small" data-close>Close</button></div>
    ${w.running ? `<p class="muted m0">${esc(w.running)}</p>` : ''}${w.notes.map(n => `<p>${inline(n)}</p>`).join('')}${w.weekend.map(n => `<p>${weekendLinks(n)}</p>`).join('')}`);
}
/* ======================= PROGRAM MAP ======================= */
function viewMap(trackKey) {
  const nx = pickup();
  if (trackKey) trainTrack = trackKey;
  if (!trainTrack) trainTrack = nx ? SESS[nx].track : 'entry';
  const t = trackOf(trainTrack);
  let h = `<button class="back" data-back="#train">← Train</button><div class="cyc-head"><h2>Program map</h2><p>Every cycle and session. Tap a number to open it.</p></div>`;
  h += `<div class="cycles" role="tablist" aria-label="Cycles">${TRACKS.map(x => {
    const d = x.ids.filter(isDone).length;
    return `<button class="cyc" role="tab" data-c="${x.color}" data-track="${x.key}" aria-pressed="${x.key === trainTrack}"><small>${esc(x.short)}</small><b>${esc(x.name)}</b><small>${d}/${x.ids.length} done</small></button>`;
  }).join('')}</div>`;
  const td = t.ids.filter(isDone).length;
  h += `<div class="cyc-head"><div class="row"><h2 class="tcol" data-c="${t.color === '#2B2B2B' ? 'var(--fg)' : t.color}">${esc(t.name)}</h2><span class="spacer"></span>${td ? `<button class="btn small ghost" id="resetTrack">Reset ${esc(t.key.startsWith('c') ? 'cycle' : t.name)}</button>` : ''}</div>
    <p>${esc(t.objective || '')}</p></div>`;
  h += `<div class="weeks">${t.weeks.map((w, wi) => {
    const hasInfo = w.notes.length || w.weekend.length || w.running;
    return `<div><div class="wk-h">${t.weeks.length > 1 ? `<b>${esc(w.label)}</b>` : ''}${w.running ? `<span class="muted">${esc(w.running)}</span>` : ''}${hasInfo ? `<button class="wk-info" data-wk="${wi}" aria-expanded="false">Week notes</button>` : ''}</div>
      <div class="days">${w.ids.map(id => {
        const s = SESS[id];
        return `<a class="sess ${isDone(id) ? 'done' : ''} ${id === nx ? 'next' : ''} ${/combine|test/i.test(s.day.session) ? 'test' : ''}" href="#s/${id}" title="${esc(s.day.session)}" aria-label="Session ${s.n}, ${esc(s.day.day)}: ${esc(s.day.session)}${isDone(id) ? ', done' : ''}"><b>${s.n}</b><i>${SHORTDAY[s.day.day] || ''}</i></a>`;
      }).join('')}
      <div class="weekend" id="wk-${wi}" hidden>${w.notes.map(n => `<p>${inline(n)}</p>`).join('')}${w.weekend.map(n => `<p>${weekendLinks(n)}</p>`).join('')}</div></div></div>`;
  }).join('')}</div>`;
  return h;
}
// Book links are small: they're used once or twice, not every workout.
function bookButtons() {
  return `<div class="booklinks"><a class="btn small" href="${BOOK_FILES.pdf}" target="_blank" rel="noopener">Read the book (PDF)</a>
    <a class="btn small" href="${BOOK_FILES.epub}" download="FMF-Program.epub">Download EPUB</a></div>
    <p class="fine"><button class="linkbtn" data-kindle>How to open the EPUB on Kindle or Apple Books</button></p>`;
}

/* ---------- nudges on Train: assessment, fuel and weigh-in reminders (in the app only: no server, no push) ---------- */
const daysSince = d => isDay(d) ? Math.floor((Date.now() - new Date(d + 'T00:00:00').getTime()) / 864e5) : Infinity;
function nudgeList() {
  const st = S.settings, out = []; if (!st.welcomed || st.sample) return out;
  const t = today(), shown = k => st.nudged[k] !== t;
  // no test results yet: the program's loads come from them (On-Ramp needs none)
  if (!st.assessDismissed && st.start !== 'onramp' && !S.tests.length && !S.combine.length)
    out.push({ k: 'assess', c: 'var(--warn)', b: "You haven't done an assessment yet", s: 'The program works out your weights from your test results. Do the Entry Week tests, or log results you already know.',
      acts: `<a class="btn small primary" href="#s/entry-0-0">Entry Week tests</a><button class="btn small" data-logtest>Log a result</button>`, x: 'Dismiss: I won\'t be reminded again' });
  if (st.remindFuel && shown('fuel') && new Date().getHours() >= st.remindFuelHour && !hasFuel(t))
    out.push({ k: 'fuel', c: COLORS.c4, b: "Log today's fuel", s: 'Nothing logged today yet.', acts: `<a class="btn small primary" href="#food">Log fuel</a>`, x: 'Hide until tomorrow' });
  const lastBody = S.body.reduce((m, x) => (x.date > m ? x.date : m), '');
  if (st.remindWeigh && shown('weigh') && daysSince(lastBody) >= st.remindWeighDays)
    out.push({ k: 'weigh', c: COLORS.c5, b: lastBody ? 'Weigh-in due' : 'Log a weigh-in', s: lastBody ? `Last one ${fmtDate(lastBody)}. Bodyweight and waist keep your protein and calorie targets right.` : 'Bodyweight and waist set your protein and calorie targets.', acts: `<button class="btn small primary" data-weigh>Weigh in</button>`, x: 'Hide until tomorrow' });
  return out;
}
function nudges() {
  const n = nudgeList(); if (!n.length) return '';
  return `<div class="nudges">${n.map(x => `<div class="nudge" data-k="${x.k}" data-c="${x.c}"><div class="t"><b>${x.b}</b><span>${x.s}</span><div class="acts">${x.acts}</div></div><button class="x" data-nx="${x.k}" aria-label="${x.x}">✕</button></div>`).join('')}</div>`;
}
function wireNudges() {
  const box = $('.nudges'); if (!box) return;
  box.addEventListener('click', e => {
    const x = e.target.closest('[data-nx]');
    if (x) { const k = x.dataset.nx; if (k === 'assess') { S.settings.assessDismissed = true; toast('Got it. Log tests any time with the ＋ button.'); } else S.settings.nudged[k] = today(); save(); render(); return; }
    if (e.target.closest('[data-logtest]')) { go('#progress'); setTimeout(() => { if (route.name === 'progress') testForm(); }, 0); }
    if (e.target.closest('[data-weigh]')) weighSheet();
  });
}
// Step-by-step help for getting the EPUB into Kindle (Send to Kindle) or Apple Books.
function kindleHelp() {
  sheet(`<div class="sheet-h"><h2>Open the Book on Kindle</h2><button class="btn small" data-close>Close</button></div>
    <p class="m0">First tap <b>Download for Kindle or Apple Books (EPUB)</b>. Then use whichever way is easiest:</p>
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
    <p class="muted m0 fs13">The PDF opens right in the app. Open it once with a signal and it's saved on this phone for offline reading.</p>`);
}
document.addEventListener('click', e => { if (e.target.closest('[data-kindle]')) kindleHelp(); });
// "Weekend Mobility Routine" in the week notes opens the routine, with every flow movement listed.
function weekendLinks(n) {
  const i = TY.flows.findIndex(f => /^The Weekend Routine/.test(f.title));
  return i < 0 ? inline(n) : inline(n).replace('Weekend Mobility Routine', `<span class="ex-link" role="button" tabindex="0" data-flow="${i}">Weekend Mobility Routine</span>`);
}
AFTER.train = () => {
  const v = $('#view'); wireInstallBanner(); wireBackupBanner(); wireNudges();
  const wn = $('#wkNotes'); if (wn) wn.addEventListener('click', () => { const nx = pickup(); if (nx) weekNotesSheet(SESS[nx].week); });
  const ra = $('#restartAll'); if (ra) ra.addEventListener('click', () => confirmTap(ra, 'Tap again to start over', () => { S.done = {}; save(); trainTrack = 'entry'; toast('Program restarted. Logs and PRs kept.'); render(); }));
};
AFTER.map = () => {
  const v = $('#view');
  v.addEventListener('click', e => {
    const f = e.target.closest('.weekend [data-flow]'); if (f) showFlow(+f.dataset.flow);
    const bk = e.target.closest('[data-back]'); if (bk) go(bk.dataset.back);
  });
  v.querySelector('.cycles').addEventListener('click', e => { const b = e.target.closest('.cyc'); if (!b) return; trainTrack = b.dataset.track; render(); });
  const sel = v.querySelector('.cyc[aria-pressed="true"]'), row = v.querySelector('.cycles'); if (sel) row.scrollLeft = sel.offsetLeft - row.offsetLeft - (row.clientWidth - sel.offsetWidth) / 2;
  v.querySelectorAll('.wk-info').forEach(b => b.addEventListener('click', () => { const el = $('#wk-' + b.dataset.wk); el.hidden = !el.hidden; b.setAttribute('aria-expanded', !el.hidden); b.textContent = el.hidden ? 'Week notes' : 'Hide notes'; }));
  const rt = $('#resetTrack'); if (rt) rt.addEventListener('click', () => confirmTap(rt, 'Tap again to clear this cycle', () => { trackOf(trainTrack).ids.forEach(id => delete S.done[id]); save(); toast('Check marks cleared'); render(); }));
};

// Android home-screen app: a new-window link opens in a light in-app viewer that shows the PDF but ignores the
// links inside it (the book's contents page). Chrome itself follows them, so the book is handed to Chrome; where
// Chrome isn't installed, Android opens the plain address instead. Everywhere else the link opens as it is.
const androidApp = () => /Android/i.test(navigator.userAgent) && matchMedia('(display-mode: standalone)').matches;
const inChrome = url => { const u = new URL(url, location.href);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=${u.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`; };
let openURL = url => { location.href = url; };   // a variable, so tests can watch it
function openBook(a) {
  if (a.hasAttribute('download')) { const x = document.createElement('a'); x.href = a.href; x.download = a.getAttribute('download'); document.body.appendChild(x); x.click(); x.remove(); }
  else if (androidApp()) openURL(inChrome(a.href));
  else open(a.href, '_blank', 'noopener');
}
// Book links: on an Android home-screen app the PDF goes to Chrome (above). Offline, the book opens if it was saved
// on an earlier visit; otherwise the app says how to get it, instead of a failed download.
document.addEventListener('click', e => {
  const a = e.target.closest('.booklinks a'); if (!a) return;
  const toChrome = !a.hasAttribute('download') && androidApp();
  if (navigator.onLine && !toChrome) return;
  e.preventDefault();
  if (navigator.onLine) return openBook(a);
  caches.match(a.href).then(hit => {
    if (!hit) return toast('The book saves to this phone the first time you open it with a signal.');
    openBook(a);
  }).catch(() => toast('The book saves to this phone the first time you open it with a signal.'));
});
