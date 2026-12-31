// 28. v1.23.0: the tactical palette. Readable in both themes, colours only as tokens, flat surfaces.
import { describe, test, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { boot } from './harness.js';

const ROOT = join(import.meta.dirname, '..', '..');
const read = f => readFileSync(join(ROOT, f), 'utf8');
// styles.css as one rule per line without spare spaces, so these checks don't depend on how the file is laid out
function compactCss(text) {
  let depth = 0;
  return text
    .replace(/\s*([{};,>])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;\}/g, '}')
    .replace(/[{}]/g, c => {
      depth += c === '{' ? 1 : -1;
      return depth || c === '{' ? c : '}\n';
    })
    .replace(/\}\}\n/g, '}\n}\n')
    .replace(/#[0-9a-fA-F]{6}\b/g, h => h.toUpperCase());
}
const css = compactCss(read('styles.css')),
  cut = css.indexOf('*{box-sizing'),
  head = css.slice(0, cut),
  body = css.slice(cut);
const themes = [...head.matchAll(/--bg:[^}]*/g)].map(m =>
  Object.fromEntries(
    [...m[0].matchAll(/--([a-z-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(x => [x[1], x[2]]),
  ),
);
const lum = h =>
  [1, 3, 5]
    .map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

describe('tactical look', () => {
  test('dark, system light and chosen light are all there, and the two light ones match', () => {
    expect(themes).toHaveLength(3);
    expect(themes[1]).toEqual(themes[2]);
  });
  test('text colours reach 4.5:1 on every surface, and ink on every filled button', () => {
    for (const t of themes) {
      for (const c of ['fg', 'muted', 'accent', 'ok', 'warn', 'bad'])
        for (const on of ['bg', 'surface', 'raised'])
          expect(ratio(t[c], t[on]), `${c} on ${on} (${t.bg})`).toBeGreaterThanOrEqual(4.5);
      for (const fill of ['accent', 'warn', 'bad'])
        expect(ratio(t['accent-fg'], t[fill]), `ink on ${fill}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(t['ok-fg'], t.ok)).toBeGreaterThanOrEqual(4.5);
    }
  });
  test('no loose colours: hex codes live only in the tokens', () => {
    expect(body.match(/(#|%23)[0-9A-Fa-f]{6}\b/g)).toBe(null);
    for (const f of readdirSync(join(ROOT, 'js'), { recursive: true }).filter(f =>
      f.endsWith('.js'),
    ))
      expect(read(`js/${f}`).match(/['"]#[0-9A-Fa-f]{6}['"]/g), f).toBe(null);
    const defined = new Set([...css.matchAll(/(--[a-z-]+):/g)].map(m => m[1])),
      byScript = ['--pct', '--left', '--cols', '--fly'];
    const used = new Set([...css.matchAll(/var\((--[a-z-]+)/g)].map(m => m[1]));
    expect([...used].filter(v => !defined.has(v) && !byScript.includes(v))).toEqual([]);
  });
  test('no gradients, and corners come from the four sizes', () => {
    expect(body).not.toMatch(/linear-gradient/);
    const loose = [...body.matchAll(/([^{}]+)\{([^{}]*border-radius:[^;}]*\d+px[^{}]*)\}/g)].filter(
      m => !/(^|;|\s)height:([1-9]|10)px/.test(m[2]),
    );
    expect(loose.map(m => m[1].trim())).toEqual([]);
  });
  // Worst case behind a bar or pop-up: one solid fill in the brightest or darkest thing the app draws large.
  test('text on see-through bars and pop-ups reaches 4.5:1 over any filled button', () => {
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
      hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
    const over = (a, b, p) => hex(rgb(a).map((v, i) => v * p + rgb(b)[i] * (1 - p)));
    const pct = re => {
      const m = body.match(re);
      expect(m, String(re)).not.toBe(null);
      return m[1] / 100;
    };
    const bars = {
      bg: pct(/header\.top,\.s-strip\{background:color-mix\(in srgb,var\(--bg\) (\d+)%/),
      surface: pct(/\.tabbar,#btBar\{background:color-mix\(in srgb,var\(--surface\) (\d+)%/),
      raised: pct(/\.rest-row\{background:color-mix\(in srgb,var\(--raised\) (\d+)%/),
    };
    const sheet = pct(/dialog#sheet\{background:color-mix\(in srgb,var\(--surface\) (\d+)%/),
      scrim = +body.match(/@supports[\s\S]*?::backdrop\{background:rgba\(0,0,0,(0?\.\d+)\)/)[1],
      tab = pct(/\.tab-plus\{color:color-mix\(in srgb,var\(--fg\) (\d+)%/);
    for (const t of themes)
      for (const behind of ['accent', 'warn', 'bad', 'ok']) {
        for (const [on, p] of Object.entries(bars))
          expect(
            ratio(t.fg, over(t[on], t[behind], p)),
            `bar ${on} over ${behind}`,
          ).toBeGreaterThanOrEqual(4.5);
        expect(
          ratio(t.accent, over(t.surface, t[behind], bars.surface)),
          `24 px bold stopwatch digits over ${behind}`,
        ).toBeGreaterThanOrEqual(3); // large text: 3:1
        const tb = over(t.surface, t[behind], bars.surface);
        expect(ratio(over(t.fg, tb, tab), tb), `tab over ${behind}`).toBeGreaterThanOrEqual(4.5);
        const sh = over(t.surface, over('#000000', t[behind], scrim), sheet);
        for (const c of ['fg', 'muted', 'accent', 'ok', 'warn', 'bad'])
          expect(ratio(t[c], sh), `${c} on pop-up over ${behind}`).toBeGreaterThanOrEqual(4.5);
      }
  });
  test('see-through turns solid without blur support, and when the phone asks for less transparency', () => {
    expect(body.replace(/@supports[\s\S]*?\n\}/, '')).not.toMatch(/backdrop-filter:blur/);
    expect(body).toMatch(
      /prefers-reduced-transparency:reduce\),\(prefers-contrast:more\)\{[\s\S]*?backdrop-filter:none/,
    );
    expect(body).not.toMatch(/backdrop-filter:var/);
  });
  test('a done badge is grey, not olive', () => {
    for (const f of readdirSync(join(ROOT, 'js/screens'), { recursive: true }))
      if (f.endsWith('.js')) expect(read(`js/screens/${f}`), f).not.toContain('bg-ok');
  });
  test('the status bar follows the theme picked in Settings', async () => {
    const app = await boot({}),
      bar = t =>
        app.w.eval(
          `state.settings.theme = '${t}'; applyTheme(); $$('meta[name="theme-color"]').map(x => x.content).join()`,
        );
    const [d, l] = [themes[0].bg, themes[1].bg];
    expect(['light', 'dark', 'system'].map(bar)).toEqual([`${l},${l}`, `${d},${d}`, `${d},${l}`]);
  });
  test('the status bar and opening screen match the background', () => {
    const m = JSON.parse(read('manifest.json'));
    expect([m.background_color, m.theme_color]).toEqual([themes[0].bg, themes[0].bg]);
    expect(
      [...read('index.html').matchAll(/theme-color" content="(#\w+)"/g)].map(x => x[1]),
    ).toEqual([themes[0].bg, themes[1].bg]);
  });
  // Chrome never looks again at an icon address it already installed: new artwork needs a new file name.
  test('changed icon artwork gets a new file name, and every icon is saved for offline', () => {
    const art = {
      'apple-touch-icon-v2.png': '1760a691bc82',
      'icon-192-v2.png': 'e3ab382caeb0',
      'icon-512-v2.png': 'abf326c2d0f8',
      'maskable-512-v2.png': 'a1c8804a3498',
    };
    expect(readdirSync(join(ROOT, 'icons')).sort()).toEqual(Object.keys(art));
    for (const [f, sum] of Object.entries(art)) {
      expect(
        createHash('sha256')
          .update(readFileSync(join(ROOT, 'icons', f)))
          .digest('hex')
          .slice(0, 12),
        `${f}: rename it when the picture changes`,
      ).toBe(sum);
      expect(read('sw.js')).toContain(`icons/${f}`);
    }
    for (const i of JSON.parse(read('manifest.json')).icons)
      expect(Object.keys(art)).toContain(i.src.replace('icons/', ''));
  });
});
