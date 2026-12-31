import { own } from '../lib/objects.js';

// data.js is built from the book, so a few lines name old tabs, or lost their end when "in Chapter 17" was cut.
// They're put right here, once, before anything reads them, so a rebuilt data.js stays right too.
// To correct a line of the book for the app: add [what it says, what it should say] here.

/** @type {[RegExp, any][]} the text to find, and what to put in its place, as for String.replace() */
const BOOK_TEXT = [
  [
    /\bEstimate (your|each) 1RM on the Results tab and record (?:it|them) on the Results tab/g,
    'Estimate $1 1RM and record it on the Progress tab',
  ],
  [/\bResults tab\b/g, 'Progress tab'],
  [/\brecord both on the Fuel tab\b/g, 'log both with the ＋ button'], // v1.30.0: the Fuel tab is gone
  [/\bon the Combine tab\b/g, 'on the Combine screen'],
  [/\bEach movement is\. /g, 'Tap a movement to see how to do it. '],
  [/ Standards and test days are\.(?=\s|$)/g, ''],
  // flow doses read like the workout lines: "Dose: 6 each side" is 6 reps each side
  [
    /^\*\*Dose:\*\* .*$/gm,
    line => line.replace(/\b(\d+)(?= each side| front to back| side to side|,|$)/g, '$1 reps'),
  ],
];

// Dumbbell versions the book teaches with the barbell or kettlebell movement (Hotel Moves): same technique, same page.
const SAME_PAGE = [
  ['Dumbbell Thruster', 'Thruster'],
  ['Dumbbell Push Press', 'Push Press'],
  ['Dumbbell Swing', 'Kettlebell Swing'],
  ['Dumbbell Snatch', 'Kettlebell Snatch'],
];

/** "Prone start", not "ground start" (since v1.9.2): the same sprint, from face down at the line. */
export const proneStart = text =>
  text.replace(/\bGround(?=[ -]Start)/g, 'Prone').replace(/\bground(?=[ -]start)/g, 'prone');

/** Corrects every text in the book's data, at any depth. @param {any} part */
function fixBookText(part) {
  for (const [key, value] of Object.entries(part)) {
    if (value && typeof value === 'object') fixBookText(value);
    if (typeof value !== 'string') continue;
    let text = value;
    for (const [wrong, right] of BOOK_TEXT) text = text.replace(wrong, right);
    text = proneStart(text);
    if (text !== value) part[key] = text;
  }
}

/** Puts the book's data (TY, from data.js) right. Runs once, before anything reads it. */
export function correctBook() {
  fixBookText(TY);
  const pageByName = TY.exmap;
  for (const name of Object.keys(pageByName)) {
    const corrected = proneStart(name);
    if (corrected === name) continue;
    pageByName[corrected] = pageByName[name];
    delete pageByName[name];
  }
  for (const [name, taughtAs] of SAME_PAGE) {
    const page = TY.exercises.findIndex(exercise => exercise.title === taughtAs);
    if (page >= 0 && !own(pageByName, name)) pageByName[name] = page;
  }
}

/** Weekday names, short. */
export const SHORTDAY = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};
