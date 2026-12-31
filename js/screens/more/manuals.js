import { iosApp } from '../../device/platform.js';
import { esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { saveBlob, shareFile } from '../shared/give-file.js';
/* #more/manuals: the gym manuals, one PDF for each cycle, and downloading them. */

/** The files in manuals/. tests/suites/24-manuals.test.js fails when `pages` or `kb` are not those of the file. */
const MANUALS = [
  {
    number: 0,
    name: 'On-Ramp',
    sub: 'The 8-week base before the program',
    file: 'FMF-Manual-0-On-Ramp.pdf',
    pages: 44,
    kb: 566,
  },
  {
    number: 1,
    name: 'Hypertrophy',
    sub: 'Entry Week, 7 training weeks and Transition Week 1',
    file: 'FMF-Manual-1-Hypertrophy.pdf',
    pages: 46,
    kb: 1078,
  },
  {
    number: 2,
    name: 'Power',
    sub: '4 training weeks and Transition Week 2',
    file: 'FMF-Manual-2-Power.pdf',
    pages: 36,
    kb: 852,
  },
  {
    number: 3,
    name: 'Strength',
    sub: '7 training weeks and Transition Week 3',
    file: 'FMF-Manual-3-Strength.pdf',
    pages: 42,
    kb: 1008,
  },
  {
    number: 4,
    name: 'Endurance',
    sub: '11 training weeks and Transition Week 4',
    file: 'FMF-Manual-4-Endurance.pdf',
    pages: 50,
    kb: 1144,
  },
  {
    number: 5,
    name: 'Speed & Peak',
    sub: '4 training weeks and Transition Week 5',
    file: 'FMF-Manual-5-Speed-and-Peak.pdf',
    pages: 36,
    kb: 699,
  },
  {
    number: 6,
    name: 'Work Capacity',
    sub: '6 training weeks and Transition Week 6',
    file: 'FMF-Manual-6-Work-Capacity.pdf',
    pages: 40,
    kb: 935,
  },
  {
    number: 7,
    name: 'Run/Ruck',
    sub: '5 training weeks and the Final Week',
    file: 'FMF-Manual-7-Run-Ruck.pdf',
    pages: 38,
    kb: 862,
  },
];

const KB_PER_MB = 1024;
const SHOW_MB_FROM = 1000;
const KB_STEP = 10;

/** A file's size in KB, or in MB when it is large. */
const sizeText = kb =>
  kb < SHOW_MB_FROM
    ? `${Math.round(kb / KB_STEP) * KB_STEP} KB`
    : `${(kb / KB_PER_MB).toFixed(1)} MB`;

/** One manual in the list, with its download button. */
function manualRow({ number, name, sub, file, pages, kb }) {
  const title = `Manual ${number}: ${esc(name)}`;
  return `<div class="li man"><div class="t"><b>${title}</b><span>${esc(sub)}</span><span>${pages} pages · ${sizeText(kb)}</span></div>
      <a class="btn small" href="manuals/${esc(file)}" download="${esc(file)}" data-manual aria-label="Download ${title} (PDF)">Download</a></div>`;
}

/** The gym manuals at the bottom of More, each with a button to download it. */
export const viewManuals = () =>
  `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Gym Manuals</h2><p>One manual per cycle, ready to print and carry. Each has every week of the cycle, blank logs and a test sheet.</p></div>
    <div class="list mlist">${MANUALS.map(manualRow).join('')}</div>
    <div class="card stack mt10"><b>How to print</b>
      <ol class="lines"><li>Tap <b>Download</b> and open the PDF. On iPhone, tap <b>Share</b>, then <b>Print</b>. On Android, tap <b>⋮</b>, then <b>Print</b>. A computer works too.</li>
      <li>Pick <b>Letter</b> paper (8.5 × 11 in), <b>landscape</b>, at <b>100%</b> or actual size.</li>
      <li>For two-sided printing, pick <b>flip on short edge</b>.</li>
      <li>Bind or punch the <b>left short edge</b>. The margin is wider there.</li></ol>
      <p class="muted m0 fs13">Only need a few pages? Print a page range. The weekly logs are near the back.</p></div>`;

const HTTP_OK = 200; // the whole file, never a part of it
const MANUAL_CACHE = 'fmf-manuals-v2'; // as MANUALS in sw.js

const NO_SIGNAL = 'This manual saves to this phone the first time you download it with a signal.';

/** The cache for manuals, or null where the browser has none (some private windows): then a manual is only downloaded. */
async function manualCache() {
  try {
    return await caches.open(MANUAL_CACHE);
  } catch {
    return null;
  }
}

/** Fetches a manual, or throws an error with words for the user. */
async function fetchManual(url) {
  let response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error(
      navigator.onLine ? 'The download failed. Check your signal and try again.' : NO_SIGNAL,
    );
  }
  if (response.status !== HTTP_OK)
    throw new Error('This manual is not available right now. Try again later.');
  return response;
}

/** Keeps a manual on the phone for next time. False when that fails; the download still works. */
async function keepManual(cache, url, response) {
  try {
    await cache.put(url, response);
    return true;
  } catch {
    return false; // no space, or no cache
  }
}

/**
 * Gets a manual, from this phone when it was downloaded before. The app fetches it itself instead of leaving it to the link: a
 * browser sends a link's download past the service worker, so nothing would be kept for offline, and an error page could be
 * saved as a PDF.
 * @returns {Promise<{ blob: Blob, isKept: boolean }>}
 * @throws {Error} with a message for the user
 */
async function getManual(url) {
  const cache = await manualCache();
  const saved = await cache?.match(url).catch(() => null);
  if (saved) return { blob: await saved.blob(), isKept: true };
  const response = await fetchManual(url);
  const copy = response.clone();
  let blob;
  try {
    blob = await response.blob();
  } catch {
    throw new Error('The download was cut off. Try again.');
  }
  return { blob, isKept: await keepManual(cache, url, copy) };
}

/** Hands the PDF to the user. The iPhone app has no list of downloads, so there it opens the share sheet (Print, Save to Files). */
async function giveManual(blob, name) {
  if (iosApp() && (await shareFile(new File([blob], name, { type: 'application/pdf' }), name)))
    return;
  saveBlob(blob, name);
}

document.addEventListener('click', async event => {
  const link = event.target.closest('a[data-manual]');
  if (!link) return;
  event.preventDefault();
  if (link.getAttribute('aria-busy')) return; // a second tap while it is still downloading
  link.setAttribute('aria-busy', 'true');
  link.textContent = 'Getting it…';
  try {
    const { blob, isKept } = await getManual(link.href);
    await giveManual(blob, link.getAttribute('download'));
    if (!isKept) toast('Downloaded, but this phone could not keep a copy for offline.');
  } catch (error) {
    toast(error.message);
  }
  link.removeAttribute('aria-busy');
  link.textContent = 'Download';
});
