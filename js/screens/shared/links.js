import { esc } from '../../lib/dom.js';
import { flowIndex } from '../../program/flows.js';
import { exIndex, pickCatalog } from '../../training/exercises.js';

export function exLink(name) {
  const i = exIndex(name);
  return i == null
    ? `<span class="n">${esc(name)}</span>`
    : `<button class="ex-link" data-ex="${i}">${esc(name)}</button>`;
}

/* ---------- flows: a flow's name opens it, like any exercise ---------- */
// data-flow="<index in TY.flows>" opens a flow, a kind's list or the Weekend Routine; data-qflow="Hip 2" opens a Quick Flow.
// "Hip Flow 2" opens that flow. "Hip Flow" on its own (a WOD, your own workout) opens the list to pick from.
const FLOW_NAME = '(?:Quick )?(?:Hip|Upper|Run|Deep) [Ff]low(?: \\d)?|Weekend Mobility Routine',
  FLOW_RE = new RegExp(`^(?:${FLOW_NAME})$`);

export function flowAttr(name) {
  if (!FLOW_RE.test(name)) return '';
  const m = /^(Quick )?(\w+) [Ff]low(?: (\d))?$/.exec(name);
  if (m && m[1]) return `data-qflow="${m[2]}${m[3] ? ' ' + m[3] : ''}"`;
  const i = m
    ? flowIndex(m[2], m[3])
    : TY.flows.findIndex(f => f.title.startsWith('The Weekend Routine'));
  return i < 0 ? '' : `data-flow="${i}"`;
}

export function flowLink(title) {
  const m = title.match(new RegExp(FLOW_NAME)),
    a = m && flowAttr(m[0]);
  return a ? `<button class="ex-link" ${a}>${esc(title)}</button>` : esc(title);
}

// Every known exercise or flow named in rendered text becomes a how-to link, as exercise rows are: "Then the Dumbbell
// Complex, 3 rounds", "100 Strict Pull-Ups", "Hip Flow". Text already inside a button is left alone. Names match as
// (a span with a button's role, not a button: a button can't wrap with the text around it, so a long name pushed its reps to a new line)
// written in the book (Title Case, an optional plural "s"/"es"), longest first. No lookbehind: older iPhones lack it.
let _names = null;

function nameIndex() {
  if (_names) return _names;
  const idx = new Map();
  Object.keys(TY.exmap).forEach(n => idx.set(esc(n), TY.exmap[n]));
  pickCatalog().forEach(c =>
    c.items.forEach(it => {
      if (it.i != null && !idx.has(esc(it.label))) idx.set(esc(it.label), it.i);
    }),
  );
  ['Dip', 'Stride', 'Deadlift'].forEach(n => idx.delete(n)); // too common as plain words
  const alt = [...idx.keys()]
    .sort((a, b) => b.length - a.length)
    .map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return (_names = {
    idx,
    re: new RegExp(`(^|[^\\w-])(${FLOW_NAME}|${alt.join('|')})((?:e?s)?)(?![\\w-])`, 'g'),
  });
}

export function linkNames(html) {
  const { idx, re } = nameIndex();
  let depth = 0;
  return String(html)
    .split(/(<[^>]*>)/)
    .map(part => {
      if (part[0] === '<') {
        if (/^<button\b|^<span class="ex-link"/i.test(part)) depth++;
        else if (/^<\/(?:button|span)>/i.test(part)) depth = Math.max(0, depth - 1);
        return part;
      }
      if (depth) return part;
      return part.replace(re, (m, pre, name, pl) => {
        const f = FLOW_RE.test(name);
        const a = f ? flowAttr(name) : idx.has(name) ? `data-ex="${idx.get(name)}"` : '';
        return a && !(f && pl)
          ? `${pre}<span class="ex-link" role="button" tabindex="0" ${a}>${name}${pl}</span>`
          : m;
      });
    })
    .join('');
}
