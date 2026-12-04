/* FMF Program · My Workouts: build your own workouts from the exercise library, then run them with the same logger and rest timer. */
'use strict';

const blankItem = () => ({ name: '', sets: '3', reps: '8', rest: '90 s', load: '' });
let draft = null;   // the workout being edited

function routineById(id) { return S.routines.find(r => r.id === id); }
function runsOf(rid) { return S.runs.filter(r => r.rid === rid).sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts); }

function viewMy(mode, id) {
  if (mode === 'edit') return viewMyEdit(id);
  if (mode === 'run') return viewMyRun(id);
  const list = S.routines;
  return `<button class="back" data-back="#more">← More</button>
    <div class="cyc-head"><div class="row"><h2>My Workouts</h2><span class="spacer"></span><a class="btn small primary" href="#my/edit/new">+ New workout</a></div>
    <p>Build your own sessions from the book's exercises. Use them on rest weeks, between programs, or when you need something the program doesn't have.</p></div>
    <div class="list" style="margin-top:12px">${list.map(r => {
      const runs = runsOf(r.id), last = runs.find(x => x.done);
      return `<div class="li"><a class="t" href="#my/run/${esc(r.id)}" style="text-decoration:none;color:inherit"><b>${esc(r.name)}</b><span>${r.items.length} exercise${r.items.length === 1 ? '' : 's'}${last ? ` · last done ${fmtDate(last.date)}` : ''}${runs.filter(x => x.done).length ? ` · ${runs.filter(x => x.done).length}× done` : ''}</span></a>
        <a class="btn small" href="#my/edit/${esc(r.id)}">Edit</a><a class="btn small primary" href="#my/run/${esc(r.id)}">Start</a></div>`;
    }).join('') || `<div class="card"><p style="margin:0 0 10px">No workouts yet. Tap <b>+ New workout</b>, name it, and add exercises from the library. Sets, reps, and rest are up to you.</p><a class="btn primary wide" href="#my/edit/new">Build my first workout</a></div>`}</div>`;
}
AFTER.my = (mode, id) => {
  const v = $('#view');
  v.addEventListener('click', e => { const bk = e.target.closest('[data-back]'); if (bk) go(bk.dataset.back); });
  if (mode === 'edit') wireEditor(id);
  if (mode === 'run') wireRun(id);
};

/* ---------- editor ---------- */
function viewMyEdit(id) {
  const existing = id !== 'new' && routineById(id);
  if (!draft || draft._for !== id) draft = existing ? JSON.parse(JSON.stringify(existing)) : { id: uid(), name: '', notes: '', items: [blankItem()] };
  draft._for = id;
  const names = Object.keys(TY.exmap).sort();
  return `<button class="back" data-back="#my">← My Workouts</button>
  <div class="cyc-head"><h2>${existing ? 'Edit Workout' : 'New Workout'}</h2></div>
  <form class="stack" id="rForm" autocomplete="off" style="margin-top:10px">
    <label class="f">Name<input id="rName" value="${esc(draft.name)}" placeholder="Upper Body Pump" maxlength="60"></label>
    <label class="f">Notes (optional)<textarea id="rNotes" class="notes" placeholder="Warm up with the Upper Flow first.">${esc(draft.notes || '')}</textarea></label>
    <datalist id="exNames">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <div class="stack" id="rItems">${draft.items.map((it, i) => itemCard(it, i, draft.items.length)).join('')}</div>
    <button type="button" class="btn wide" id="rAdd">+ Add exercise</button>
    <div class="row"><button class="btn primary" style="flex:1">Save workout</button></div>
    ${existing ? `<button type="button" class="btn ghost" id="rDel" style="color:var(--bad)">Delete this workout</button>` : ''}
  </form>`;
}
function itemCard(it, i, n) {
  return `<div class="card stack ritem" data-i="${i}">
    <div class="row"><span class="blk-id">${String.fromCharCode(65 + (i % 26))}</span><b style="flex:1">Exercise ${i + 1}</b>
      <button type="button" class="btn small" data-mv="-1" ${i === 0 ? 'disabled' : ''} aria-label="Move up">↑</button>
      <button type="button" class="btn small" data-mv="1" ${i === n - 1 ? 'disabled' : ''} aria-label="Move down">↓</button>
      <button type="button" class="btn small" data-rm aria-label="Remove exercise">✕</button></div>
    <label class="f">Exercise<input list="exNames" data-k="name" value="${esc(it.name)}" placeholder="Start typing, e.g. Back Squat"></label>
    <div class="grid3"><label class="f">Sets<input type="number" min="1" max="10" inputmode="numeric" data-k="sets" value="${esc(it.sets)}"></label>
      <label class="f">Reps<input data-k="reps" value="${esc(it.reps)}" placeholder="8 or 30 s"></label>
      <label class="f">Rest<input data-k="rest" value="${esc(it.rest)}" placeholder="90 s"></label></div>
    <label class="f">Load or note (optional)<input data-k="load" value="${esc(it.load)}" placeholder="75% of 1RM, RPE 8, 20 lb vest"></label>
  </div>`;
}
function wireEditor(id) {
  const redraw = () => { $('#rItems').innerHTML = draft.items.map((it, i) => itemCard(it, i, draft.items.length)).join(''); };
  $('#rName').addEventListener('input', e => draft.name = e.target.value);
  $('#rNotes').addEventListener('input', e => draft.notes = e.target.value);
  $('#rItems').addEventListener('input', e => { const c = e.target.closest('.ritem'), k = e.target.dataset.k; if (c && k) draft.items[+c.dataset.i][k] = e.target.value; });
  $('#rItems').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const i = +b.closest('.ritem').dataset.i;
    if (b.dataset.mv) { const j = i + +b.dataset.mv; [draft.items[i], draft.items[j]] = [draft.items[j], draft.items[i]]; redraw(); }
    if (b.dataset.rm !== undefined) { draft.items.splice(i, 1); if (!draft.items.length) draft.items.push(blankItem()); redraw(); }
  });
  $('#rAdd').addEventListener('click', () => { draft.items.push(blankItem()); redraw(); const last = $$('#rItems .ritem input[data-k=name]').pop(); last && last.focus(); });
  $('#rForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = draft.name.trim(); if (!name) { toast('Give the workout a name'); $('#rName').focus(); return; }
    const items = draft.items.map(it => ({ ...it, name: it.name.trim(), sets: String(Math.min(10, Math.max(1, parseInt(it.sets) || 3))) })).filter(it => it.name);
    if (!items.length) return toast('Add at least one exercise');
    const r = { id: draft.id, name, notes: (draft.notes || '').trim(), items };
    const i = S.routines.findIndex(x => x.id === r.id); if (i >= 0) S.routines[i] = r; else S.routines.push(r);
    save(); draft = null; toast('Workout saved'); go('#my');
  });
  const d = $('#rDel'); if (d) d.addEventListener('click', () => confirmTap(d, 'Tap again to delete', () => { S.routines = S.routines.filter(x => x.id !== id); S.runs = S.runs.filter(x => x.rid !== id); save(); draft = null; toast('Workout deleted'); go('#my'); }));
}

/* ---------- run a workout ---------- */
function pruneRuns() { S.runs = S.runs.filter(r => r.done || r.date === today() || (S.logs['u-' + r.id] && Object.keys(S.logs['u-' + r.id]).some(k => !k.startsWith('_')))); }
function currentRun(rid) {
  pruneRuns();
  // today's unfinished run, or a new one
  let run = S.runs.find(x => x.rid === rid && x.date === today() && !x.done);
  if (!run) { run = { id: uid(), rid, date: today(), ts: Date.now(), done: false }; S.runs.push(run); save(); }
  return run;
}
function viewMyRun(rid) {
  const r = routineById(rid); if (!r) return viewMy();
  const run = currentRun(rid), sid = 'u-' + run.id;
  const ctx = { missing: new Set(), wi: 0, lift: null };
  const blocks = r.items.map((it, i) => {
    const id = String.fromCharCode(65 + (i % 26));
    return `<section class="blk"><div class="blk-h"><span class="blk-id">${id}</span><h3>${esc(it.name)}</h3></div>
      <div class="meta"><span class="pill">${esc(it.sets)} sets</span>${it.rest ? `<span class="pill">Rest ${esc(it.rest)}</span>` : ''}</div>
      ${exItem(sid, id, { name: it.name, reps: it.reps, rpe: '', load: it.load, kindLoad: it.load || customKindLoad(it.name) }, it.sets, ctx, true, it.rest)}</section>`;
  }).join('');
  const past = runsOf(rid).filter(x => x.done).slice(0, 5);
  return `<button class="back" data-back="#my">← My Workouts</button>
    <header class="s-head" style="--c:var(--accent)"><div class="eyebrow">My Workout · ${fmtDate(run.date)}</div><h1>${esc(r.name)}</h1>
    ${r.notes ? `<p class="obj">${inline(r.notes)}</p>` : ''}
    <div class="row" style="flex-wrap:wrap;gap:6px"><button class="pill tgl" id="awake" aria-pressed="${!!S.settings.keepAwake}">Screen stays on: ${S.settings.keepAwake ? 'On' : 'Off'}</button>
    <button class="pill tgl" id="autorest" aria-pressed="${!!S.settings.autoRest}">Auto rest timer: ${S.settings.autoRest ? 'On' : 'Off'}</button><a class="pill tgl" href="#my/edit/${esc(rid)}" style="text-decoration:none">Edit workout</a></div></header>
    ${ctx.missing.size ? `<p class="hint">${missingText(ctx.missing)} <a href="#tests">Add numbers</a></p>` : ''}
    <div class="blocks">${blocks}</div>
    <section class="blk" style="margin-top:10px"><h3>Notes</h3><textarea class="notes" id="runNotes" placeholder="How did it go?">${esc(run.notes || '')}</textarea></section>
    <div class="complete-bar"><button class="btn ok wide" id="runDone">✓ Finish workout</button></div>
    ${past.length ? `<div class="sec-h"><h2>History</h2></div><div class="list">${past.map(x => `<div class="hrow"><div class="t">${fmtDate(x.date)}<span>${esc(runSummary(x))}</span></div></div>`).join('')}</div>` : ''}`;
}
// A blank load box on your own workout means "no note", not "bodyweight".
// Only moves the library tags as bodyweight-only skip the weight box.
function customKindLoad(name) {
  const i = TY.exmap[name], e = i != null && TY.exercises[i], eq = (e && e.eq) || [];
  return eq.length && eq.every(q => q === 'Bodyweight' || q === 'Pull-Up Bar') ? 'bodyweight' : 'your choice';
}
function runSummary(run) {
  const o = S.logs['u-' + run.id]; if (!o) return 'No sets logged';
  const sets = Object.entries(o).filter(([k, a]) => !k.startsWith('_') && Array.isArray(a)).reduce((n, [, a]) => n + a.filter(x => x && (x.w || x.r || x.t || x.ok)).length, 0);
  return `${sets} sets logged${run.notes ? ' · ' + run.notes.slice(0, 60) : ''}`;
}
function wireRun(rid) {
  const v = $('#view'); const run = currentRun(rid);
  if (S.settings.keepAwake) Awake.on();
  v.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tog !== undefined) { const w = v.querySelector(`.logwrap[data-for="${CSS.escape(b.dataset.tog)}"]`); w.hidden = !w.hidden; b.setAttribute('aria-expanded', !w.hidden); }
    else if (b.dataset.ex !== undefined) showExercise(+b.dataset.ex);
    else if (b.dataset.hold !== undefined) holdTimer(b);
    else if (b.dataset.f === 'ok') checkSet(b);
    else if (b.id === 'awake') { S.settings.keepAwake = !S.settings.keepAwake; save(); S.settings.keepAwake ? Awake.on() : Awake.off(); render(); }
    else if (b.id === 'autorest') { S.settings.autoRest = !S.settings.autoRest; save(); render(); }
    else if (b.id === 'runDone') { run.done = true; save(); Rest.stop(true); toast('Workout logged'); go('#my'); }
  });
  v.addEventListener('input', e => { if (e.target.closest('.set')) storeSet(e.target.closest('.set')); if (e.target.id === 'runNotes') { run.notes = e.target.value; save(); } });
}
