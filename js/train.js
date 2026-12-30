/* FMF Program · Train tab: Today card, this week, one reminder. Program map: next test, cycle tabs, the session grid, resets. */
'use strict';

/* ======================= TRAIN (HOME) ======================= */
// v1.14.0: today's session, this week in one row, and at most one reminder. Nothing else. The cycles, the full
// 52-week grid and the next test live on Program map (#map); Hotel WODs and extra work live in More.
const TEST_RE = /Phantoms Combine|\bTest\b|Retest/;
function nextTest(from) {
  if (!from) return null;
  const seq = seqOf(from),
    i = seq.indexOf(from);
  for (let k = i; k < seq.length; k++) {
    const id = seq[k];
    if (!isDone(id) && TEST_RE.test(SESS[id].day.session)) return { id, away: k - i };
  }
  return null;
}
function viewTrain(trackKey) {
  if (trackKey) trainTrack = trackKey; // old #train/<cycle> links: Program map opens on that cycle
  const nx = pickup();
  const main = mainIds(),
    allDone = main.every(isDone);
  let h = `<div class="page-h"><h1>Train</h1><a class="btn small" id="mapBtn" href="#map">Program map</a></div>`;
  if (allDone) {
    h += `<section class="pickup"><div class="eyebrow">Program complete</div><h2>${main === MAIN ? '52 weeks. Done.' : 'You made it to the end.'}</h2>
      <p>${main === MAIN ? 'Every session' : 'Every session from the week you started'} is checked off. Your logs, PRs, and test results stay. Start again to clear the check marks and run the ${main === MAIN ? 'year one more time' : 'whole year from the Entry Week'}.</p>
      <button class="btn primary wide" id="restartAll">Start the program again</button></section>`;
  } else if (nx) {
    const s = SESS[nx],
      tr = trackOf(s.track),
      started = sessStarted(nx),
      ids = tr.key === 'onramp' ? tr.ids : main,
      nDone = ids.filter(isDone).length;
    const pl = plannedBurn(nx),
      min = pl && pl.sec >= 1200 && pl.sec <= 7200 ? `About ${fmtMin(pl.sec)}` : '';
    h += `<section class="pickup"><div class="eyebrow">Today · ${esc(tr.name)}${tr.weeks.length > 1 ? ' · ' + esc(s.week.label) : ''}</div>
      <h2>${esc(s.day.session)}</h2>
      ${min ? `<p>${esc(min)}</p>` : ''}
      <a class="btn primary wide" id="startBtn" href="#s/${nx}">${started ? 'Continue session' : 'Start session'}</a>
      <div class="progress" aria-hidden="true"><span data-pct="${((nDone / ids.length) * 100).toFixed(1)}"></span></div>
      <div class="eyebrow">${nDone} of ${ids.length} ${ids === main ? 'sessions' : 'On-Ramp sessions'} done</div></section>`;
    // This week, one row: tap a day to open it
    const wk = s.week;
    if (wk && wk.ids && wk.ids.length) {
      const info = wk.notes.length || wk.weekend.length || wk.running;
      h += `<div class="sec-h minor"><h2>This week</h2>${info ? `<button class="linkbtn" id="wkNotes">Week notes</button>` : ''}</div>
        <div class="wk-row">${wk.ids
          .map(id => {
            const x = SESS[id];
            return `<a class="wk-day ${isDone(id) ? 'done' : ''} ${id === nx ? 'next' : ''}" href="#s/${id}" aria-label="Session ${x.n}, ${esc(x.day.day)}: ${esc(x.day.session)}${isDone(id) ? ', done' : ''}${id === nx ? ', up next' : ''}"><b>${x.n}</b><i>${esc(SHORTDAY[x.day.day] || '')}</i></a>`;
          })
          .join('')}</div>`;
    }
  }
  h += reminder();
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
  const nt = nextTest(nx);
  if (nt) {
    const x = SESS[nt.id],
      wks = Math.round(nt.away / 5),
      when =
        nt.away === 0
          ? 'today'
          : nt.away < 5
            ? `in ${nt.away} session${nt.away > 1 ? 's' : ''}`
            : `in about ${wks} week${wks > 1 ? 's' : ''}`;
    h += `<p class="next-test m0">Next test: <a class="linkbtn" href="#s/${nt.id}">${esc(x.day.session)}</a>, ${esc(when)}</p>`;
  }
  h += `<div class="cycles" role="tablist" aria-label="Cycles">${TRACKS.map(x => {
    const d = x.ids.filter(isDone).length;
    return `<button class="cyc" role="tab" data-track="${x.key}" aria-pressed="${x.key === trainTrack}"><small>${esc(x.short)}</small><b>${esc(x.name)}</b><small>${d}/${x.ids.length} done</small></button>`;
  }).join('')}</div>`;
  const td = t.ids.filter(isDone).length;
  h += `<div class="cyc-head"><div class="row"><h2>${esc(t.name)}</h2><span class="spacer"></span>${td ? `<button class="btn small ghost" id="resetTrack">Reset ${esc(t.key.startsWith('c') ? 'cycle' : t.name)}</button>` : ''}</div>
    <p>${esc(t.objective || '')}</p></div>`;
  h += `<div class="weeks">${t.weeks
    .map((w, wi) => {
      const hasInfo = w.notes.length || w.weekend.length || w.running;
      return `<div><div class="wk-h">${t.weeks.length > 1 ? `<b>${esc(w.label)}</b>` : ''}${w.running ? `<span class="muted">${esc(w.running)}</span>` : ''}${hasInfo ? `<button class="wk-info" data-wk="${wi}" aria-expanded="false">Week notes</button>` : ''}</div>
      <div class="days">${w.ids
        .map(id => {
          const s = SESS[id];
          return `<a class="sess ${isDone(id) ? 'done' : ''} ${id === nx ? 'next' : ''} ${/combine|test/i.test(s.day.session) ? 'test' : ''}" href="#s/${id}" title="${esc(s.day.session)}" aria-label="Session ${s.n}, ${esc(s.day.day)}: ${esc(s.day.session)}${isDone(id) ? ', done' : ''}"><b>${s.n}</b><i>${SHORTDAY[s.day.day] || ''}</i></a>`;
        })
        .join('')}
      <div class="weekend" id="wk-${wi}" hidden>${w.notes.map(n => `<p>${inline(n)}</p>`).join('')}${w.weekend.map(n => `<p>${weekendLinks(n)}</p>`).join('')}</div></div></div>`;
    })
    .join('')}</div>`;
  return h;
}
// Book and manual links are small: they're used once or twice, not every workout. They sit together on More (v1.29.0).
function bookButtons() {
  return `<div class="booklinks"><a class="btn small" href="${BOOK_FILES.pdf}" target="_blank" rel="noopener">Read the book (PDF)</a>
    <a class="btn small" href="${BOOK_FILES.epub}" download="FMF-Program.epub">Download EPUB</a>
    <a class="btn small" href="#more/manuals">Gym manuals</a></div>
    <p class="fine"><button class="linkbtn" data-kindle>How to open the EPUB on Kindle or Apple Books</button></p>`;
}

/* ---------- the reminder on Train: assessment, backup, weigh-in, most important first (in the app only: no server, no push) ---------- */
const daysSince = d =>
  isDay(d) ? Math.floor((Date.now() - new Date(d + 'T00:00:00').getTime()) / 864e5) : Infinity;
function nudgeList() {
  const st = S.settings,
    out = [];
  if (!st.welcomed || st.sample) return out;
  const t = today(),
    shown = k => st.nudged[k] !== t;
  // no test results yet: the program's loads come from them (On-Ramp needs none)
  const nx = pickup(),
    testing = nx && ['entry', 'onramp'].includes(SESS[nx].track); // Today is already the Entry Week tests
  if (
    !st.assessDismissed &&
    !testing &&
    st.start !== 'onramp' &&
    !S.tests.length &&
    !S.combine.length
  )
    out.push({
      k: 'assess',
      b: 'No test results yet',
      s: 'Your weights are worked out from them.',
      act: '<button class="btn small" data-logtest>Log a test</button>',
      x: "Dismiss: I won't be reminded again",
    });
  if (backupDue() && shown('backup')) {
    const n = entryCount() - st.entriesAtBackup,
      last = st.lastBackup;
    out.push({
      k: 'backup',
      b: 'Back up your training',
      s: last
        ? n >= 100
          ? `${n} new entries since ${fmtDate(last)}.`
          : `Last backup ${fmtDate(last)}.`
        : 'It lives only on this phone.',
      act: '<button class="btn small" data-bk>Back up</button>',
      x: 'Hide until tomorrow',
    });
  }
  const lastWeigh = S.body.reduce((m, x) => (x.date > m ? x.date : m), '');
  if (st.remindWeigh && shown('weigh') && daysSince(lastWeigh) >= st.remindWeighDays)
    out.push({
      k: 'weigh',
      b: 'Weigh-in due',
      s: lastWeigh
        ? `Last one ${fmtDate(lastWeigh)}.`
        : 'Some of your weights are worked out from it.',
      act: '<button class="btn small" data-weigh>Weigh in</button>',
      x: 'Hide until tomorrow',
    });
  return out;
}
// One reminder at a time, under today's session. Hiding one keeps the next one quiet for a few hours, so they never queue up.
const QUIET = 3 * 36e5; // kept on this phone, so closing the app doesn't bring the next one up early
let quietUntil = (() => {
  try {
    const t = +localStorage.getItem('fmf-quiet');
    return t <= Date.now() + QUIET ? t || 0 : 0;
  } catch (e) {
    return 0;
  }
})();
function reminder() {
  if (Date.now() < quietUntil) return '';
  const x = nudgeList()[0];
  if (!x) return installBanner();
  return `<div class="nudge" data-k="${x.k}"><div class="t"><b>${x.b}</b><span>${x.s}</span></div>${x.act}<button class="x" data-nx="${x.k}" aria-label="${x.x}">✕</button></div>`;
}
function wireReminder() {
  const box = $('.nudge');
  if (!box) return;
  box.addEventListener('click', e => {
    const x = e.target.closest('[data-nx]');
    if (x) {
      const k = x.dataset.nx;
      quietUntil = Date.now() + QUIET;
      try {
        localStorage.setItem('fmf-quiet', quietUntil);
      } catch (e) {}
      if (k === 'assess') {
        S.settings.assessDismissed = true;
        toast('Got it. Log tests any time with the ＋ button.');
      } else S.settings.nudged[k] = today();
      save();
      render();
      return;
    }
    if (e.target.closest('[data-logtest]')) testForm();
    if (e.target.closest('[data-weigh]')) weighSheet();
    if (e.target.closest('[data-bk]')) exportData();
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
document.addEventListener('click', e => {
  if (e.target.closest('[data-kindle]')) kindleHelp();
});
// "Weekend Mobility Routine" in the week notes opens the routine, and its Deep Flow opens on its own.
function weekendLinks(n) {
  return inline(n).replace(
    /Weekend Mobility Routine|Deep Flow \d/g,
    m => `<span class="ex-link" role="button" tabindex="0" ${flowAttr(m)}>${m}</span>`,
  );
}
AFTER.train = () => {
  const v = $('#view');
  wireInstallBanner();
  wireReminder();
  const wn = $('#wkNotes');
  if (wn)
    wn.addEventListener('click', () => {
      const nx = pickup();
      if (nx) weekNotesSheet(SESS[nx].week);
    });
  const ra = $('#restartAll');
  if (ra)
    ra.addEventListener('click', () =>
      confirmTap(ra, 'Tap again to start over', () => {
        clearAllDone();
        save();
        trainTrack = 'entry';
        toast('Program restarted. Logs and PRs kept.');
        render();
      }),
    );
};
AFTER.map = () => {
  const v = $('#view');
  v.addEventListener('click', e => {
    const f = e.target.closest('.weekend [data-flow]');
    if (f) showFlow(+f.dataset.flow);
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
  v.querySelector('.cycles').addEventListener('click', e => {
    const b = e.target.closest('.cyc');
    if (!b) return;
    trainTrack = b.dataset.track;
    render();
  });
  const sel = v.querySelector('.cyc[aria-pressed="true"]'),
    row = v.querySelector('.cycles');
  if (sel)
    row.scrollLeft = sel.offsetLeft - row.offsetLeft - (row.clientWidth - sel.offsetWidth) / 2;
  v.querySelectorAll('.wk-info').forEach(b =>
    b.addEventListener('click', () => {
      const el = $('#wk-' + b.dataset.wk);
      el.hidden = !el.hidden;
      b.setAttribute('aria-expanded', !el.hidden);
      b.textContent = el.hidden ? 'Week notes' : 'Hide notes';
    }),
  );
  const rt = $('#resetTrack');
  if (rt)
    rt.addEventListener('click', () =>
      confirmTap(rt, 'Tap again to clear this cycle', () => {
        const ids = new Set(trackOf(trainTrack).ids);
        ids.forEach(id => delete S.done[id]);
        letGo(x => ids.has(x));
        save();
        toast('Check marks cleared');
        render();
      }),
    );
};

// Android home-screen app: a new-window link opens in a light in-app viewer that shows the PDF but ignores the
// links inside it (the book's contents page). Chrome itself follows them, so the book is handed to Chrome; where
// Chrome isn't installed, Android opens the plain address instead. Everywhere else the link opens as it is.
const androidApp = () =>
  /Android/i.test(navigator.userAgent) && matchMedia('(display-mode: standalone)').matches;
const inChrome = url => {
  const u = new URL(url, location.href);
  return `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=${u.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`;
};
let openURL = url => {
  location.href = url;
}; // a variable, so tests can watch it
function openBook(a) {
  if (a.hasAttribute('download')) {
    const x = document.createElement('a');
    x.href = a.href;
    x.download = a.getAttribute('download');
    document.body.appendChild(x);
    x.click();
    x.remove();
  } else if (androidApp()) openURL(inChrome(a.href));
  else open(a.href, '_blank', 'noopener');
}
// Book links: on an Android home-screen app the PDF goes to Chrome (above). Offline, the book opens if it was saved
// on an earlier visit; otherwise the app says how to get it, instead of a failed download.
document.addEventListener('click', e => {
  const a = e.target.closest('.booklinks a');
  if (!a) return;
  const toChrome = !a.hasAttribute('download') && androidApp();
  if (navigator.onLine && !toChrome) return;
  e.preventDefault();
  if (navigator.onLine) return openBook(a);
  caches
    .match(a.href)
    .then(hit => {
      if (!hit)
        return toast('The book saves to this phone the first time you open it with a signal.');
      openBook(a);
    })
    .catch(() => toast('The book saves to this phone the first time you open it with a signal.'));
});
