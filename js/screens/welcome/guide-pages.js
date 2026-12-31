import { esc } from '../../lib/dom.js';
import { plural } from '../../lib/words.js';
import { TRACKS } from '../../program/sessions.js';
/* The texts of "How the program works" (#guide). guide.js shows them, one page at a time. */

/** The seven training cycles, without the On-Ramp and the Entry Week. */
export const cycles = () => TRACKS.filter(track => /^c\d/.test(track.key));

/** The tests of one moment, each on its own line. */
const dayRows = rows => rows.map(row => `<div>${row}</div>`).join('');

/** The cells of a row of a Markdown table. */
const cellsOf = row =>
  row
    .split('|')
    .slice(1, -1)
    .map(cell => cell.trim());

/**
 * The testing calendar, read from the book's own table so the guide never differs from it.
 * @returns {{ when: string, tests: string[] }[]} tests as HTML: "<b>Monday</b> Phantoms Combine"
 */
function calendar() {
  const [head, ...rows] = String(TY.tests.calendar || '')
    .split('\n')
    .filter(line => line.startsWith('|') && !/^\|\s*-/.test(line));
  if (!head) return [];
  const [, ...days] = cellsOf(head);
  return rows.map(row => {
    const [when, ...tests] = cellsOf(row).map(cell => cell.replace(/\*\*/g, ''));
    return {
      when,
      tests: tests
        .map((test, i) => (test && test !== '—' ? `<b>${esc(days[i])}</b> ${esc(test)}` : ''))
        .filter(Boolean),
    };
  });
}

/** When a test comes, and which ones. */
const calendarRow = ({ when, tests }) =>
  `<div class="card ob-calrow"><b class="ob-when">${esc(when)}</b><div class="ob-days">${dayRows(tests)}</div></div>`;

/** True for the lighter week that closes a cycle. */
const isTransition = week => week.type === 'transition_week';

/** One cycle and its weeks. */
function cycleRow({ name, weeks }) {
  const training = weeks.filter(week => !isTransition(week)).length;
  return `<div class="ob-cyc"><b>${esc(name)}</b><span>${plural(training, 'week')}${weeks.some(isTransition) ? ' <i>+ Transition Week</i>' : ''}</span></div>`;
}

/** Page 1: where to start. */
const startPage = () => `
      <h2>On-Ramp or Entry Week?</h2>
      <p>The Entry Week assumes you can already do all three:</p>
      <div class="card ob-check"><ul class="ob-list ticks"><li>Run <b>2 miles</b> without stopping</li><li>Do a few <b>strict pull-ups</b> (the On-Ramp's standard is 4)</li><li>Move a <b>loaded bar</b>: squat, deadlift, press</li></ul></div>
      <div class="ob-two">
        <div class="card ob-path"><div class="eyebrow">Can't do all three yet</div><h3>On-Ramp · 8 weeks</h3>
          <p>Builds the base the program expects: bodyweight strength, the main lifts at moderate loads, a 2-mile you can train from, and a pack you can carry for an hour.</p>
          <p class="muted ob-small">Optional, and outside the 52 weeks. Repeat it as often as you need. When you meet its standards, start the Entry Week.</p></div>
        <div class="card ob-path"><div class="eyebrow">Can do all three</div><h3>Entry Week</h3>
          <p>Day one of the 52-week program. You test everything, and your numbers set every load that follows.</p></div>
      </div>`;

/** Page 2: why the Entry Week is a week of tests. */
function entryPage() {
  const entryWeek = calendar().find(({ when }) => /entry/i.test(when));
  return `
      <h2>Why the program starts with tests</h2>
      <p>The Entry Week is a week of tests, not training. It gives you a starting line, and it gives the app your numbers, so every <b>"75% of your 1RM"</b> in the book shows up as a real weight on the bar.</p>
      <div class="card"><div class="eyebrow mb8">Entry Week</div><div class="ob-days">${entryWeek ? dayRows(entryWeek.tests) : ''}</div></div>
      <p class="hint">Do the tests honestly, even the bad ones. A low number now means a bigger PR later, and loads that fit you.</p>`;
}

/** Page 3: the cycles. */
const cyclesPage = () => `
      <h2>Seven cycles, each ending in a Transition Week</h2>
      <p>After the Entry Week come seven training cycles. Each one builds on the last.</p>
      <div class="ob-line">${cycles().map(cycleRow).join('')}</div>
      <div class="card stack ob-tight bl-accent"><b>What a Transition Week is for</b>
        <p class="m0">It closes the cycle you finished: you <b>test</b> what it built, take that cycle's <b>Gut Check</b>, then <b>recover</b> before the next cycle starts on Monday.</p>
        <div class="ob-days"><div><b>Mon</b> Phantoms Combine</div><div><b>Tue</b> Push-ups, sit-ups, 2-mile</div><div><b>Wed</b> Gut Check</div><div><b>Thu–Fri</b> Recover (Friday Strength Check after the first two cycles)</div></div></div>`;

/** Page 4: when the tests are. */
const whenPage = () => `
      <h2>When you test</h2>
      <p>The <b>Phantoms Combine</b> opens the program, closes every cycle, and closes the program. A few lifts and sprints are tested inside the cycles where they matter. The app puts every test on the right day, and your results feed the worked-out weights.</p>
      <div class="ob-cal">${calendar().map(calendarRow).join('')}</div>
      <p class="muted ob-small">You can log a test any time under <b>Progress</b>, for example if you already know your 1RM.</p>`;

/** Page 5: the workouts outside the program. */
const beyondPage = () => `
      <h2>Beyond the 52 weeks</h2>
      <p>Three libraries sit outside the program. None of them replace a program session.</p>
      <div class="stack">
        <div class="card ob-path"><div class="eyebrow">Traveling</div><h3>Hotel WODs</h3>
          <p>20 workouts built for a hotel gym: dumbbells, a bench, a treadmill.</p>
          <ul class="ob-list"><li><b>Away a few days:</b> stay in the program and use the hotel gym options.</li><li><b>Away a week or more:</b> pause the program and run Hotel WODs.</li></ul></div>
        <div class="card ob-path"><div class="eyebrow">Want more</div><h3>WOD Library</h3>
          <p>51 standalone workouts for a rest week, a Saturday when you want more than an easy run, or the time between programs.</p></div>
        <div class="card ob-path"><div class="eyebrow">A hard benchmark</div><h3>Gut Checks</h3>
          <p>17 in all. <b>7 are already in the program.</b> The other <b>10 are yours</b> whenever you want to go above and beyond.</p></div>
      </div>
      <p class="muted ob-small">Find them all under <b>More</b>. There's a "Traveling?" shortcut on the Train screen too.</p>`;

/** The pages, in order. */
export const GUIDE_PAGES = [
  { key: 'start', title: 'Where to start', html: startPage },
  { key: 'entry', title: 'The Entry Week', html: entryPage },
  { key: 'cycles', title: 'Cycles and Transition Weeks', html: cyclesPage },
  { key: 'tests', title: 'When you test', html: whenPage },
  { key: 'beyond', title: 'Beyond the 52 weeks', html: beyondPage },
];
