import { pageIndex, replaceText } from '../edit-program.js';
import { FLOW_KINDS, flowIndex, flowName, FLOWS, REAR_DELT } from './flow-list.js';
import {
  extraMovements,
  FLOW_TERMS,
  flowMd,
  HOW_TO_DO_FLOWS,
  REAR_DELT_HOW,
  WEEKEND_ROUTINE,
} from './flow-texts.js';
/* Puts the flows (flow-list.js) in the book's data, in place of the book's own three. Runs once, from prepare.js. The order of new
   pages in TY.exercises matters: links use their place in that list. */

/** The book's chapters the new pages belong to. */
const MOBILITY_CHAPTER = 17;
const ACCESSORY_CHAPTER = 14;

/** Adds a page to the exercise library and returns its index. */
const addPage = page =>
  TY.exercises.push({
    ch: MOBILITY_CHAPTER,
    mus: ['Mobility'],
    eq: ['Bodyweight'],
    ...page,
  }) - 1;

/** The book has one page for both T-spine rotations. It becomes the kneeling one's. */
function splitRotationPage() {
  const index = pageIndex('T-Spine Rotation (Alternates Weekly)');
  if (index < 0) return;
  TY.exercises[index].title = 'Kneeling T-Spine Rotation with Shoulder Opener';
  delete TY.exmap['Thread the Needle'];
  TY.exmap['T-Spine Rotation'] = index;
}

/** The text of a mobility page, without its dose. */
const withoutDose = text =>
  text
    .replace(/^(?:- )?\*\*Dose:\*\*.*$/gm, '')
    .replace(/^- \*\*How to Do It:\*\* /m, '')
    .trim();

/** Gives every movement of the flows a page, with its dose. The book's own words stay where the flow has none. */
function addMovePages() {
  for (const move of FLOWS.flatMap(flow => flow.moves ?? [])) {
    const { name, dose } = move;
    // only mobility pages: a flow's movement can have the name of a warm-up drill
    const pages = TY.exercises.filter(page => page.title === name && page.ch === MOBILITY_CHAPTER);
    move.how ??= pages.length ? withoutDose(pages[0].md) : '';
    const text = `**Dose:** ${dose}\n${move.how}`;
    for (const page of pages) page.md = text;
    TY.exmap[name] = pages.length
      ? TY.exercises.indexOf(pages[0])
      : addPage({ title: name, md: text });
  }
}

/** Fills TY.flows: how to do them, then for each kind the list to pick from and its flows, then the weekend and extra movements. */
function listFlows(extras) {
  /** The flows of one kind, the way the mobility library keeps its items. */
  const flowsOf = kind =>
    FLOWS.filter(flow => flow.kind === kind).map(flow => ({
      title: `${flowName(flow)}: ${flow.sub}`,
      kind,
      n: flow.n,
      sub: flow.sub,
      md: flowMd(flow),
    }));
  TY.flows = [
    { title: 'How to Do the Flows', md: HOW_TO_DO_FLOWS },
    ...FLOW_KINDS.flatMap(kind => [
      { title: `${kind} Flow`, kind, pick: true, md: '' },
      ...flowsOf(kind),
    ]),
    { title: 'The Weekend Routine (15 Minutes)', md: WEEKEND_ROUTINE },
    { title: 'Additional Mobility Movements', md: extras },
  ];
}

/**
 * Renames a page of the book, or adds it, and gives it new content. `flow` or `qflow` opens a flow in place of the page.
 * @returns {number} its index
 */
function setPage(bookTitle, title, content) {
  const found = pageIndex(bookTitle);
  const index = found < 0 ? addPage({ title }) : found;
  const pickText = 'Pick a flow. Each one is a single round, about 5 minutes.';
  Object.assign(TY.exercises[index], { title, md: pickText }, content);
  return index;
}

/** What the book calls each flow. */
const BOOK_FLOWS = {
  Hip: 'The Hip Flow (Lower-Body Days)',
  Upper: 'The Upper Flow (Upper-Body Days)',
  Run: 'The Run Flow (Run Days)',
};

/** The same pages in the Exercise Guide and in My Workouts. */
function addFlowPages(extras) {
  for (const [kind, bookTitle] of Object.entries(BOOK_FLOWS)) {
    const name = `${kind} Flow`;
    TY.exmap[name] = setPage(bookTitle, name, { flow: flowIndex(kind) });
    TY.exmap[`Quick ${name}`] = setPage(`Quick ${name}`, `Quick ${name}`, { qflow: kind });
  }
  TY.exmap['Deep Flow'] = setPage('Quick Flows', 'Deep Flow', { flow: flowIndex('Deep') });
  setPage('How to Do the Flows', 'How to Do the Flows', { md: HOW_TO_DO_FLOWS });
  setPage('Additional Mobility Movements', 'Additional Mobility Movements', { md: extras });
  const weekend = 'The Weekend Routine (15 Minutes)';
  TY.exmap['Weekend Mobility Routine'] = setPage('The Weekend Routine (15–20 Minutes)', weekend, {
    md: WEEKEND_ROUTINE,
    flow: TY.flows.findIndex(flow => flow.title === weekend),
  });
  TY.flows.forEach((flow, index) => {
    if (flow.n) addPage({ title: flow.title, md: flow.md, flow: index });
  });
}

/** The rear delt fly takes the place of the weighted face pull. The banded face pull stays, in Upper Flow 1. */
function replaceFacePullPage() {
  TY.exmap[REAR_DELT] = addPage({
    title: REAR_DELT,
    ch: ACCESSORY_CHAPTER,
    md: `- **How to Do It:** ${REAR_DELT_HOW}`,
    mus: ['Shoulders', 'Back'],
    eq: ['Dumbbell'],
  });
  const table = TY.exercises[pageIndex('Rear Shoulders and Upper Back')];
  if (table)
    replaceText(table, 'md', [
      [/^\| \*\*Face Pull\*\* \|.*$/m, `| **${REAR_DELT}** | ${REAR_DELT_HOW} |`],
    ]);
  replaceText(TY, 'subs', [[/^\| Face pull \|.*\n/m, '']]); // it needs no cable, so there is nothing to swap
}

/** Puts the flows of this folder in the program: their pages, their texts, and the names in the workouts. */
export function loadFlows() {
  splitRotationPage();
  addMovePages();
  const extraPage = TY.flows.find(flow => flow.title.startsWith('Additional Mobility Movements'));
  const extras = extraPage ? extraMovements(extraPage.md) : '';
  listFlows(extras);
  addFlowPages(extras);
  for (const entry of TY.glossary) entry.definition = FLOW_TERMS[entry.term] ?? entry.definition;
  replaceFacePullPage();
}
