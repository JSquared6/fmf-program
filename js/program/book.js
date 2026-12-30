// data.js is built from the book, so a few lines name old tabs, or lost their end when "in Chapter 17" was cut.
// They're put right here, once, before anything reads them, so a rebuilt data.js stays right too.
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
    l => l.replace(/\b(\d+)(?= each side| front to back| side to side|,|$)/g, '$1 reps'),
  ],
];

// "Prone start", not "ground start" (Jon, v1.9.2): the same sprint, from face down at the line.
export const proneStart = s =>
  s.replace(/\bGround(?=[ -]Start)/g, 'Prone').replace(/\bground(?=[ -]start)/g, 'prone');

function fixBookText(o) {
  for (const k of Object.keys(o)) {
    const v = o[k];
    if (typeof v === 'string') {
      let s = v;
      for (const [re, to] of BOOK_TEXT) s = s.replace(re, to);
      s = proneStart(s);
      if (s !== v) o[k] = s;
    } else if (v && typeof v === 'object') fixBookText(v);
  }
}

export function correctBook() {
  fixBookText(TY);
  for (const k of Object.keys(TY.exmap))
    if (proneStart(k) !== k) {
      TY.exmap[proneStart(k)] = TY.exmap[k];
      delete TY.exmap[k];
    }
  // Dumbbell versions the book teaches with the barbell or kettlebell movement (Hotel Moves): same technique, same page.
  for (const [n, of] of [
    ['Dumbbell Thruster', 'Thruster'],
    ['Dumbbell Push Press', 'Push Press'],
    ['Dumbbell Swing', 'Kettlebell Swing'],
    ['Dumbbell Snatch', 'Kettlebell Snatch'],
  ]) {
    const i = TY.exercises.findIndex(e => e.title === of);
    if (i >= 0 && !Object.prototype.hasOwnProperty.call(TY.exmap, n)) TY.exmap[n] = i;
  }
  /* ======================= PROGRAM MODEL ======================= */
}

export const SHORTDAY = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};
