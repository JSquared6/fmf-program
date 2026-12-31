import { BOOK_FILES } from '../../config.js';
import { androidApp, inChrome } from '../../device/platform.js';
import { toast } from '../../lib/feedback.js';
import { sheet, sheetHead } from '../../ui/sheet.js';
/* The book: its links on More, help to read it on a Kindle, and opening it on Android and without a signal. */

/** The book and manual links. They are small: used once or twice, not every workout. */
export const bookButtons = () =>
  `<div class="booklinks"><a class="btn small" href="${BOOK_FILES.pdf}" target="_blank" rel="noopener">Read the book (PDF)</a>
    <a class="btn small" href="${BOOK_FILES.epub}" download="FMF-Program.epub">Download EPUB</a>
    <a class="btn small" href="#more/manuals">Gym manuals</a></div>
    <p class="fine"><button class="linkbtn" data-kindle>How to open the EPUB on Kindle or Apple Books</button></p>`;

/** Step by step: the EPUB into Kindle (Send to Kindle) or Apple Books. */
function kindleHelp() {
  sheet(`${sheetHead('Open the Book on Kindle')}
    <p class="m0">First tap <b>Download EPUB</b>. Then use whichever way is easiest:</p>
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

/** Leaves for another address. A variable, so tests can watch it. */
// eslint-disable-next-line prefer-const -- the tests replace it
let openURL = url => {
  location.href = url;
};

/** True for a link that saves a file instead of opening it. */
const isDownload = link => link.hasAttribute('download');

/** Opens a book link from code. A copy of the link does a download, because the copy skips our own click handler. */
function openBook(link) {
  if (isDownload(link)) {
    const copy = link.cloneNode();
    document.body.appendChild(copy);
    copy.click();
    copy.remove();
  } else if (androidApp()) openURL(inChrome(link.href));
  else open(link.href, '_blank', 'noopener');
}

/** Without a signal the book opens if it was saved on an earlier visit; else the app says how to get it. */
async function openOffline(link) {
  let saved = null;
  try {
    saved = await caches.match(link.href);
  } catch {
    // no cache storage: the same as not saved
  }
  if (saved) openBook(link);
  else toast('The book saves to this phone the first time you open it with a signal.');
}

document.addEventListener('click', event => {
  if (event.target.closest('[data-kindle]')) kindleHelp();
  const link = event.target.closest('.booklinks a');
  if (!link) return;
  const needsChrome = !isDownload(link) && androidApp(); // see inChrome()
  if (navigator.onLine && !needsChrome) return; // a plain link does it
  event.preventDefault();
  if (navigator.onLine) openBook(link);
  else openOffline(link);
});
