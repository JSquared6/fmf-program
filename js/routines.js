/* FMF Program · My Workouts: build your own workouts from the exercise library, then run them with the same logger and rest timer. */
'use strict';

const blankItem = () => ({ name: '', sets: '3', reps: '8', rest: '90 s', load: '' });
let draft = null; // the workout being edited

/* ---------- the exercise picker: every movement the book teaches, grouped ----------
   Each entry is a label, or "Label=Book Title" when the label differs from the book's title.
   A label ending in * has no how-to page (a run session or cardio). Lists are sorted on screen. */
const EX_PICK = [
  {
    g: 'Run',
    list: [
      'Easy Run*',
      'Long Easy Run*',
      'Moderate Run*',
      'Tempo Intervals*',
      'Threshold Run*',
      'Threshold Intervals*',
      'Race-Pace Run*',
      '400m Intervals*',
      '800m Intervals*',
      '1-Mile Repeats*',
      'Ruck Intervals*',
      'Cool-Down Jog*',
      'Standing Start Sprint',
      'Prone Start Sprint',
      'Acceleration Sprints',
      'Strides',
      'Suicide Sprint',
      '20-Yard Shuttle',
      '40-Foot Shuttle',
      '300m Shuttle',
      '5-Yard Touch Drill',
      'A-Skip',
      'High Knees',
      'Butt Kicks',
      'Leg Blaster=The Leg Blaster',
    ],
  },
  {
    g: 'Lift',
    sub: 'Arms',
    list: [
      'Barbell or EZ-Bar Curl',
      'Behind-the-Head Cable Curl',
      'Cable Curl',
      'Hammer Curl',
      'Incline Dumbbell Curl',
      'Preacher Curl',
      'Seated Dumbbell Curl',
      'Bar Pushdown',
      'Rope Pushdown',
      'Cross-Cable Extension',
      'Overhead Cable Extension',
      'EZ-Bar Skull Crusher',
      'Kettlebell Skull Crusher',
      'Bench Dip',
      'JM Press',
      'Close-Grip Bench Press',
    ],
  },
  {
    g: 'Lift',
    sub: 'Back',
    list: [
      'Bent-Over Dumbbell Row',
      'Birddog Dumbbell Row',
      'Double-Kettlebell Row',
      'Dumbbell Pullover',
      'Band Pull-Apart',
      'Incline Dumbbell Row',
      'Inverted Row',
      'Lat Pulldown',
      'Lat Sweep',
      'Mixed-Grip Pull-Up',
      'Seated Cable Row',
      'Straight-Arm Pulldown',
      'Strict Pull-Up',
      'Triangle Bar Row',
      'Triangle Bar Pulldown',
      'Incline Cable Lat Sweep',
      'Vested Pull-Up',
      'Chin-Up',
      'Weighted Chin-Up',
      'Shrug',
    ],
  },
  {
    g: 'Lift',
    sub: 'Chest',
    list: [
      'Bench Press',
      'Chest Press Machine',
      'Clapping Push-Up',
      'Dip',
      'Dumbbell Bench Press',
      'Incline Bench Press',
      'Push-Up',
      'Hand-Release Push-Up',
      'Incline Push-Up',
      'Push-Up on Handles',
      'Weighted Push-Up',
      'Dumbbell Fly',
      'Banded Pec Fly',
      'Scotty Bob',
    ],
  },
  {
    g: 'Lift',
    sub: 'Core',
    list: [
      'Ab Rollout',
      'Ankles to Bar',
      'Arm Haulers',
      'Back Extension',
      'Band Rotation',
      'Bar Seesaw',
      'Bench Reverse Hyper',
      'Birddog',
      'Dead Bug',
      'Elevated Front Bridge',
      'Floor Wiper',
      'Flutter Kicks',
      'Hanging Leg Raise',
      'Hollow Hold',
      'Incline Garhammer Raise',
      'Knee Raise',
      'Kneeling Hip Hinge Hold',
      'Kneeling Plate Arc',
      'Kneeling Rope Cable Crunch',
      'Kneeling Triangle',
      'Loaded Leg Lift',
      'Overhead Lunge Hold',
      'Plank',
      'Plank Kettlebell Saw',
      'Russian Twist',
      'Sandbag Over-the-Top',
      'Side Plank',
      'Side Plank Inner-Thigh Hold',
      'Side Plank Sandwich',
      'Side Plank with Leg Raise',
      'Sit-Up',
      'Standing Cable Chop',
      'Standing Hip Hinge Hold',
      'Straight-Leg Raise',
      'Toes to Bar',
      'Torso Circles',
      'Windshield Wiper',
      'Woodchopper',
      'Dumbbell Crawl',
      'Bear-Hug Carry',
      'Crosswalk Carry',
      'Farmer Carry',
      'Overhead Carry',
      'Suitcase Carry',
      'Towel Kettlebell Carry',
      'Pick Up and Carry',
    ],
  },
  {
    g: 'Lift',
    sub: 'Legs',
    list: [
      'Air Squat',
      'Back Squat',
      'Box Squat',
      'Double-Dumbbell Squat',
      'Explosive Half Squat',
      'Front Squat',
      'Front Squat and Goblet Squat',
      'Overhead Squat',
      'Pause Front Squat',
      'Rear-Foot-Elevated Split Squat',
      'Split Squat',
      'Deadlift=Conventional Deadlift',
      'Deficit RDL',
      'Leg Press',
      'Hack Squat',
      'Barbell Walking Lunge',
      'Hex Bar Deadlift',
      'Floor Hinge Lift',
      'Kettlebell and Dumbbell RDL',
      'Good Morning',
      'Hamstring Curl',
      'Leg Extension',
      'Reverse Lunge',
      'Walking Lunge',
      'In-Place Lunge',
      'Step-Up',
      'Vested Step-Up',
      'Kettlebell Swing',
    ],
  },
  {
    g: 'Lift',
    sub: 'Shoulders',
    list: [
      'Arnold Press',
      'Machine Shoulder Press',
      'Overhead Press',
      'Push Press',
      'Kettlebell Press and Push Press=Press and Push Press',
      'Seated Dumbbell Shoulder Press',
      'Dumbbell Lateral Raise',
      REAR_DELT,
      'Side-Lying Rear Raise',
      'Upright Row',
      'Push-Up to Pike',
      'Turkish Get-Up',
      'Halo',
      'Around the World',
      'Figure 8',
      'Kettlebell Slash to Halo',
    ],
  },
  {
    g: 'Lift',
    sub: 'Total Body',
    list: [
      'Power Clean',
      'Hang Power Clean',
      'Thruster',
      'Snatch to Overhead Squat',
      'The Clean & Squat',
      'The Clean-Lunge-Press',
      'Clean & Squat (Dumbbell or Kettlebell)',
      'Clean-Lunge-Press (Dumbbell or Kettlebell)',
      'Clean, Press & Walkout',
      'The TY Barbell Complex',
      'The Single-Bell Complex',
      'Dumbbell Complex',
      'Kettlebell Clean',
      'Kettlebell Snatch',
      'Cross Clean',
      'Sandbag Clean',
      'Sandbag Clean and Squat=Clean and Squat',
      'Sandbag Clean and Press=Clean and Press',
      'Sandbag Get-Up',
      'Keg Lift',
    ],
  },
  { g: 'Swim, Row & Bike', list: ['Swim*', 'Rower*', 'Bike*'] },
  {
    g: 'Conditioning',
    list: [
      'Burpee',
      'Man Makers',
      'Squat Thrust',
      'Box Jump',
      'Seated Box Jump',
      'Broad Jump',
      'Jumping Lunge',
      'Squat Jump',
      'Ball Slam',
      'Ball Throw',
      'Wall Ball',
      'Medicine Ball Get-Up',
      'Sandbag Toss and Chase=Toss and Chase',
      'Sandbag Clean and Run=Clean and Run',
      'The 10-Minute Snatch Test',
    ],
  },
  {
    g: 'Mobility',
    list: [
      ...new Set([
        ...FLOWS.map(f => `${flowName(f)}: ${f.sub}`),
        ...FLOWS.flatMap(f => (f.moves || []).map(m => m[0])),
        'Weekend Mobility Routine=The Weekend Routine (15 Minutes)',
        'Cobra',
        'Deep Squat Hold',
        'Downward Dog',
        'PVC Shoulder Series',
        'Supine Twist',
      ]),
    ],
  },
];
let _pick = null;
// [{ g, sub, items: [{ label, i (exercise index or null), free }] }], sorted, built once.
function pickCatalog() {
  if (_pick) return _pick;
  const byLabel = new Map();
  _pick = EX_PICK.map(({ g, sub, list }) => ({
    g,
    sub: sub || '',
    items: list
      .map(x => {
        const free = x.endsWith('*'),
          [label, title] = x.replace(/\*$/, '').split('=');
        const it = { label, i: free ? null : exTitleIndex(title || label), free };
        byLabel.set(label, it);
        return it;
      })
      .sort((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true })),
  }));
  _pick.byLabel = byLabel;
  return _pick;
}
// How-to page for a picker label ("Leg Blaster" → The Leg Blaster). Used by exIndex() as its fallback.
function pickIndex(name) {
  const it = pickCatalog().byLabel.get(name);
  return it && it.i != null ? it.i : null;
}
const isKnownEx = name => exIndex(name) != null || pickCatalog().byLabel.has(name);

function routineById(id) {
  return S.routines.find(r => r.id === id);
}
function runsOf(rid) {
  return S.runs
    .filter(r => r.rid === rid)
    .sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts);
}

function viewMy(mode, id) {
  if (mode === 'edit') return viewMyEdit(id);
  if (mode === 'run') return viewMyRun(id);
  const list = S.routines;
  return `<button class="back" data-back="#more">← More</button>
    <div class="cyc-head"><div class="row"><h2>My Workouts</h2><span class="spacer"></span><a class="btn small primary" href="#my/edit/new">+ New workout</a></div>
    <p>Build your own sessions from the book's exercises. Use them on rest weeks, between programs, or when you need something the program doesn't have.</p></div>
    <div class="list mt12">${
      list
        .map(r => {
          const runs = runsOf(r.id),
            last = runs.find(x => x.done);
          return `<div class="li"><a class="t nodeco cinherit" href="#my/run/${esc(r.id)}"><b>${esc(r.name)}</b><span>${r.items.length} exercise${r.items.length === 1 ? '' : 's'}${last ? ` · last done ${fmtDate(last.date)}` : ''}${runs.filter(x => x.done).length ? ` · ${runs.filter(x => x.done).length}× done` : ''}</span></a>
        <a class="btn small" href="#my/edit/${esc(r.id)}">Edit</a><a class="btn small primary" href="#my/run/${esc(r.id)}">Start</a></div>`;
        })
        .join('') ||
      (S.tombs.some(t => t && t.k === 'routines')
        ? `<div class="card empty-card"><b>All your workouts were deleted</b><p class="m0 muted">Build a new one, or restore a backup from Settings.</p><a class="btn primary wide" href="#my/edit/new">Build a workout</a></div>`
        : `<div class="card"><p class="m0 mb10">No workouts yet. Tap <b>+ New workout</b>, name it, and pick exercises from the book's list, or add your own. Sets, reps, and rest are up to you.</p><a class="btn primary wide" href="#my/edit/new">Build my first workout</a></div>`)
    }</div>`;
}
AFTER.my = (mode, id) => {
  const v = $('#view');
  v.addEventListener('click', e => {
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
  if (mode === 'edit') wireEditor(id);
  if (mode === 'run') wireRun(id);
};

/* ---------- editor ---------- */
function viewMyEdit(id) {
  const existing = id !== 'new' && routineById(id);
  if (!draft || draft._for !== id)
    draft = existing
      ? JSON.parse(JSON.stringify(existing))
      : { id: uid(), name: '', notes: '', items: [blankItem()] };
  draft._for = id;
  return `<button class="back" data-back="#my">← My Workouts</button>
  <div class="cyc-head"><h2>${existing ? 'Edit Workout' : 'New Workout'}</h2></div>
  <form class="stack mt10" id="rForm" autocomplete="off">
    <label class="f">Name this workout<input id="rName" value="${esc(draft.name)}" placeholder="e.g. Hotel Leg Day" maxlength="60"></label>
    <label class="f">Workout notes (optional)<textarea id="rNotes" class="notes" placeholder="Warm up with the Upper Flow first.">${esc(draft.notes || '')}</textarea></label>
    <div class="stack" id="rItems">${draft.items.map((it, i) => itemCard(it, i, draft.items.length)).join('')}</div>
    <button type="button" class="btn wide" id="rAdd">+ Add exercise</button>
    <div class="row"><button class="btn primary grow">Save workout</button></div>
    ${existing ? `<button type="button" class="btn ghost c-bad" id="rDel">Delete this workout</button>` : ''}
  </form>`;
}
function itemCard(it, i, n) {
  return `<div class="card stack ritem" data-i="${i}">
    <div class="row"><span class="blk-id">${String.fromCharCode(65 + (i % 26))}</span><b class="grow">Exercise ${i + 1}</b>
      <button type="button" class="btn small" data-mv="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
      <button type="button" class="btn small" data-mv="1" ${i === n - 1 ? 'disabled' : ''} aria-label="Move down">↓</button>
      <button type="button" class="btn small" data-rm aria-label="Remove exercise">✕</button></div>
    ${exField(it)}
    <div class="grid3"><label class="f">Sets<input type="number" min="1" max="10" inputmode="numeric" data-k="sets" value="${esc(it.sets)}"></label>
      <label class="f">Reps<input data-k="reps" value="${esc(it.reps)}" placeholder="8 or 30 s"></label>
      <label class="f">Rest<input data-k="rest" value="${esc(it.rest)}" placeholder="90 s"></label></div>
    <label class="f">Load or note (optional)<input data-k="load" value="${esc(it.load)}" placeholder="75% of 1RM, RPE 8, 20 lb vest"></label>
  </div>`;
}
// Known exercise: a button with its name (tap to change) and a how-to link. Custom: a name box, plus the button to pick instead.
function exField(it) {
  const custom = it._custom || (it.name && !isKnownEx(it.name)),
    i = it.name ? exIndex(it.name) : null;
  return `<div class="f"><span>Exercise</span>
    <button type="button" class="btn pick-btn ${it.name || custom ? '' : 'unset'}" data-pick-open aria-haspopup="dialog">
      <span class="grow">${custom ? 'Custom exercise' : it.name ? esc(it.name) : 'Choose an exercise'}</span><span aria-hidden="true">▾</span></button>
    ${custom ? `<input data-k="name" value="${esc(it.name)}" placeholder="Name this exercise, e.g. Sled Push" maxlength="60" aria-label="Custom exercise name">` : ''}
    ${!custom && i != null ? `<button type="button" class="ex-link fs13 how" data-ex="${i}">How to do it</button>` : ''}</div>`;
}
let pickFor = null,
  pickDone = null; // which exercise card the open picker fills, and how to redraw it
function openPicker(i) {
  pickFor = i;
  const cat = pickCatalog();
  const row = (it, g, sub) => {
    const e = it.i != null ? TY.exercises[it.i] : null;
    const note = it.free
      ? g === 'Run'
        ? 'Run session'
        : 'Cardio'
      : e && e.eq && e.eq.length
        ? e.eq.join(', ')
        : sub || g;
    return `<button type="button" class="li pk" data-pick="${esc(it.label)}" data-k="${esc((it.label + ' ' + g + ' ' + sub + ' ' + note).toLowerCase())}"><div class="t"><b>${esc(it.label)}</b><span>${esc(note)}</span></div></button>`;
  };
  let html = '',
    lastG = '';
  cat.forEach(c => {
    if (c.g !== lastG) {
      if (lastG) html += '</div>';
      html += `<div class="pk-g" data-g="${esc(c.g)}"><h3 class="pk-h">${esc(c.g)}</h3>`;
      lastG = c.g;
    }
    html += `<div class="pk-s">${c.sub ? `<h4 class="pk-sh">${esc(c.sub)}</h4>` : ''}${c.items.map(it => row(it, c.g, c.sub)).join('')}</div>`;
  });
  sheet(`<div class="sheet-h"><h2>Add an Exercise</h2><button class="btn small" data-close>Close</button></div>
    <div class="pk-top"><input type="search" class="search pk-q" id="pkQ" placeholder="Search exercises" autocomplete="off" aria-label="Search exercises">
      <div class="chips pk-jump" role="group" aria-label="Jump to">${[...new Set(cat.map(c => c.g))].map(g => `<button type="button" class="chip" data-jump="${esc(g)}">${esc(g === 'Swim, Row & Bike' ? 'Swim' : g)}</button>`).join('')}</div></div>
    <div class="pick-list" id="pkList">
      <button type="button" class="li pk pk-custom" data-pick-custom><div class="t"><b id="pkCustomT">✎ Custom exercise</b><span>Your own movement</span></div></button>
      ${html}</div></div>
    <p class="empty" id="pkNone" hidden>No match in the book. Tap Custom exercise above to add it by name.</p>`);
}
function filterPicker(q) {
  q = q.toLowerCase().trim();
  let n = 0;
  $$('#pkList .pk[data-pick]').forEach(b => {
    const ok = !q || q.split(/\s+/).every(w => b.dataset.k.includes(w));
    b.hidden = !ok;
    if (ok) n++;
  });
  $$('#pkList .pk-s').forEach(s => {
    s.hidden = !s.querySelector('.pk:not([hidden])');
  });
  $$('#pkList .pk-g').forEach(g => {
    g.hidden = !g.querySelector('.pk-s:not([hidden])');
  });
  $('#pkCustomT').textContent = q ? `✎ Custom: “${$('#pkQ').value.trim()}”` : '✎ Custom exercise';
  $('#pkNone').hidden = n > 0;
}
function pickChosen(label, custom) {
  const it = draft && draft.items[pickFor];
  closeSheet();
  if (!it || !pickDone) return;
  if (custom) {
    it._custom = true;
    it.name = label;
  } else {
    delete it._custom;
    it.name = label;
    const c = pickCatalog().find(x => x.items.some(y => y.label === label)),
      fresh = it.sets === '3' && it.reps === '8' && it.rest === '90 s';
    if (fresh && c && (c.g === 'Mobility' || c.items.find(y => y.label === label).free)) {
      it.sets = '1';
      it.reps = c.g === 'Mobility' ? (/Flow|Routine/.test(label) ? '1 round' : '30 s') : '20 min';
      it.rest = '';
    }
  }
  const at = pickFor;
  pickDone();
  const card = $(`#rItems .ritem[data-i="${at}"]`);
  const f =
    card &&
    (custom ? card.querySelector('input[data-k=name]') : card.querySelector('[data-pick-open]'));
  f && f.focus();
}
$('#sheet').addEventListener('click', e => {
  if (pickFor == null || !$('#pkList')) return;
  const j = e.target.closest('[data-jump]');
  if (j) {
    const g = [...$$('#pkList .pk-g')].find(x => x.dataset.g === j.dataset.jump);
    // Scroll the group's heading to just under the search bar. Measure twice: the bar only sticks once the pane has scrolled.
    const body = $('#sheetBody'),
      h = g && !g.hidden && g.querySelector('.pk-h');
    if (h)
      for (let k = 0; k < 2; k++)
        body.scrollTop +=
          h.getBoundingClientRect().top - $('.pk-top').getBoundingClientRect().bottom - 8;
    return;
  }
  const b = e.target.closest('[data-pick],[data-pick-custom]');
  if (!b) return;
  if (b.dataset.pick !== undefined) pickChosen(b.dataset.pick, false);
  else pickChosen($('#pkQ').value.trim().slice(0, 60), true);
});
$('#sheet').addEventListener('input', e => {
  if (e.target.id === 'pkQ') filterPicker(e.target.value);
});
$('#sheet').addEventListener('close', () => {
  pickFor = null;
});
function wireEditor(id) {
  const redraw = () => {
    $('#rItems').innerHTML = draft.items
      .map((it, i) => itemCard(it, i, draft.items.length))
      .join('');
    paint($('#rItems'));
  };
  pickDone = () => {
    if ($('#rItems')) redraw();
  };
  $('#rName').addEventListener('input', e => (draft.name = e.target.value));
  $('#rNotes').addEventListener('input', e => (draft.notes = e.target.value));
  $('#rItems').addEventListener('input', e => {
    const c = e.target.closest('.ritem'),
      k = e.target.dataset.k;
    if (c && k) draft.items[+c.dataset.i][k] = e.target.value;
  });
  $('#rItems').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = +b.closest('.ritem').dataset.i;
    if (b.dataset.pickOpen !== undefined) return openPicker(i);
    if (b.dataset.ex !== undefined) return showExercise(+b.dataset.ex);
    if (b.dataset.mv) {
      const j = i + +b.dataset.mv;
      [draft.items[i], draft.items[j]] = [draft.items[j], draft.items[i]];
      redraw();
    }
    if (b.dataset.rm !== undefined) {
      draft.items.splice(i, 1);
      if (!draft.items.length) draft.items.push(blankItem());
      redraw();
    }
  });
  $('#rAdd').addEventListener('click', () => {
    draft.items.push(blankItem());
    redraw();
    openPicker(draft.items.length - 1);
  });
  $('#rForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = draft.name.trim();
    if (!name) {
      toast('Give the workout a name');
      $('#rName').focus();
      return;
    }
    const items = draft.items
      .map(it => ({
        name: it.name.trim(),
        sets: String(Math.min(10, Math.max(1, parseInt(it.sets) || 3))),
        reps: it.reps,
        rest: it.rest,
        load: it.load,
      }))
      .filter(it => it.name);
    if (!items.length) return toast('Add at least one exercise');
    const r = { id: draft.id, name, notes: (draft.notes || '').trim(), items };
    const i = S.routines.findIndex(x => x.id === r.id);
    if (i >= 0) S.routines[i] = r;
    else S.routines.push(r);
    save();
    draft = null;
    toast('Workout saved');
    go('#my');
  });
  const d = $('#rDel');
  if (d)
    d.addEventListener('click', () =>
      confirmTap(d, 'Tap again to delete', () => {
        S.routines = S.routines.filter(x => x.id !== id);
        S.runs = S.runs.filter(x => x.rid !== id);
        save();
        draft = null;
        toast('Workout deleted');
        go('#my');
      }),
    );
}

/* ---------- run a workout ---------- */
function pruneRuns() {
  S.runs = S.runs.filter(
    r =>
      r.done ||
      r.date === today() ||
      (S.logs['u-' + r.id] && Object.keys(S.logs['u-' + r.id]).some(k => !k.startsWith('_'))),
  );
}
function currentRun(rid) {
  pruneRuns();
  // today's unfinished run, or a new one
  let run = S.runs.find(x => x.rid === rid && x.date === today() && !x.done);
  if (!run) {
    run = { id: uid(), rid, date: today(), ts: Date.now(), done: false };
    S.runs.push(run);
    save();
  }
  return run;
}
function viewMyRun(rid) {
  const r = routineById(rid);
  if (!r) return viewMy();
  const run = currentRun(rid),
    sid = 'u-' + run.id;
  const ctx = { missing: new Set(), wi: 0, lift: null };
  const blocks = r.items
    .map((it, i) => {
      const id = String.fromCharCode(65 + (i % 26));
      return `<section class="blk"><div class="blk-h"><span class="blk-id">${id}</span><h3>${esc(it.name)}</h3></div>
      <div class="meta"><span class="pill">${esc(it.sets)} sets</span>${it.rest ? `<span class="pill">Rest ${esc(it.rest)}</span>` : ''}</div>
      ${exItem(sid, id, { name: it.name, reps: it.reps, rpe: '', load: it.load, kindLoad: it.load || customKindLoad(it.name) }, it.sets, ctx, true, it.rest)}</section>`;
    })
    .join('');
  const past = runsOf(rid)
    .filter(x => x.done)
    .slice(0, 5);
  return `<button class="back" data-back="#my">← My Workouts</button>
    <header class="s-head"><div class="eyebrow">My Workout · ${fmtDate(run.date)}</div><h1>${esc(r.name)}</h1>
    ${r.notes ? `<p class="obj">${inline(r.notes)}</p>` : ''}
    <div class="row wrap6"><button class="pill tgl" id="awake" aria-pressed="${!!S.settings.keepAwake}">Screen stays on: ${S.settings.keepAwake ? 'On' : 'Off'}</button>
    <button class="pill tgl" id="autorest" aria-pressed="${!!S.settings.autoRest}">Auto rest timer: ${S.settings.autoRest ? 'On' : 'Off'}</button><a class="pill tgl nodeco" href="#my/edit/${esc(rid)}">Edit workout</a></div></header>
    ${ctx.missing.size ? `<p class="hint">${missingText(ctx.missing)} <a href="#progress">Add numbers</a></p>` : ''}
    <div class="blocks">${blocks}</div>
    <section class="blk mt10"><h3>Notes</h3><textarea class="notes" id="runNotes" placeholder="How did it go?">${esc(run.notes || '')}</textarea></section>
    <div class="complete-bar"><button class="btn ok wide" id="runDone">✓ Finish workout</button></div>
    ${past.length ? `<div class="sec-h"><h2>History</h2></div><div class="list">${past.map(x => `<div class="hrow"><div class="t">${fmtDate(x.date)}<span>${esc(runSummary(x))}</span></div></div>`).join('')}</div>` : ''}`;
}
// A blank load box on your own workout means "no note", not "bodyweight".
// Only moves the library tags as bodyweight-only skip the weight box.
function customKindLoad(name) {
  const i = exIndex(name),
    e = i != null && TY.exercises[i],
    eq = (e && e.eq) || [];
  return eq.length && eq.every(q => q === 'Bodyweight' || q === 'Pull-Up Bar')
    ? 'bodyweight'
    : 'your choice';
}
function runSummary(run) {
  const o = S.logs['u-' + run.id];
  if (!o) return 'No sets logged';
  const sets = Object.entries(o)
    .filter(([k, a]) => !k.startsWith('_') && Array.isArray(a))
    .reduce((n, [, a]) => n + a.filter(x => x && (x.w || x.r || x.t || x.ok)).length, 0);
  return `${sets} sets logged${run.notes ? ' · ' + run.notes.slice(0, 60) : ''}`;
}
function wireRun(rid) {
  const v = $('#view');
  const run = currentRun(rid);
  if (S.settings.keepAwake) Awake.on('page');
  v.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tog !== undefined) {
      const w = v.querySelector(`.logwrap[data-for="${CSS.escape(b.dataset.tog)}"]`);
      w.hidden = !w.hidden;
      b.setAttribute('aria-expanded', !w.hidden);
    } else if (b.dataset.ex !== undefined) showExercise(+b.dataset.ex);
    else if (b.dataset.hold !== undefined) holdTimer(b);
    else if (b.dataset.f === 'ok') checkSet(b);
    else if (b.id === 'awake') {
      S.settings.keepAwake = !S.settings.keepAwake;
      save();
      S.settings.keepAwake ? Awake.on('page') : Awake.off('page');
      render();
    } else if (b.id === 'autorest') {
      S.settings.autoRest = !S.settings.autoRest;
      save();
      render();
    } else if (b.id === 'runDone') {
      run.done = true;
      save();
      Rest.stop(true);
      Sfx.triad();
      Haptic.win();
      toast('Workout logged');
      go('#my');
    }
  });
  v.addEventListener('change', e => {
    if (e.target.closest('.set')) storeSet(e.target.closest('.set'));
  });
  v.addEventListener('input', e => {
    if (e.target.closest('.set')) storeSet(e.target.closest('.set'), true);
    if (e.target.id === 'runNotes') {
      run.notes = e.target.value;
      save();
    }
  });
}
