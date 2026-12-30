import { $, esc } from '../../lib/dom.js';
import { toast } from '../../lib/feedback.js';
import { sheet } from '../../ui/sheet.js';

function appUrl() {
  return location.href.split('#')[0].replace(/index\.html$/, '');
}

export async function share() {
  const url = appUrl();
  const data = {
    title: 'FMF Program',
    text: 'The Force Multiplication Fitness Program: the full one-year military training program on your phone. Free, works offline.',
    url,
  };
  if (navigator.share && /^https?:/.test(url)) {
    try {
      await navigator.share(data);
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  let qr = '';
  try {
    const q = qrcode(0, 'M');
    q.addData(url);
    q.make();
    qr = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  } catch (e) {}
  sheet(`<div class="sheet-h"><h2>Share with a Friend</h2><button class="btn small" data-close>Close</button></div>
    <p class="m0">Training partner, teammate, or anyone getting ready for selection: have them scan this with their phone camera, or send them the link. It's free, and everything they log stays on their own phone.</p>
    ${qr ? `<div class="qr">${qr}</div>` : ''}
    <input readonly value="${esc(url)}" id="shareUrl"><button class="btn primary wide" id="copyUrl">Copy link</button>
    <div class="card fs14"><b>Then add it to the home screen</b><ul class="lines mt6"><li><b>iPhone:</b> open the link in Safari, tap Share, then Add to Home Screen.</li><li><b>Android:</b> open the link in Chrome, tap ⋮, then Install app or Add to Home screen.</li></ul><p class="muted m0 mt6 fs13">After the first open it works with no signal.</p></div>`);
  $('#copyUrl').addEventListener('click', () => {
    const i = $('#shareUrl');
    i.select();
    try {
      navigator.clipboard.writeText(url).then(
        () => toast('Link copied'),
        () => {
          document.execCommand('copy');
          toast('Link copied');
        },
      );
    } catch (e) {
      document.execCommand('copy');
      toast('Link copied');
    }
  });
}
