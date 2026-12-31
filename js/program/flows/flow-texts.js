import { FLOWS } from './flow-list.js';
/* The texts about flows, as the how-to sheets and the Exercise Guide show them (Markdown). */

/**
 * A flow with its movements, or its steps.
 * @param {import('./flow-list.js').Flow} flow
 * @param {boolean} [isQuick] only the three quick movements, or half the passes of a linked flow
 */
export function flowMd({ steps, moves, note, quickNote }, isQuick) {
  if (steps) {
    const list = steps.map((step, i) => `${i + 1}. ${step}`).join('\n');
    return `**Dose:** ${isQuick ? 'two' : 'four'} passes, one breath per move\n\nOne linked flow. Switch the lead leg each pass.\n\n${list}`;
  }
  const top = isQuick ? quickNote : note;
  const texts = moves
    .filter(move => !isQuick || move.isQuick)
    .map(({ name, dose, how }, i) => `### ${i + 1}. ${name}\n**Dose:** ${dose}\n${how}`);
  return [...(top ? [top] : []), ...texts].join('\n\n');
}

export const HOW_TO_DO_FLOWS =
  "- **One round, about one minute per movement.** Each movement lists its reps or hold time.\n- **Move slowly and breathe.** Exhale as you move deeper.\n- **Mobility, not pain.** Work to the edge of your range, never past it.\n- **Your session names the day's flow.** They rotate, so back-to-back days feel different.\n- **Quick flows** are the three movements that matter most from the day's flow. Finish early and the time left goes to your main work.\n- **Deep flows** are long holds for weekends, or any evening after training. Don't do them right before you lift or run.";

export const WEEKEND_ROUTINE =
  "On Saturday and Sunday:\n\n1. **Deep Flow,** about 10 minutes. The week's plan names which one.\n2. **Any 5-minute flow** you want more of: Hip Flow, Upper Flow, or Run Flow.\n\nHold each deep stretch at a level you can breathe through, and ease out slowly.";

export const REAR_DELT_HOW =
  'Set a bench to 30–45 degrees and lie chest down. Light dumbbells, thumbs turned up, elbows slightly bent. Raise your arms out to shoulder height, then lower for 2–3 seconds. Stop the set when you start to shrug.';

/** What the glossary says about flows, in place of the book's. */
export const FLOW_TERMS = {
  'Mobility Flow':
    'the 5-minute movement routine that opens every session. Hip and upper flows have five versions each and run flows three, so they rotate. Three deep stretch flows are for weekends.',
  'Quick Flow':
    "the three movements that matter most from the day's mobility flow. It keeps the 5-minute slot.",
};

/** The book's table of extra mobility movements, without the ones a flow has now. */
export function extraMovements(bookText) {
  const inFlows = new Set(FLOWS.flatMap(flow => (flow.moves ?? []).map(move => move.name)));
  /** True for a stretch in the book that none of the flows has. */
  const isExtra = line => !inFlows.has(/^\| \*\*(.+?)\*\*/.exec(line)?.[1]);
  return bookText
    .split('\n')
    .filter(isExtra)
    .join('\n')
    .replace(
      'These appear in warm-ups, between sets, and in the weekend routine.',
      'These appear in warm-ups, between sets, and in cool-downs.',
    );
}
