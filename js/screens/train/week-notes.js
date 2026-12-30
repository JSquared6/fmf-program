import { inline } from '../../lib/inline-text.js';
import { flowAttr } from '../shared/links.js';
/* The book's notes for a week: what to run, what to expect, and the weekend. Train and Program map show them. */

/** @param {object} week from the model (js/program/sessions.js) */
export const hasWeekNotes = ({ notes, weekend, running }) =>
  !!(notes.length || weekend.length || running);

/** "Weekend Mobility Routine" and "Deep Flow 2" open that flow. */
const linkWeekendFlows = text =>
  inline(text).replace(
    /Weekend Mobility Routine|Deep Flow \d/g,
    name => `<span class="ex-link" role="button" tabindex="0" ${flowAttr(name)}>${name}</span>`,
  );

export const weekNotesHTML = ({ notes, weekend }) =>
  [...notes.map(inline), ...weekend.map(linkWeekendFlows)].map(text => `<p>${text}</p>`).join('');
