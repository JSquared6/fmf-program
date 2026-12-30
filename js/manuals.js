/* FMF Program · Gym manuals: one print-ready PDF per cycle, downloaded from More → Gym Manuals (v1.18.0).
   The PDFs sit in manuals/ and are not part of the install. Each one is saved on the phone the first time it is
   downloaded, in its own cache. Whenever a PDF changes, raise MANUAL_CACHE here and MANUALS in sw.js together. */
'use strict';

// pages and kb describe the files in manuals/. tests/suites/24-manuals.test.js fails if they drift.
const MANUALS = [
  {
    n: 0,
    k: 'onramp',
    name: 'On-Ramp',
    sub: 'The 8-week base before the program',
    file: 'FMF-Manual-0-On-Ramp.pdf',
    pages: 44,
    kb: 566,
  },
  {
    n: 1,
    k: 'c1',
    name: 'Hypertrophy',
    sub: 'Entry Week, 7 training weeks and Transition Week 1',
    file: 'FMF-Manual-1-Hypertrophy.pdf',
    pages: 46,
    kb: 1078,
  },
  {
    n: 2,
    k: 'c2',
    name: 'Power',
    sub: '4 training weeks and Transition Week 2',
    file: 'FMF-Manual-2-Power.pdf',
    pages: 36,
    kb: 852,
  },
  {
    n: 3,
    k: 'c3',
    name: 'Strength',
    sub: '7 training weeks and Transition Week 3',
    file: 'FMF-Manual-3-Strength.pdf',
    pages: 42,
    kb: 1008,
  },
  {
    n: 4,
    k: 'c4',
    name: 'Endurance',
    sub: '11 training weeks and Transition Week 4',
    file: 'FMF-Manual-4-Endurance.pdf',
    pages: 50,
    kb: 1144,
  },
  {
    n: 5,
    k: 'c5',
    name: 'Speed & Peak',
    sub: '4 training weeks and Transition Week 5',
    file: 'FMF-Manual-5-Speed-and-Peak.pdf',
    pages: 36,
    kb: 699,
  },
  {
    n: 6,
    k: 'c6',
    name: 'Work Capacity',
    sub: '6 training weeks and Transition Week 6',
    file: 'FMF-Manual-6-Work-Capacity.pdf',
    pages: 40,
    kb: 935,
  },
  {
    n: 7,
    k: 'c7',
    name: 'Run/Ruck',
    sub: '5 training weeks and the Final Week',
    file: 'FMF-Manual-7-Run-Ruck.pdf',
    pages: 38,
    kb: 862,
  },
];
const manualSize = kb =>
  kb < 1000 ? `${Math.round(kb / 10) * 10} KB` : `${(kb / 1024).toFixed(1)} MB`;
const MANUAL_CACHE = 'fmf-manuals-v2';
const MANUAL_OFFLINE =
  'This manual saves to this phone the first time you download it with a signal.';

function viewManuals() {
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Gym Manuals</h2><p>One manual per cycle, ready to print and carry. Each has every week of the cycle, blank logs and a test sheet.</p></div>
    <div class="list mlist">${MANUALS.map(
      m => `<div class="li man"><div class="t"><b>Manual ${m.n}: ${esc(m.name)}</b><span>${esc(m.sub)}</span><span>${m.pages} pages · ${manualSize(m.kb)}</span></div>
      <a class="btn small" href="manuals/${esc(m.file)}" download="${esc(m.file)}" data-manual aria-label="Download Manual ${m.n}: ${esc(m.name)} (PDF)">Download</a></div>`,
    ).join('')}</div>
    <div class="card stack mt10"><b>How to print</b>
      <ol class="lines"><li>Tap <b>Download</b> and open the PDF. On iPhone, tap <b>Share</b>, then <b>Print</b>. On Android, tap <b>⋮</b>, then <b>Print</b>. A computer works too.</li>
      <li>Pick <b>Letter</b> paper (8.5 × 11 in), <b>landscape</b>, at <b>100%</b> or actual size.</li>
      <li>For two-sided printing, pick <b>flip on short edge</b>.</li>
      <li>Bind or punch the <b>left short edge</b>. The margin is wider there.</li></ol>
      <p class="muted m0 fs13">Only need a few pages? Print a page range. The weekly logs are near the back.</p></div>`;
}
// The app fetches the file itself instead of letting the link do it: a browser sends a link download straight to the
// network, past the service worker, so nothing would be kept for offline and an error page could be saved as a PDF.
// Returns { blob, kept }. Throws an Error whose message is for the user.
async function getManual(url) {
  let c = null;
  try {
    c = await caches.open(MANUAL_CACHE);
  } catch (e) {} // no cache storage (some private windows): download only
  const hit = c && (await c.match(url).catch(() => null));
  if (hit) return { blob: await hit.blob(), kept: true };
  let res;
  try {
    res = await fetch(url);
  } catch (e) {
    throw new Error(
      navigator.onLine ? 'The download failed. Check your signal and try again.' : MANUAL_OFFLINE,
    );
  }
  if (res.status !== 200)
    throw new Error('This manual is not available right now. Try again later.');
  const copy = res.clone();
  let blob;
  try {
    blob = await res.blob();
  } catch (e) {
    throw new Error('The download was cut off. Try again.');
  }
  let kept = false;
  if (c)
    try {
      await c.put(url, copy);
      kept = true;
    } catch (e) {}
  return { blob, kept };
}
let iosApp = () =>
  (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) &&
  isStandalone(); // a variable, so tests can set it
// A home-screen app on iPhone has no downloads list, so it opens the share sheet (Print, Save to Files). Everywhere else it is a download.
async function giveManual(blob, name) {
  if (iosApp())
    try {
      const file = new File([blob], name, { type: 'application/pdf' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: name });
        return;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  saveBlob(blob, name);
}
function saveBlob(blob, name) {
  const x = document.createElement('a'),
    url = URL.createObjectURL(blob);
  x.href = url;
  x.download = name;
  document.body.appendChild(x);
  x.click();
  x.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
document.addEventListener('click', async e => {
  const a = e.target.closest('a[data-manual]');
  if (!a) return;
  e.preventDefault();
  if (a.getAttribute('aria-busy')) return; // a second tap while it is still downloading
  a.setAttribute('aria-busy', 'true');
  a.textContent = 'Getting it…';
  try {
    const m = await getManual(a.href);
    await giveManual(m.blob, a.getAttribute('download'));
    if (!m.kept) toast('Downloaded, but this phone could not keep a copy for offline.');
  } catch (err) {
    toast(err.message);
  }
  a.removeAttribute('aria-busy');
  a.textContent = 'Download';
});
