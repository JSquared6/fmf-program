import { esc } from '../../lib/dom.js';
import { mmss } from '../../lib/time.js';
import { CB, cbLoads, COMBINE_MAX, COMBINE_SECONDS } from '../../program/combine.js';
import { md } from '../../ui/markdown.js';
/* The HTML of the Combine screen: the clock, a card for each event, and the book's tables and rules. */

const clockCard = `<div class="clock" id="clkCard"><div class="row items-end"><div><div class="eyebrow">Test clock</div><div class="clock-time" id="clkTime">00:00</div></div>
    <div class="grow minw0"><div class="eyebrow" id="clkBlock">Ready</div><div class="clock-ev" id="clkEvent">Start the 10:00 warm-up</div><div class="clock-left" id="clkLeft"></div></div></div>
    <div class="clock-bar"><span id="clkBar"></span></div></div>
  <div class="clock clock-ctl"><div class="row"><button class="btn primary" id="clkStart">Start</button><button class="btn" id="clkReset">Reset</button><span class="spacer"></span><span class="clock-left">Beeps at each block</span></div></div>`;

/**
 * The events in the order of the clock: a key of CB.TYPES, which blocks, the title, its short name in the scoring table, its
 * boxes, and the rule under them. A box is a field of the draft, its label and an example. `loads` is from cbLoads().
 */
const eventCards = loads => [
  {
    event: 'run',
    blocks: 'Blocks 1 + 7',
    title: '800m runs',
    boxes: [
      ['r1', 'Run 1 (m:ss)', '3:20'],
      ['r2', 'Run 2 (m:ss)', '3:30'],
    ],
    rule: 'Both times are added and scored as one event.',
  },
  {
    event: 'dl',
    blocks: 'Block 2',
    title: `Hex bar deadlift · ${loads.dl}`,
    boxes: [['dl', 'Reps, one unbroken set', '0']],
    rule: 'Full lockout, plates to the floor. The set ends when you let go.',
  },
  {
    event: 'carry',
    blocks: 'Block 3',
    title: 'Carry medley',
    boxes: [['carry', 'Time (m:ss)', '2:30']],
    rule: `100m farmer (2 × ${loads.kb}) → 100m sandbag bear hug (${loads.bag}) → 100m sprint, in a 25m lane.`,
  },
  {
    event: 'pp',
    blocks: 'Block 4',
    title: `Double-KB push press · 2 × ${loads.kb}`,
    boxes: [['pp', 'Reps', '0']],
    rule: 'One knee bend per rep. A second bend is a no-rep.',
  },
  {
    event: 'gu',
    blocks: 'Block 5',
    title: `Sandbag get-ups · ${loads.bag}`,
    boxes: [['gu', 'Reps', '0']],
    rule: 'Standing → flat on your back → standing. Switch shoulders at the top.',
  },
  {
    event: 'pu',
    blocks: 'Block 6',
    title: 'Pull-ups',
    boxes: [['pu', 'Reps, one unbroken set', '0']],
    rule: 'Dead hang to chin over the bar. No kipping. Your new pull-up max.',
  },
];

/** The card of one event: its boxes, the points so far, and the rule. */
function eventCard({ event, blocks, title, boxes, rule }, draft) {
  const timeMark = CB.TYPES[event] === 'time' ? 'data-time ' : '';
  const inputs = boxes.map(
    ([field, label, example]) =>
      `<label class="f">${label}<input data-cb="${field}" inputmode="numeric" ${timeMark}placeholder="${example}" value="${esc(draft[field])}"></label>`,
  );
  return `<div class="ev"><div class="ev-h"><span class="eyebrow">${blocks}</span><b>${title}</b><span class="pts" id="pt-${event}">–</span></div><div class="grid2">${inputs.join('')}</div><div class="ev-f">${rule}</div></div>`;
}

const EVENT_NAMES = {
  run: '800m runs',
  dl: 'Hex bar DL',
  carry: 'Carry medley',
  pp: 'DKB push press',
  gu: 'Sandbag get-ups',
  pu: 'Pull-ups',
};

/** The table with what each number of points takes. */
function scoringTable(bracket) {
  const rows = Object.entries(EVENT_NAMES).map(([event, name]) => {
    const isTime = CB.TYPES[event] === 'time';
    const cells = CB.BANDS[bracket][event].map(
      line => `<td>${isTime ? `&lt;${mmss(line)}` : line}</td>`,
    );
    return `<tr><td><b>${name}</b></td>${cells.join('')}</tr>`;
  });
  return `<div class="sec-h"><h2>Scoring Table · ${bracket === 'F' ? 'Female' : 'Male'}</h2></div>
  <div class="tbl"><table><thead><tr><th>Event</th><th>6</th><th>5</th><th>4</th><th>3</th><th>2</th><th>1</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>
  <p class="muted fs12">Below the 1-point line scores 0. Times are "under". Every band except male pull-ups is a first estimate.</p>`;
}

/** The table with when each event opens and closes. */
function timeline() {
  const rows = CB.BLOCKS.map(
    ({ at, len, name, ev: event }, i) =>
      `<tr data-b="${i}"><td>${mmss(at)}</td><td>${mmss(at + len)}</td><td>${name}</td><td>${esc(event)}</td></tr>`,
  );
  return `<div class="sec-h"><h2>Timeline</h2></div><div class="tbl"><table id="cbTimeline"><thead><tr><th>Opens</th><th>Closes</th><th>Block</th><th>Event</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

/** The switch between the male and the female bracket. */
const bracketButtons = bracket =>
  `<div class="seg mt12" role="group" aria-label="Bracket"><button data-br="M" aria-pressed="${bracket === 'M'}">Male</button><button data-br="F" aria-pressed="${bracket === 'F'}">Female</button></div>`;

/**
 * The whole screen.
 * @param {string} bracket 'M' or 'F'
 * @param {Record<string, string>} draft what is typed so far
 * @param {string|null} sid the workout this Combine belongs to, if any
 */
export function combineHTML(bracket, draft, sid) {
  const loads = cbLoads(bracket);
  const cards = eventCards(loads).map(card => eventCard(card, draft));
  return `<button class="back" data-back="${sid ? `#s/${sid}` : '#progress'}">← ${sid ? 'Workout' : 'Progress'}</button><div class="sec-h mt4"><h2>Phantoms Combine</h2><span class="muted fs12">6 events · ${COMBINE_MAX} points · ${mmss(COMBINE_SECONDS)}</span></div>
  ${clockCard}
  ${bracketButtons(bracket)}
  <p class="muted fs13 m0 mt8 mb8">Loads: hex bar ${loads.dl} · kettlebells 2 × ${loads.kb} · sandbag ${loads.bag}</p>
  <div class="stack" id="cbForm">
    <label class="f">Date<input type="date" data-cb="date" value="${esc(draft.date)}"></label>
    ${cards.join('\n    ')}
  </div>
  <div class="total"><div><div class="eyebrow">Total</div><div class="total-n"><span id="cbTotal">0</span><small> / ${COMBINE_MAX}</small></div></div><div class="row"><button class="btn" id="cbClear">Clear</button><button class="btn primary" id="cbSave">${sid ? 'Save and finish' : 'Save result'}</button></div></div>
  ${scoringTable(bracket)}
  ${timeline()}
  <div class="sec-h"><h2>Rules</h2></div><div class="card">${md(TY.combine.rules)}</div>
  <details class="card mt10"><summary><b>Event standards</b></summary>${md(TY.combine.standards)}</details>`;
}
