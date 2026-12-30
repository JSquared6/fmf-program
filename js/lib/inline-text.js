import { esc } from './dom.js';

/** The book's inline marks as HTML: **bold**, *italic*, and [links](…) as plain words. The text is made safe first. */
export function inline(text) {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
}
