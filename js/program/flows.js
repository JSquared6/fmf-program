import { FLOWS, FLOW_KINDS, REAR_DELT } from './flow-list.js';

export const flowName = f => `${f.kind} Flow ${f.n}`;

export const flowOf = (kind, n) => FLOWS.find(f => f.kind === kind && f.n === +n);

// Position of a flow (or, with no number, of that kind's "pick one" list) in TY.flows.
export const flowIndex = (kind, n) =>
  TY.flows.findIndex(f => f.kind === kind && (n ? f.n === +n : f.pick));

// A flow as the app's sheets show it. quick keeps the three starred movements, or half the passes of the Sun Salutation.
export function flowMd(f, quick) {
  if (f.steps)
    return `**Dose:** ${quick ? 'two' : 'four'} passes, one breath per move\n\nOne linked flow. Switch the lead leg each pass.\n\n${f.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`;
  const note = quick ? f.quickNote : f.note;
  return (
    (note ? note + '\n\n' : '') +
    f.moves
      .filter(m => !quick || m[3])
      .map((m, i) => `### ${i + 1}. ${m[0]}\n**Dose:** ${m[1]}\n${m[2]}`)
      .join('\n\n')
  );
}

export function loadFlows() {
  const ex = TY.exercises,
    at = t => ex.findIndex(e => e.title === t),
    add = e => ex.push({ ch: 17, mus: ['Mobility'], eq: ['Bodyweight'], ...e }) - 1;
  const text = md =>
    md
      .replace(/^(?:- )?\*\*Dose:\*\*.*$/gm, '')
      .replace(/^- \*\*How to Do It:\*\* /m, '')
      .trim(); // a movement page without its dose

  // The book's one page for both T-spine rotations becomes the Kneeling T-Spine Rotation's.
  const ts = at('T-Spine Rotation (Alternates Weekly)');
  if (ts >= 0) {
    ex[ts].title = 'Kneeling T-Spine Rotation with Shoulder Opener';
    delete TY.exmap['Thread the Needle'];
    TY.exmap['T-Spine Rotation'] = ts;
  }
  for (const f of FLOWS)
    for (const m of f.moves || []) {
      const pages = ex.map((e, i) => i).filter(i => ex[i].title === m[0] && ex[i].ch === 17); // Chapter 17: a flow's name can also be a warm-up drill
      if (!m[2]) m[2] = pages.length ? text(ex[pages[0]].md) : '';
      const md = `**Dose:** ${m[1]}\n${m[2]}`;
      pages.forEach(i => {
        ex[i].md = md;
      });
      TY.exmap[m[0]] = pages.length ? pages[0] : add({ title: m[0], md });
    }

  // TY.flows: how to, then each kind's list and its flows, then the weekend and the extra movements.
  const old = t => TY.flows.find(f => f.title.startsWith(t)),
    more = old('Additional Mobility Movements'),
    howTo =
      "- **One round, about one minute per movement.** Each movement lists its reps or hold time.\n- **Move slowly and breathe.** Exhale as you move deeper.\n- **Mobility, not pain.** Work to the edge of your range, never past it.\n- **Your session names the day's flow.** They rotate, so back-to-back days feel different.\n- **Quick flows** are the three movements that matter most from the day's flow. Finish early and the time left goes to your main work.\n- **Deep flows** are long holds for weekends, or any evening after training. Don't do them right before you lift or run.";
  const weekend = `On Saturday and Sunday:\n\n1. **Deep Flow,** about 10 minutes. The week's plan names which one.\n2. **Any 5-minute flow** you want more of: Hip Flow, Upper Flow, or Run Flow.\n\nHold each deep stretch at a level you can breathe through, and ease out slowly.`;
  const moved = new Set(FLOWS.flatMap(f => (f.moves || []).map(m => m[0])));
  const extras = more
    ? more.md
        .split('\n')
        .filter(l => {
          const m = /^\| \*\*(.+?)\*\*/.exec(l);
          return !m || !moved.has(m[1]);
        })
        .join('\n')
        .replace(
          'These appear in warm-ups, between sets, and in the weekend routine.',
          'These appear in warm-ups, between sets, and in cool-downs.',
        )
    : '';
  TY.flows = [
    { title: 'How to Do the Flows', md: howTo },
    ...FLOW_KINDS.flatMap(k => [
      { title: k + ' Flow', kind: k, pick: true, md: '' },
      ...FLOWS.filter(f => f.kind === k).map(f => ({
        title: `${flowName(f)}: ${f.sub}`,
        kind: k,
        n: f.n,
        sub: f.sub,
        md: flowMd(f),
      })),
    ]),
    { title: 'The Weekend Routine (15 Minutes)', md: weekend },
    { title: 'Additional Mobility Movements', md: extras },
  ];

  // The same pages in the Exercise Guide and My Workouts. flow (or qflow) opens the flow instead of a page of text.
  const page = (was, title, o) => {
    let i = at(was);
    if (i < 0) i = add({ title });
    Object.assign(
      ex[i],
      { title, md: 'Pick a flow. Each one is a single round, about 5 minutes.' },
      o,
    );
    return i;
  };
  for (const k of ['Hip', 'Upper', 'Run']) {
    TY.exmap[k + ' Flow'] = page(
      `The ${k} Flow (${{ Hip: 'Lower-Body', Upper: 'Upper-Body', Run: 'Run' }[k]} Days)`,
      k + ' Flow',
      { flow: flowIndex(k) },
    );
    TY.exmap[`Quick ${k} Flow`] = page(`Quick ${k} Flow`, `Quick ${k} Flow`, { qflow: k });
  }
  TY.exmap['Deep Flow'] = page('Quick Flows', 'Deep Flow', { flow: flowIndex('Deep') });
  page('How to Do the Flows', 'How to Do the Flows', { md: howTo });
  page('Additional Mobility Movements', 'Additional Mobility Movements', { md: extras });
  TY.exmap['Weekend Mobility Routine'] = page(
    'The Weekend Routine (15–20 Minutes)',
    'The Weekend Routine (15 Minutes)',
    { md: weekend, flow: TY.flows.findIndex(f => /^The Weekend Routine/.test(f.title)) },
  );
  TY.flows.forEach((f, i) => {
    if (f.n) add({ title: f.title, md: f.md, flow: i });
  });

  const term = (t, d) => {
    const g = TY.glossary.find(x => x.term === t);
    if (g) g.definition = d;
  };
  term(
    'Mobility Flow',
    'the 5-minute movement routine that opens every session. Hip and upper flows have five versions each and run flows three, so they rotate. Three deep stretch flows are for weekends.',
  );
  term(
    'Quick Flow',
    "the three movements that matter most from the day's mobility flow. It keeps the 5-minute slot.",
  );

  // The rear delt lift that replaces the weighted face pull (Jon, 2026-12-24). The banded face pull stays in Upper Flow 1.
  const how =
    'Set a bench to 30–45 degrees and lie chest down. Light dumbbells, thumbs turned up, elbows slightly bent. Raise your arms out to shoulder height, then lower for 2–3 seconds. Stop the set when you start to shrug.';
  TY.exmap[REAR_DELT] = add({
    title: REAR_DELT,
    ch: 14,
    md: '- **How to Do It:** ' + how,
    mus: ['Shoulders', 'Back'],
    eq: ['Dumbbell'],
  });
  const table = ex[at('Rear Shoulders and Upper Back')];
  if (table)
    table.md = table.md.replace(/^\| \*\*Face Pull\*\* \|.*$/m, `| **${REAR_DELT}** | ${how} |`);
  TY.subs = TY.subs.replace(/^\| Face pull \|.*\n/m, ''); // it needs no cable, so there is nothing to swap
}
