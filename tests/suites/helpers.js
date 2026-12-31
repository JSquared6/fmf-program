// Shared payloads and checks for the backup tests.
export const XSS = {
  img: '<img src=x onerror=alert(1)>',
  script: '"><script>alert(1)</script>',
  tmpl: '${7*7}',
};
export const BAD_URLS = [
  'javascript:alert(1)',
  'data:text/html,<script>alert(1)</script>',
  'vbscript:msgbox(1)',
  'http://evil.example/x',
  'ht!tp:/\\malformed url',
];

/** Wrap state the way the app's own export does. */
export const backup = (data, extra = {}) =>
  JSON.stringify({
    app: 'fmf-program',
    appVersion: '1.5.1',
    schemaVersion: 2,
    exported: new Date().toISOString(),
    data,
    ...extra,
  });

/** Every element/attribute in rendered pages that could run script or load a dangerous URL. */
// The only outside address the app links to: the companion calorie app (v1.21.0). Any other one is a failure.
const OWN_LINK = 'https://jsquared6.github.io/calorie-counter/';
export function dangerous(w, pages) {
  const found = [];
  for (const [route, html] of Object.entries(pages)) {
    if (html instanceof Error) continue;
    const t = w.document.createElement('template');
    t.innerHTML = html;
    for (const el of t.content.querySelectorAll('*')) {
      if (el.tagName === 'SCRIPT') found.push(`${route}: <script>`);
      if (el.tagName === 'IMG' && el.getAttribute('src') === 'x')
        found.push(`${route}: injected <img src=x>`);
      for (const a of el.attributes) {
        if (/^on/i.test(a.name)) found.push(`${route}: ${el.tagName.toLowerCase()}[${a.name}]`);
        if (
          /^(href|src|action|formaction|xlink:href)$/i.test(a.name) &&
          /^\s*(javascript|data|vbscript):/i.test(a.value)
        )
          found.push(`${route}: ${a.name}=${a.value.slice(0, 40)}`);
        if (
          /^(href|src)$/i.test(a.name) &&
          /^\s*https?:\/\//i.test(a.value) &&
          !(
            el.tagName === 'A' &&
            a.name === 'href' &&
            el.id === 'mCalories' &&
            a.value === OWN_LINK
          )
        )
          found.push(`${route}: external ${a.name}=${a.value.slice(0, 40)}`);
      }
    }
  }
  return found;
}

/** Visible text of every rendered page joined together. */
export function allText(w, pages) {
  return Object.values(pages)
    .filter(h => !(h instanceof Error))
    .map(h => {
      const t = w.document.createElement('template');
      t.innerHTML = h;
      return t.content.textContent;
    })
    .join('\n');
}

export const renderErrors = pages =>
  Object.values(pages)
    .filter(v => v instanceof Error)
    .map(e => e.message);
export const FAIL_TOAST = "That file isn't an FMF backup";
