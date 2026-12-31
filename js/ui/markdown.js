import { esc } from '../lib/dom.js';
import { inline } from '../lib/inline-text.js';
import { exIndex } from '../training/exercises.js';
import { annotate } from '../training/loads.js';

/* The book's texts are written in a small part of Markdown: headings, tables, lists, quotes and paragraphs. */

const HEADING = /^(#{1,4})\s+(.*)/;
const LOWEST_HEADING = 4;
const BULLET = /^\s*[-*] /;
const NUMBER = /^\s*\d+\. /;
const QUOTE = /^>\s?/;
const STARTS_BLOCK = /^(#|\||>|\s*[-*] |\s*\d+\. )/;

/** The cells of one row of a table. */
const cellsOf = row =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map(cell => cell.trim());

/** A table: the first row is its head, and the second one the line under it. */
function tableHTML(rows, toHTML) {
  const head = cellsOf(rows[0]).map(cell => `<th>${inline(cell)}</th>`);
  const body = rows.slice(2).map(
    row =>
      `<tr>${cellsOf(row)
        .map(cell => `<td>${toHTML(cell)}</td>`)
        .join('')}</tr>`,
  );
  return `<div class="tbl"><table><thead><tr>${head.join('')}</tr></thead><tbody>${body.join('')}</tbody></table></div>`;
}

/** A list item shaped "Name · reps · load" with a how-to link on its name, when that is a known exercise. */
function linkedItem(text, toHTML) {
  const end = text.indexOf(' · ');
  const name = text.slice(0, end).trim();
  const index = end < 1 ? null : (exIndex(name) ?? exIndex(name.replace(/\s*\([^)]*\)$/, '')));
  if (index == null) return toHTML(text);
  return `<span class="ex-link" role="button" tabindex="0" data-ex="${index}">${esc(name)}</span>${toHTML(text.slice(end))}`;
}

/** Splits a list of lines in two: the ones from the start that match, and the rest. */
function takeWhile(lines, matches) {
  const end = lines.findIndex(line => !matches(line));
  const count = end < 0 ? lines.length : end;
  return [lines.slice(0, count), lines.slice(count)];
}

const LISTS = [
  { tag: 'ul', marker: BULLET },
  { tag: 'ol', marker: NUMBER },
];

/** Turns the first block of `lines` into HTML. @returns {[string, string[]]} its HTML, and the lines after it */
function readBlock(lines, toHTML, itemHTML) {
  const [first] = lines;
  const heading = HEADING.exec(first);
  if (heading) {
    const level = Math.min(LOWEST_HEADING, heading[1].length + 1); // the screen's own title is the h1
    return [`<h${level}>${toHTML(heading[2])}</h${level}>`, lines.slice(1)];
  }
  if (first.startsWith('|')) {
    const [rows, rest] = takeWhile(lines, line => line.startsWith('|'));
    return [tableHTML(rows, toHTML), rest];
  }
  for (const { tag, marker } of LISTS) {
    if (!marker.test(first)) continue;
    const [items, rest] = takeWhile(lines, line => marker.test(line));
    const html = items.map(item => `<li>${itemHTML(item.replace(marker, ''))}</li>`).join('');
    return [`<${tag}>${html}</${tag}>`, rest];
  }
  if (first.startsWith('>')) {
    const [quoted, rest] = takeWhile(lines, line => line.startsWith('>'));
    const text = quoted.map(line => `${line.replace(QUOTE, '')} `).join('');
    return [`<blockquote>${toHTML(text)}</blockquote>`, rest];
  }
  const [more, rest] = takeWhile(lines.slice(1), line => line.trim() && !STARTS_BLOCK.test(line));
  return [`<p>${[first, ...more].map(toHTML).join('<br>')}</p>`, rest];
}

/**
 * The book's Markdown as HTML.
 * @param {string} source
 * @param {import('../training/loads.js').LoadContext & { links?: boolean }} [ctx] puts the user's own numbers in the text;
 *   links: also how-to links in its lists
 */
export function md(source, ctx) {
  /** Makes HTML of a text, with the user's own weights when the session is known. */
  const toHTML = text => (ctx ? annotate(text, ctx) : inline(text));
  /** The HTML of a list item. Movements in it are linked where the page wants that. */
  const itemHTML = text => (ctx?.links ? linkedItem(text, toHTML) : toHTML(text));
  let lines = String(source || '').split('\n');
  let html = '';
  while (lines.length) {
    if (!lines[0].trim()) {
      lines = lines.slice(1);
      continue;
    }
    const [block, rest] = readBlock(lines, toHTML, itemHTML);
    html += block;
    lines = rest;
  }
  return `<div class="md">${html}</div>`;
}
