import { esc } from '../../lib/dom.js';
import { cfgSummary } from '../../program/timer-config.js';
import { timerBtn } from '../../timers/clock.js';
import { detectTimer } from '../../training/timer-text.js';
/* The timers on top of a workout in the library: one for each part that reads as timed, and a stopwatch for the whole. */

const PART_START = /\n(?=\*\*[A-Z]\. )/; // "**C. 20 Leg Blasters · For Time**"
const PART_TITLE = /^\*\*[A-Z]\. ([^*]+)\*\*/;
const NEVER_TIMED = /warm-up|tribute|flow|cool/i;
const SAYS_NOTHING = /^(how it works|the work|workout)?$/i;

/** What the stopwatch in a library's workout is called. */
const stopwatchTitle = library => (library === 'gut' ? 'Whole gut check, for time' : 'Stopwatch');

/** The timer of one lettered part, or null. @returns {{ config: object, title: string }|null} */
function partTimer(part) {
  const title = PART_TITLE.exec(part)?.[1] ?? '';
  if (NEVER_TIMED.test(title)) return null;
  const config = detectTimer(part.replace(/\*\*/g, ''), {
    rounds: +(/Rounds?:\s*(\d+)/i.exec(part)?.[1] ?? 0) || null,
    rest: /Rest:\s*([^\n]+)/i.exec(part)?.[1],
  });
  return config && { config, title: title.trim() };
}

/** @param {string} text the workout's Markdown @param {string} library a key of LIBS */
export function libraryTimers(text, library) {
  /** True for a stopwatch, false for a countdown. */
  const isStopwatch = timer => timer.config.mode === 'up';
  const timers = text
    .split(PART_START)
    .filter(part => /^\*\*[A-Z]\. /.test(part))
    .map(partTimer)
    .filter(Boolean);
  if (!timers.some(isStopwatch))
    timers.push({ config: { mode: 'up', label: 'Stopwatch' }, title: stopwatchTitle(library) });
  const firstStopwatch = timers.find(isStopwatch);
  return timers
    .filter(timer => !isStopwatch(timer) || timer === firstStopwatch) // one stopwatch is enough
    .map(({ config, title }) => {
      const name = SAYS_NOTHING.test(title) ? stopwatchTitle(library) : title;
      const summary = cfgSummary(config);
      const note = summary === name ? '' : `<span class="muted">${esc(summary)}</span>`;
      return `<div class="blk-timer">${timerBtn(config, name)}${note}</div>`;
    })
    .join('');
}
