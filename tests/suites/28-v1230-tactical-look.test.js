// 28. v1.23.0: the tactical palette. Readable in both themes, colours only as tokens, flat surfaces.
import { describe, test, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { boot } from './harness.js';

const ROOT = join(import.meta.dirname, '..', '..');
const read = f => readFileSync(join(ROOT, f), 'utf8');
const css = read('styles.css'), cut = css.indexOf('*{box-sizing'), head = css.slice(0, cut), body = css.slice(cut);
const themes = [...head.matchAll(/--bg:[^}]*/g)].map(m => Object.fromEntries([...m[0].matchAll(/--([a-z-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(x => [x[1], x[2]])));
const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe('tactical look', () => {
  test('dark, system light and chosen light are all there, and the two light ones match', () => {
    expect(themes).toHaveLength(3);
    expect(themes[1]).toEqual(themes[2]);
  });
  test('text colours reach 4.5:1 on every surface, and ink on every filled button', () => {
    for (const t of themes) {
      for (const c of ['fg', 'muted', 'accent', 'ok', 'warn', 'bad']) for (const on of ['bg', 'surface', 'raised']) expect(ratio(t[c], t[on]), `${c} on ${on} (${t.bg})`).toBeGreaterThanOrEqual(4.5);
      for (const fill of ['accent', 'warn', 'bad']) expect(ratio(t['accent-fg'], t[fill]), `ink on ${fill}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(t['ok-fg'], t.ok)).toBeGreaterThanOrEqual(4.5);
    }
  });
  test('no loose colours: hex codes live only in the tokens', () => {
    expect(body.match(/(#|%23)[0-9A-Fa-f]{6}\b/g)).toBe(null);
    for (const f of readdirSync(join(ROOT, 'js'))) expect(read(`js/${f}`).match(/['"]#[0-9A-Fa-f]{6}['"]/g), f).toBe(null);
    const defined = new Set([...css.matchAll(/(--[a-z-]+):/g)].map(m => m[1])), byScript = ['--pct', '--left', '--cols', '--fly'];
    const used = new Set([...css.matchAll(/var\((--[a-z-]+)/g)].map(m => m[1]));
    expect([...used].filter(v => !defined.has(v) && !byScript.includes(v))).toEqual([]);
  });
  test('flat: no gradients or blur', () => { expect(body).not.toMatch(/linear-gradient|backdrop-filter/); });
  test('a done badge is grey, not olive', () => { for (const f of ['session', 'library']) expect(read(`js/${f}.js`)).not.toContain('bg-ok'); });
  test('the status bar follows the theme picked in Settings', async () => {
    const app = await boot({}), bar = t => app.w.eval(`S.settings.theme = '${t}'; applyTheme(); $$('meta[name="theme-color"]').map(x => x.content).join()`);
    const [d, l] = [themes[0].bg, themes[1].bg];
    expect(['light', 'dark', 'system'].map(bar)).toEqual([`${l},${l}`, `${d},${d}`, `${d},${l}`]);
  });
  test('the status bar and opening screen match the background', () => {
    const m = JSON.parse(read('manifest.json'));
    expect([m.background_color, m.theme_color]).toEqual([themes[0].bg, themes[0].bg]);
    expect([...read('index.html').matchAll(/theme-color" content="(#\w+)"/g)].map(x => x[1])).toEqual([themes[0].bg, themes[1].bg]);
  });
  // Chrome never looks again at an icon address it already installed: new artwork needs a new file name.
  test('changed icon artwork gets a new file name, and every icon is saved for offline', () => {
    const art = { 'apple-touch-icon-v2.png': '1760a691bc82', 'icon-192-v2.png': 'e3ab382caeb0', 'icon-512-v2.png': 'abf326c2d0f8', 'maskable-512-v2.png': 'a1c8804a3498' };
    expect(readdirSync(join(ROOT, 'icons')).sort()).toEqual(Object.keys(art));
    for (const [f, sum] of Object.entries(art)) {
      expect(createHash('sha256').update(readFileSync(join(ROOT, 'icons', f))).digest('hex').slice(0, 12), `${f}: rename it when the picture changes`).toBe(sum);
      expect(read('sw.js')).toContain(`icons/${f}`);
    }
    for (const i of JSON.parse(read('manifest.json')).icons) expect(Object.keys(art)).toContain(i.src.replace('icons/', ''));
  });
});
