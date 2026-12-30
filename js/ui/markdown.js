import { esc } from '../lib/dom.js';
import { inline } from '../lib/inline-text.js';
import { exIndex } from '../training/exercises.js';
import { annotate } from '../training/loads.js';

export function md(src, ctx) {
  const L = String(src || '').split('\n');
  let h = '',
    i = 0;
  const A = t => (ctx ? annotate(t, ctx) : inline(t));
  // With ctx.links, a list item shaped "Name · reps · load" gets a how-to link on a known exercise name.
  const LI = t => {
    const k = t.indexOf(' · ');
    if (!ctx || !ctx.links || k < 1) return A(t);
    const name = t.slice(0, k).trim(),
      i = exIndex(name) ?? exIndex(name.replace(/\s*\([^)]*\)$/, ''));
    return i == null
      ? A(t)
      : `<span class="ex-link" role="button" tabindex="0" data-ex="${i}">${esc(name)}</span>${A(t.slice(k))}`;
  };
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) {
      i++;
      continue;
    }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) {
      const n = Math.min(4, m[1].length + 1);
      h += `<h${n}>${A(m[2])}</h${n}>`;
      i++;
      continue;
    }
    if (l.startsWith('|')) {
      const rows = [];
      while (i < L.length && L[i].startsWith('|')) {
        rows.push(L[i]);
        i++;
      }
      const cells = r =>
        r
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map(c => c.trim());
      const head = cells(rows[0]);
      const body = rows.slice(2).map(cells);
      h += `<div class="tbl"><table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${A(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      continue;
    }
    if (/^\s*[-*] /.test(l)) {
      let li = '';
      while (i < L.length && /^\s*[-*] /.test(L[i])) {
        li += `<li>${LI(L[i].replace(/^\s*[-*] /, ''))}</li>`;
        i++;
      }
      h += `<ul>${li}</ul>`;
      continue;
    }
    if (/^\s*\d+\. /.test(l)) {
      let li = '';
      while (i < L.length && /^\s*\d+\. /.test(L[i])) {
        li += `<li>${LI(L[i].replace(/^\s*\d+\. /, ''))}</li>`;
        i++;
      }
      h += `<ol>${li}</ol>`;
      continue;
    }
    if (l.startsWith('>')) {
      let q = '';
      while (i < L.length && L[i].startsWith('>')) {
        q += L[i].replace(/^>\s?/, '') + ' ';
        i++;
      }
      h += `<blockquote>${A(q)}</blockquote>`;
      continue;
    }
    const ps = [l];
    i++;
    while (i < L.length && L[i].trim() && !/^(#|\||>|\s*[-*] |\s*\d+\. )/.test(L[i])) {
      ps.push(L[i]);
      i++;
    }
    h += `<p>${ps.map(A).join('<br>')}</p>`;
  }
  return `<div class="md">${h}</div>`;
}
