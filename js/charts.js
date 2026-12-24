/* FMF Program · Charts for Progress (v1.9.0): bars, lines, sparklines, a ring and the one donut. Plain SVG, no library.
   Every number goes through safeNum(), so NaN, Infinity or "undefined" can never reach the screen. Missing days are gaps
   (or small dots where the chart asks for them), never zeros. */
'use strict';

// One path for every computed number: a real, finite number, or null (shown as a dash).
const safeNum = v => (typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e12) ? v : null;
const fmtNum = (v, dp = 0) => { v = safeNum(v); if (v == null) return '—'; return dp ? (Math.round(v * 10 ** dp) / 10 ** dp).toFixed(dp) : Math.round(v).toLocaleString('en-US'); };
// Axis ticks: round numbers between 0 (or the low end) and the top.
function niceMax(v) { if (!(v > 0)) return 1; const p = 10 ** Math.floor(Math.log10(v)), m = v / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; }
const tickTxt = v => v >= 10000 ? `${Math.round(v / 1000)}k` : v >= 100 ? Math.round(v).toLocaleString('en-US') : String(+v.toFixed(2));

const CHW = 320, CHH = 176, CHL = 40, CHR = 10, CHT = 14, CHB = 26;
// pts: [{ v: number | null, label }]. opts: { band: [lo, hi], ref: number, refLabel, gapDots, unit, color }
function barChart(pts, opts = {}) {
  const vals = pts.map(p => safeNum(p.v)).filter(v => v != null);
  if (!vals.length) return `<p class="empty p0">Nothing logged in this range yet.</p>`;
  const top = niceMax(Math.max(...vals, opts.band ? opts.band[1] : 0, opts.ref || 0) * 1.08);
  const n = pts.length, iw = (CHW - CHL - CHR) / n, bw = Math.max(1.5, Math.min(26, iw * 0.7));
  const Y = v => CHT + (1 - v / top) * (CHH - CHT - CHB), X = i => CHL + iw * i + iw / 2;
  let g = [0, top / 2, top].map(t => `<line x1="${CHL}" x2="${CHW - CHR}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" class="grid"/><text x="${CHL - 5}" y="${(Y(t) + 4).toFixed(1)}" text-anchor="end">${tickTxt(t)}</text>`).join('');
  if (opts.band) g += `<rect x="${CHL}" y="${Y(opts.band[1]).toFixed(1)}" width="${CHW - CHL - CHR}" height="${Math.max(2, Y(opts.band[0]) - Y(opts.band[1])).toFixed(1)}" class="band"/><text x="${CHW - CHR}" y="${(Y(opts.band[1]) - 3).toFixed(1)}" text-anchor="end" class="band-t">target</text>`;
  if (opts.ref != null) g += `<line x1="${CHL}" x2="${CHW - CHR}" y1="${Y(opts.ref).toFixed(1)}" y2="${Y(opts.ref).toFixed(1)}" class="ref"/>${opts.refLabel ? `<text x="${CHW - CHR}" y="${(Y(opts.ref) - 3).toFixed(1)}" text-anchor="end" class="band-t">${esc(opts.refLabel)}</text>` : ''}`;
  g += pts.map((p, i) => {
    const v = safeNum(p.v);
    if (v == null) return opts.gapDots ? `<circle cx="${X(i).toFixed(1)}" cy="${(CHH - CHB - 3).toFixed(1)}" r="1.6" class="gap"/>` : '';
    const h = Math.max(v > 0 ? 1.5 : 0, Y(0) - Y(v));
    return `<rect x="${(X(i) - bw / 2).toFixed(1)}" y="${(Y(0) - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(2, bw / 4).toFixed(1)}" class="br${p.hi ? ' hi' : ''}"><title>${esc(p.label)}: ${esc(fmtNum(v, opts.dp || 0))}${esc(opts.unit || '')}</title></rect>`;
  }).join('');
  return chartFig(g, pts, X, `${vals.length} of ${n} ${opts.what || 'bars'} with data`);
}
// pts: [{ v, label, raw: [numbers] }]. Points with no value are skipped: the line joins the ones on each side.
function lineChart2(pts, opts = {}) {
  const have = pts.map((p, i) => ({ i, v: safeNum(p.v) })).filter(p => p.v != null);
  if (!have.length) return `<p class="empty p0">Nothing logged in this range yet.</p>`;
  const raws = pts.flatMap(p => (p.raw || []).map(safeNum).filter(v => v != null));
  const all = [...have.map(p => p.v), ...raws, ...(opts.ref != null ? [opts.ref] : [])];
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo) * 0.15 || Math.max(0.5, Math.abs(hi) * 0.02);
  lo -= pad; hi += pad;
  const n = pts.length, X = i => n === 1 ? (CHL + CHW - CHR) / 2 : CHL + i * (CHW - CHL - CHR) / (n - 1), Y = v => CHT + (1 - (v - lo) / (hi - lo)) * (CHH - CHT - CHB);
  const dp = opts.dp || 0;
  let g = [lo, (lo + hi) / 2, hi].map(t => `<line x1="${CHL}" x2="${CHW - CHR}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}" class="grid"/><text x="${CHL - 5}" y="${(Y(t) + 4).toFixed(1)}" text-anchor="end">${esc(fmtNum(t, hi - lo < 4 ? (dp || 1) : 0))}</text>`).join('');
  if (opts.ref != null) g += `<line x1="${CHL}" x2="${CHW - CHR}" y1="${Y(opts.ref).toFixed(1)}" y2="${Y(opts.ref).toFixed(1)}" class="ref"/><text x="${CHW - CHR}" y="${(Y(opts.ref) - 3).toFixed(1)}" text-anchor="end" class="band-t">${esc(opts.refLabel || '')}</text>`;
  pts.forEach((p, i) => (p.raw || []).forEach(r => { r = safeNum(r); if (r != null) g += `<circle cx="${X(i).toFixed(1)}" cy="${Y(r).toFixed(1)}" r="2.2" class="faint"/>`; }));
  if (have.length > 1) g += `<path d="${have.map((p, k) => `${k ? 'L' : 'M'}${X(p.i).toFixed(1)},${Y(p.v).toFixed(1)}`).join('')}" class="ln"/>`;
  if (!opts.plain || have.length === 1) have.forEach((p, k) => { if (have.length === 1 || k === have.length - 1) g += `<circle cx="${X(p.i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="4" class="pt"><title>${esc(pts[p.i].label)}: ${esc(fmtNum(p.v, dp))}${esc(opts.unit || '')}</title></circle>`; });
  const last = have[have.length - 1];
  if (!opts.plain) g += `<text x="${Math.min(CHW - CHR, X(last.i)).toFixed(1)}" y="${(Y(last.v) - 9).toFixed(1)}" text-anchor="end" class="lab">${esc(fmtNum(last.v, dp))}</text>`;
  return chartFig(g, pts, X, `${have.length} points, latest ${fmtNum(last.v, dp)}${opts.unit || ''}`);
}
// First, middle and last labels under the chart.
function chartFig(g, pts, X, aria) {
  const n = pts.length, at = n > 2 ? [0, Math.floor((n - 1) / 2), n - 1] : n === 2 ? [0, 1] : [0];
  const anchor = (k, i) => n === 1 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
  g += at.map((i, k) => `<text x="${(n === 1 ? X(0) : i === 0 ? CHL : i === n - 1 ? CHW - CHR : X(i)).toFixed(1)}" y="${CHH - 6}" text-anchor="${anchor(k, i)}">${esc(pts[i].label)}</text>`).join('');
  return `<figure class="chart"><svg viewBox="0 0 ${CHW} ${CHH}" role="img" aria-label="${esc(aria)}">${g}</svg></figure>`;
}
// Small charts for the focus tiles: no axes, no labels.
function sparkLine(vals) {
  const have = vals.map((v, i) => ({ i, v: safeNum(v) })).filter(p => p.v != null);
  if (!have.length) return '';
  const W = 120, H = 44, n = vals.length, lo = Math.min(...have.map(p => p.v)), hi = Math.max(...have.map(p => p.v)), span = hi - lo || 1;
  const X = i => n === 1 ? W / 2 : 4 + i * (W - 8) / (n - 1), Y = v => 6 + (1 - (v - lo) / span) * (H - 12);
  const last = have[have.length - 1];
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true">${have.length > 1 ? `<path d="${have.map((p, k) => `${k ? 'L' : 'M'}${X(p.i).toFixed(1)},${Y(p.v).toFixed(1)}`).join('')}" class="ln"/>` : ''}<circle cx="${X(last.i).toFixed(1)}" cy="${Y(last.v).toFixed(1)}" r="3.5" class="pt"/></svg>`;
}
function sparkBars(vals, band) {
  const ok = vals.map(safeNum), have = ok.filter(v => v != null);
  if (!have.length) return '';
  const W = 120, H = 44, n = vals.length, top = Math.max(...have, band ? band[1] : 0) || 1, iw = W / n, bw = Math.max(1.5, iw * 0.66);
  const Y = v => H - (v / top) * (H - 4);
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true">${band ? `<rect x="0" y="${Y(band[1]).toFixed(1)}" width="${W}" height="${Math.max(2, Y(band[0]) - Y(band[1])).toFixed(1)}" class="band"/>` : ''}${ok.map((v, i) => v == null ? '' : `<rect x="${(iw * i + (iw - bw) / 2).toFixed(1)}" y="${Y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(H - Y(v)).toFixed(1)}" class="br"/>`).join('')}</svg>`;
}
// A ring for "% done": 0 to 100.
function ring(pct, label) {
  const p = Math.max(0, Math.min(100, safeNum(pct) || 0)), r = 26, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 64 64" role="img" aria-label="${esc(label)}"><circle cx="32" cy="32" r="${r}" class="rg-bg"/><circle cx="32" cy="32" r="${r}" class="rg" stroke-dasharray="${(c * p / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle">${Math.round(p)}%</text></svg>`;
}
// The macro split: protein, carbs and fat as shares of their calories. The only part-of-a-whole chart in the app.
function donut(parts) {
  const tot = parts.reduce((a, p) => a + (safeNum(p.v) || 0), 0); if (!(tot > 0)) return '';
  const r = 24, c = 2 * Math.PI * r; let off = 0;
  return `<svg class="donut" viewBox="0 0 64 64" aria-hidden="true">${parts.map(p => { const len = c * (safeNum(p.v) || 0) / tot, s = `<circle cx="32" cy="32" r="${r}" class="dn ${p.cls}" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 32 32)"/>`; off += len; return s; }).join('')}</svg>`;
}
