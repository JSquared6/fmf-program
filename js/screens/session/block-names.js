import { noRpe, plainMax } from '../../training/effort.js';

const LETTER_A = 65; // its character code
const LAST_LETTER = 25;

/** The key a block's check is saved under (logs[id]._bd): its letter in the program, or one from its place in the session. */
export const blockKey = (block, index) =>
  /^[A-Z]{1,2}$/.test(block.id || '')
    ? block.id
    : String.fromCharCode(LETTER_A + Math.min(LAST_LETTER, index));

/** A block's name in few words, for the big button. */
export const blockName = block =>
  plainMax(noRpe(block.title))
    .replace(/\s*\([^)]*\)$/, '')
    .replace(/ · \d+ min$/, '')
    .replace(/^Circuit: /, '');

/** The program's rest, as it reads on its own: "Rest 60 s", "Walk back to the start", "Start a set every 2 min", "No rest". */
export function restText(rest) {
  const text = String(rest || '').trim();
  if (/^none\b/i.test(text)) return text.replace(/^none/i, 'No rest');
  return /^(walk|start|rest)\b/i.test(text)
    ? text[0].toUpperCase() + text.slice(1)
    : `Rest ${text}`;
}

/** The minutes in a text, or undefined. */
const minutesIn = text => /(\d{1,3})\s*min\b/i.exec(text || '')?.[1];

/** The short line a folded block shows: "4 rounds · Rest 60 s", or the minutes in its title. */
export function blockSummary({ rounds, sets, rest, title, distance_or_time: distance }) {
  const parts = [];
  if (rounds) parts.push(`${rounds} rounds`);
  else if (sets) parts.push(`${sets} sets`);
  if (rest) {
    const short = restText(rest)
      .replace(/ \([^)]*\)$/, '')
      .replace(/^No rest\..*/, 'No rest');
    parts.push(short);
  }
  const minutes = minutesIn(title) || minutesIn(distance);
  if (!parts.length && minutes) parts.push(`${minutes} min`);
  return parts.join(' · ');
}
