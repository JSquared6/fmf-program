import { $, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { sheet, sheetHead } from '../../ui/sheet.js';
/* "Share with a friend": the phone's own share sheet, or a link with a QR code. */

const QR_ANY_SIZE = 0; // the smallest code the link fits in
const QR_MEDIUM_CORRECTION = 'M'; // still scans with 15% of it damaged

/** The app's address, without the screen and the file name. */
const appAddress = () => location.href.split('#')[0].replace(/index\.html$/, '');

/** Opens the phone's share sheet. @returns {Promise<boolean>} false when it has none, or refused */
async function sharedByPhone(url) {
  if (!navigator.share || !/^https?:/.test(url)) return false;
  try {
    await navigator.share({
      title: 'FMF Program',
      text: 'The Force Multiplication Fitness Program: the full one-year military training program on your phone. Free, works offline.',
      url,
    });
    return true;
  } catch (error) {
    return error?.name === 'AbortError'; // closed on purpose: don't open ours after it
  }
}

/** The link as a QR code. qrcode() comes from js/qrcode.js, loaded by index.html. */
function qrCode(url) {
  try {
    const code = qrcode(QR_ANY_SIZE, QR_MEDIUM_CORRECTION);
    code.addData(url);
    code.make();
    return `<div class="qr">${code.createSvgTag({ cellSize: 6, margin: 2, scalable: true })}</div>`;
  } catch {
    return ''; // the link under it is enough
  }
}

/** Copies the link, also in browsers without a clipboard. */
async function copyLink(url) {
  $('#shareUrl').select();
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    document.execCommand?.('copy'); // the old way copies what is selected
  }
  toast('Link copied');
}

/** Shares a link to the app with the phone's own share sheet, or shows a QR code and the link. */
export async function share() {
  const url = appAddress();
  if (await sharedByPhone(url)) return;
  sheet(`${sheetHead('Share with a Friend')}
    <p class="m0">Training partner, teammate, or anyone getting ready for selection: have them scan this with their phone camera, or send them the link. It's free, and everything they log stays on their own phone.</p>
    ${qrCode(url)}
    <input readonly value="${esc(url)}" id="shareUrl"><button class="btn primary wide" id="copyUrl">Copy link</button>
    <div class="card fs14"><b>Then add it to the home screen</b><ul class="lines mt6"><li><b>iPhone:</b> open the link in Safari, tap Share, then Add to Home Screen.</li><li><b>Android:</b> open the link in Chrome, tap ⋮, then Install app or Add to Home screen.</li></ul><p class="muted m0 mt6 fs13">After the first open it works with no signal.</p></div>`);
  $('#copyUrl').addEventListener('click', () => copyLink(url));
}
