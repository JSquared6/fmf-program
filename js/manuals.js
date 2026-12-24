/* FMF Program · Gym manuals: one print-ready PDF per cycle, downloaded from More → Gym Manuals (v1.10.0).
   The PDFs sit in manuals/ and are not part of the install. Each one is saved on the phone the first time it is
   downloaded, in its own cache (MANUALS in sw.js). Raise MANUALS there whenever a PDF changes. */
'use strict';

// pages and kb describe the files in manuals/. tests/suites/16-v1100-manuals.test.js fails if they drift.
const MANUALS = [
  { n: 0, k: 'onramp', name: 'On-Ramp', sub: 'The 8-week base before the program', file: 'FMF-Manual-0-On-Ramp.pdf', pages: 42, kb: 558 },
  { n: 1, k: 'c1', name: 'Hypertrophy', sub: 'Entry Week, 7 training weeks and Transition Week 1', file: 'FMF-Manual-1-Hypertrophy.pdf', pages: 42, kb: 915 },
  { n: 2, k: 'c2', name: 'Power', sub: '4 training weeks and Transition Week 2', file: 'FMF-Manual-2-Power.pdf', pages: 34, kb: 731 },
  { n: 3, k: 'c3', name: 'Strength', sub: '7 training weeks and Transition Week 3', file: 'FMF-Manual-3-Strength.pdf', pages: 42, kb: 889 },
  { n: 4, k: 'c4', name: 'Endurance', sub: '11 training weeks and Transition Week 4', file: 'FMF-Manual-4-Endurance.pdf', pages: 50, kb: 1065 },
  { n: 5, k: 'c5', name: 'Speed & Peak', sub: '4 training weeks and Transition Week 5', file: 'FMF-Manual-5-Speed-and-Peak.pdf', pages: 36, kb: 618 },
  { n: 6, k: 'c6', name: 'Work Capacity', sub: '6 training weeks and Transition Week 6', file: 'FMF-Manual-6-Work-Capacity.pdf', pages: 40, kb: 855 },
  { n: 7, k: 'c7', name: 'Run/Ruck', sub: '5 training weeks and the Final Week', file: 'FMF-Manual-7-Run-Ruck.pdf', pages: 38, kb: 782 },
];
const manualSize = kb => kb < 1000 ? `${Math.round(kb / 10) * 10} KB` : `${(kb / 1024).toFixed(1)} MB`;
const MANUAL_OFFLINE = 'This manual saves to this phone the first time you download it with a signal.';

function viewManuals() {
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Gym Manuals</h2><p>One manual per cycle, ready to print and carry. Each has every week of the cycle, blank logs and a test sheet.</p></div>
    <div class="list mlist">${MANUALS.map(m => `<div class="li accent man" data-c="${esc(COLORS[m.k])}"><div class="t"><b>Manual ${m.n}: ${esc(m.name)}</b><span>${esc(m.sub)}</span><span>${m.pages} pages · ${manualSize(m.kb)}</span></div>
      <a class="btn small" href="manuals/${esc(m.file)}" download="${esc(m.file)}" data-manual aria-label="Download Manual ${m.n}: ${esc(m.name)} (PDF)">Download</a></div>`).join('')}</div>
    <div class="card stack mt10"><b>How to print</b>
      <ol class="lines"><li>Open the downloaded PDF. On iPhone, tap <b>Share</b>, then <b>Print</b>. On Android, tap <b>⋮</b>, then <b>Print</b>. A computer works too.</li>
      <li>Pick <b>Letter</b> paper (8.5 × 11 in), <b>landscape</b>, at <b>100%</b> or actual size.</li>
      <li>For two-sided printing, pick <b>flip on short edge</b>.</li>
      <li>Bind or punch the <b>left short edge</b>. The margin is wider there.</li></ol>
      <p class="muted m0 fs13">Only need a few pages? Print a page range. The weekly logs are near the back.</p></div>`;
}
// Browsers send a download straight to the network, past the service worker, so the app saves its own copy:
// with a signal the link downloads as usual, and a second request through sw.js keeps the file for next time.
// Offline, the saved copy is handed over as a file. If there isn't one, the app says how to get it.
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-manual]'); if (!a) return;
  if (navigator.onLine) { fetch(a.href).catch(() => { }); return; }
  e.preventDefault();
  caches.match(a.href).then(hit => hit ? hit.blob().then(b => saveBlob(b, a.getAttribute('download'))) : toast(MANUAL_OFFLINE)).catch(() => toast(MANUAL_OFFLINE));
});
function saveBlob(blob, name) {
  const x = document.createElement('a'), url = URL.createObjectURL(blob);
  x.href = url; x.download = name; document.body.appendChild(x); x.click(); x.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
