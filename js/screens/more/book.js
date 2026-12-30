import { BOOK_FILES } from '../../config.js';
import { androidApp, inChrome } from '../../device/platform.js';
import { toast } from '../../lib/feedback.js';
import { sheet } from '../../ui/sheet.js';

// Book and manual links are small: they're used once or twice, not every workout. They sit together on More (v1.29.0).
export function bookButtons() {
  return `<div class="booklinks"><a class="btn small" href="${BOOK_FILES.pdf}" target="_blank" rel="noopener">Read the book (PDF)</a>
    <a class="btn small" href="${BOOK_FILES.epub}" download="FMF-Program.epub">Download EPUB</a>
    <a class="btn small" href="#more/manuals">Gym manuals</a></div>
    <p class="fine"><button class="linkbtn" data-kindle>How to open the EPUB on Kindle or Apple Books</button></p>`;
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
