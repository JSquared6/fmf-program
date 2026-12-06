/* FMF Program · One session: blocks, set logging, completion, how-to sheets. */
'use strict';

/* ======================= SESSION ======================= */
// The book's exercise index, by name. Own keys only: a custom exercise called "toString" isn't a book exercise.
const exIndex = name => own(TY.exmap, name) ? TY.exmap[name] : pickIndex(name);
// Any exercise by its book title. Where a title repeats, the fuller write-up wins.
let _exTitles = null;
function exTitleIndex(name) {
  if (!_exTitles) { _exTitles = new Map(); TY.exercises.forEach((e, i) => { const j = _exTitles.get(e.title); if (j == null || TY.exercises[j].md.length < e.md.length) _exTitles.set(e.title, i); }); }
  const i = _exTitles.get(name); return i == null ? null : i;
}
function exLink(name) { const i = exIndex(name); return i == null ? `<span class="n">${esc(name)}</span>` : `<button class="ex-link" data-ex="${i}">${esc(name)}</button>`; }
// What each movement logs. Holds log time, bodyweight moves log reps, loaded lifts log weight and reps,
// loaded carries log weight, sprints and shuttles log time, and rounds or complexes are just checked off.
const KIND_FIELDS = { wr: ['w', 'r'], r: ['r'], t: ['t'], wt: ['w', 't'], w: ['w'], done: [] };
const KIND_NOTE = { t: 'Log the time you held or finished', wt: 'Log the weight and the time', w: 'Log the weight you carried', done: 'Check off each round', r: '', wr: '' };
function logKind(ex) {
  const name = String(ex.name || ''), reps = String(ex.reps || '').toLowerCase(), load = String(ex.kindLoad || ex.load || '').toLowerCase();
  const bw = !load || /^bodyweight|^no added|^none/.test(load);
  const weighted = !bw && /\d|bell|sandbag|dumbbell|kettlebell|barbell|plate|vest|bag|pack|bar\b|choice|rpe|heavier|lighter/.test(load);
  if (/for time/i.test(name) || /^\d+ total\b/.test(reps)) return weighted && !/combine bracket|sandbag/.test(load) ? 'wt' : 't';
  if (/^\d+(?:\.\d+)?(?:[–-]\d+)?\s*(?:s|sec|seconds|min)\b|^\d+:\d{2}|s of continuous|\d+ s each|, then \d+ s/.test(reps)) return weighted ? 'wt' : 't';
  if (/\d+\s*(?:yd|m)\b|suicide|trips|lengths|\d+ ?(?:mile|miles)\b/.test(reps)) return weighted ? 'w' : 't';
  if (/\bvest\b/.test(load)) return 'wr';   // bodyweight, or a vest once you're strong enough
  if (/round(?! up)|squats, \d+ lunges|\bcomplex\b/.test(reps) || /leg blaster|complex/i.test(name)) return weighted ? 'w' : 'done';
  if (bw || /combine pull-up max|push-up score|sit-up score|test max/.test(load + ' ' + reps)) return 'r';
  if (/combine (?:push press|deadlift) reps/.test(reps)) return 'r';   // the bracket load is fixed; reps are the score
  return 'wr';
}
function setRows(sid, key, name, n, reps, loads, rest, kind) {
  kind = kind || 'wr'; const F = KIND_FIELDS[kind];
  const L = (S.logs[sid] && S.logs[sid][key]) || [];
  const prev = lastTime(name, sid);
  let h = prev ? `<div class="last">Last time (${fmtDate(prev.date)}): ${prev.sets.filter(Boolean).map(x => `${x.w ? showW(x.w) + '×' : ''}${esc(x.r || (x.t ? '' : '?'))}${x.t ? (x.r ? ' · ' : '') + mmss(x.t) : ''}`).join(', ')}</div>` : '';
  for (let k = 0; k < n; k++) {
    const x = L[k] || {}, pv = prev && (prev.sets[k] || prev.sets[prev.sets.length - 1]);
    const tr = String(reps[k] ?? reps[0] ?? '').replace(/ reps?$/, '');
    const tl = loads ? trimN(roundLoad(loads[k] ?? loads[0])) : (pv && pv.w ? showW(pv.w) : '');
    const rr = /^\d+$/.test(tr) ? tr : (pv && pv.r ? pv.r : '');
    const tt = timeTarget(tr) || (pv && pv.t ? mmss(pv.t) : '');
    const cells = {
      w: `<input type="number" min="0" step="any" inputmode="decimal" placeholder="${esc(tl || U())}" data-ph="${esc(tl)}" value="${esc(showW(x.w ?? ''))}" data-f="w" aria-label="Set ${k + 1} weight in ${isKg() ? 'kilograms' : 'pounds'}">`,
      r: `<input type="number" min="0" step="1" inputmode="numeric" placeholder="${esc(rr || 'reps')}" data-ph="${esc(rr)}" value="${esc(x.r ?? '')}" data-f="r" aria-label="Set ${k + 1} reps">`,
      t: `<input type="text" inputmode="numeric" placeholder="${esc(tt || 'm:ss')}" data-ph="${esc(tt)}" value="${esc(x.t ? mmss(x.t) : '')}" data-f="t" aria-label="Set ${k + 1} time, minutes and seconds" autocomplete="off">`,
    };
    const hold = (kind === 't' || kind === 'wt') && timeTarget(tr) ? `<button class="hold-btn" data-hold="${k}" aria-label="Start a ${tt} timer for set ${k + 1}">⏱</button>` : '';
    h += `<div class="set ${hold ? 'has-hold' : ''}" data-k="${k}"><span class="sn">${k + 1}</span>${F.map(f => cells[f]).join('') || `<span class="set-done">${esc(tr || 'Round')}</span>`}${hold}<button class="chk ${x.ok ? 'on' : ''}" data-f="ok" aria-label="Set ${k + 1} done" aria-pressed="${!!x.ok}">✓</button></div>`;
  }
  const lab = { w: U(), r: 'reps', t: 'time' }, cols = F.length || 1, hasHold = (kind === 't' || kind === 'wt') && timeTarget(String(reps[0] || '').replace(/ reps?$/, ''));
  return `<div class="sets k-${kind}" data-cols="${cols}" data-sid="${sid}" data-key="${esc(key)}" data-name="${esc(name)}" data-rest="${esc(rest || '')}" data-kind="${kind}">${KIND_NOTE[kind] ? `<div class="kind-note">${KIND_NOTE[kind]}</div>` : ''}<div class="set-h ${hasHold ? 'has-hold' : ''}"><span></span>${F.map(f => `<span>${lab[f]}</span>`).join('') || '<span>round</span>'}${hasHold ? '<span></span>' : ''}<span></span></div>${h}</div>`;
}
// The most recent other session or extra lift where this exercise was logged.
// "30 s each side" → 0:30, "2 min" → 2:00, "1:30" → 1:30. Anything else has no time target.
function timeTarget(reps) {
  const s = String(reps || '').toLowerCase(); let m;
  if ((m = s.match(/^(\d+):(\d{2})/))) return `${+m[1]}:${m[2]}`;
  if ((m = s.match(/^(\d+)(?:[–-]\d+)?\s*s\b/))) return mmss(+m[1]);
  if ((m = s.match(/^(\d+)(?:[–-]\d+)?\s*min/))) return mmss(+m[1] * 60);
  return '';
}
function lastTime(name, notSid) {
  let best = null;
  Object.entries(S.logs).forEach(([sid, o]) => {
    if (sid === notSid || !o._names) return;
    Object.entries(o._names).forEach(([key, n]) => {
      if (n !== name) return; const sets = (o[key] || []).filter(x => x && (x.w || x.r));
      if (sets.length && (!best || (o._date || '') > best.date)) best = { date: o._date || '', sets };
    });
  });
  S.extra.forEach(e => { if (e.name === name && Array.isArray(e.sets) && (!best || e.date > best.date)) best = { date: e.date, sets: e.sets.filter(Boolean) }; });
  return best;
}
function loadsFor(rule, ctx) {
  const m = String(rule || '').match(/^((?:\d+(?:\.\d+)?\s*\/\s*)*\d+(?:\.\d+)?)% of (1RM|Ladder Max)$/);
  if (!m || !ctx.lift) return null;
  let base = null;
  if (m[2] === '1RM') base = oneRM(ctx.lift);
  else if (+S.goals[ctx.lift]) base = r5(+S.goals[ctx.lift] * LADDER[Math.min(ctx.wi, 5)] / 100);
  return base ? m[1].split('/').map(x => r5(base * parseFloat(x) / 100)) : null;
}
function numList(s) { return String(s || '').split('/').map(x => x.trim()); }
function exItem(sid, key, ex, rounds, ctx, open, rest) {
  ctx.lift = liftOf(ex.name);
  const logged = S.logs[sid] && S.logs[sid][key] && S.logs[sid][key].some(x => x && (x.w || x.r || x.t || x.ok));
  const n = Math.min(10, parseInt(rounds) || 3);
  const reps = numList(ex.reps);
  // pre-fill weights from a computed load when the rule is a single % of 1RM
  const loads = loadsFor(ex.load, ctx);
  const sub = [ex.reps && `<b>${esc(ex.reps)}</b>`, ex.rpe && `RPE ${esc(ex.rpe)}`].filter(Boolean).join(' · ');
  const load = ex.load && ex.load !== 'bodyweight' ? `<div class="ex-sub">${annotate(ex.load, ctx)}</div>` : '';
  return `<div class="ex"><div class="ex-name">${exLink(ex.name)}<button class="logbtn ${logged ? 'has' : ''}" data-tog="${esc(key)}" aria-expanded="${open}">${logged ? 'Logged' : 'Log'}</button></div>
    <div class="ex-sub">${sub}</div>${load}
    <div class="logwrap" data-for="${esc(key)}" ${open ? '' : 'hidden'}>${setRows(sid, key, ex.name, n, reps, loads, rest, logKind(ex))}</div></div>`;
}
// On-Ramp and hand-written blocks: "Name · reps · load" lines become loggable when the name is a known exercise.
function lineItem(sid, key, line, ctx) {
  const parts = line.split(' · ');
  const name = parts[0].replace(/^\d+\.\s*/, '');
  if (parts.length > 1 && exIndex(name) != null) {
    return exItem(sid, key, { name, reps: parts[1], load: parts.slice(2).join(' · '), rpe: '' }, (parts[1].match(/^(\d+) ×/) || [])[1] || 3, ctx, false);
  }
  return null;
}
function blockHTML(sid, b, ctx) {
  const id = b.id || '';
  const tc = blockTimer(b);
  let h = `<section class="blk"><div class="blk-h"><span class="blk-id">${esc(id)}</span><h3>${b.type === 'exercise' || /Flow|Routine/.test(b.title) ? flowLink(b.title) : linkNames(esc(b.title))}</h3></div>${tc ? `<div class="blk-timer">${timerBtn(tc, `${b.title}`)}<span class="muted">${esc(cfgSummary(tc))}</span></div>` : ''}`;
  const meta = [];
  if (b.type === 'superset' || b.type === 'circuit') meta.push(`${b.type === 'superset' ? 'Superset' : 'Circuit'} · ${esc(b.rounds)} rounds`);
  if (b.sets) meta.push(`${esc(b.sets)} sets`);
  if (b.rest) meta.push(`Rest ${esc(b.rest)}`);
  if (b.rpe && b.type !== 'superset') meta.push(`RPE ${esc(b.rpe)}`);
  if (meta.length) h += `<div class="meta">${meta.map(x => `<span class="pill">${x}</span>`).join('')}</div>`;
  if (b.type === 'exercise') {
    ctx.lift = liftOf(b.title);
    const name = b.title.replace(/\s*\((Strength Ladder|Clock Sets|Combine Sets)[^)]*\)$/, '');
    const ex = { name, reps: b.reps, rpe: '', load: b.load };
    h += exItem(sid, id, ex, b.sets, ctx, true, b.rest);
    if (b.note) h += `<div class="ex-sub">${linkNames(annotate(b.note, ctx))}</div>`;
  } else if (b.exercises) {
    b.exercises.forEach((ex, k) => { h += exItem(sid, `${id}:${k}`, ex, b.rounds, ctx, false, k === b.exercises.length - 1 ? b.rest : ''); });
    if (b.note) h += `<div class="ex-sub">${linkNames(annotate(b.note, ctx))}</div>`;
  } else if (b.type === 'run') {
    const rows = [['Distance / time', b.distance_or_time], ['Pace', b.pace], ['Zone', b.zone], ['Indoors', b.indoors], ['Note', b.note]].filter(r => r[1]);
    h += `<ul class="lines">${rows.map(([k, v]) => `<li><b>${k}:</b> ${linkNames(annotate(v, ctx))}</li>`).join('')}</ul>`;
  }
  if (b.lines && b.lines.length) {
    let li = '', items = '';
    b.lines.forEach((l, k) => { const it = lineItem(sid, `${id}:L${k}`, l, ctx); if (it) items += it; else li += `<li>${linkNames(annotate(l, ctx))}</li>`; });
    if (li) h += `<ul class="lines">${li}</ul>`;
    h += items;
  }
  return h + '</section>';
}
/* ---------- flows: a flow's name opens it, like any exercise ---------- */
// data-flow="<index in TY.flows>" opens a full flow or the Weekend Routine; data-qflow="Hip" opens a Quick Flow.
const FLOW_RE = /^(Quick )?(Hip|Upper|Run) [Ff]low$|^Weekend Mobility Routine$/;
function flowAttr(name) {
  const m = name.match(FLOW_RE); if (!m) return '';
  if (m[1]) return `data-qflow="${m[2]}"`;
  const i = TY.flows.findIndex(f => f.title.startsWith(m[2] ? 'The ' + m[2] + ' Flow' : 'The Weekend Routine'));
  return i < 0 ? '' : `data-flow="${i}"`;
}
function flowLink(title) {
  const m = title.match(/(?:Quick )?(?:Hip|Upper|Run) Flow|Weekend Mobility Routine/), a = m && flowAttr(m[0]);
  return a ? `<button class="ex-link" ${a}>${esc(title)}</button>` : esc(title);
}
// The Quick Flows' three movements each, read once from the book: { Hip: ['90/90 Shin Box', …], … }, full names.
let _quick = null;
function quickMoves() {
  if (_quick) return _quick;
  _quick = {};
  const q = TY.flows.find(x => x.title === 'Quick Flows');
  if (q) for (const m of q.md.matchAll(/^\|\s*\*\*Quick (Hip|Upper|Run) Flow\*\*\s*\|\s*(.+?)\s*\|\s*$/gm)) {
    const f = TY.flows.find(x => x.title.startsWith('The ' + m[1] + ' Flow')), full = f ? [...f.md.matchAll(/^###\s+\d+\.\s+(.+)$/gm)].map(x => x[1].trim()) : [];
    _quick[m[1]] = m[2].split('·').map(x => x.trim().replace(/^this week's /i, '')).filter(Boolean).map(n => full.find(x => x === n || x.startsWith(n + ' ')) || n);
  }
  return _quick;
}
// Every known exercise or flow named in rendered text becomes a how-to link, as exercise rows are: "Then the Dumbbell
// Complex, 3 rounds", "100 Strict Pull-Ups", "Hip Flow". Text already inside a button is left alone. Names match as
// written in the book (Title Case, an optional plural "s"/"es"), longest first. No lookbehind: older iPhones lack it.
let _names = null;
function nameIndex() {
  if (_names) return _names;
  const idx = new Map();
  Object.keys(TY.exmap).forEach(n => idx.set(esc(n), TY.exmap[n]));
  pickCatalog().forEach(c => c.items.forEach(it => { if (it.i != null && !idx.has(esc(it.label))) idx.set(esc(it.label), it.i); }));
  ['Dip', 'Stride'].forEach(n => idx.delete(n));   // too common as plain words
  const alt = [...idx.keys()].sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return (_names = { idx, re: new RegExp(`(^|[^\\w-])((?:Quick )?(?:Hip|Upper|Run) [Ff]low|Weekend Mobility Routine|${alt.join('|')})((?:e?s)?)(?![\\w-])`, 'g') });
}
function linkNames(html) {
  const { idx, re } = nameIndex(); let depth = 0;
  return String(html).split(/(<[^>]*>)/).map(part => {
    if (part[0] === '<') { if (/^<button\b/i.test(part)) depth++; else if (/^<\/button>/i.test(part)) depth = Math.max(0, depth - 1); return part; }
    if (depth) return part;
    return part.replace(re, (m, pre, name, pl) => {
      const f = FLOW_RE.test(name);
      const a = f ? flowAttr(name) : idx.has(name) ? `data-ex="${idx.get(name)}"` : '';
      return a && !(f && pl) ? `${pre}<button class="ex-link" ${a}>${name}${pl}</button>` : m;
    });
  }).join('');
}
function viewSession(id) {
  const s = SESS[id]; if (!s) return viewTrain();
  const t = trackOf(s.track), d = s.day;
  const ctx = { missing: new Set(), wi: s.wi, lift: null };
  const seq = seqOf(id), pos = seq.indexOf(id);
  let body = d.blocks.map(b => blockHTML(id, b, ctx)).join('');
  const done = isDone(id);
  let h = `<button class="back" data-back>← ${esc(t.name)}</button>
    <header class="s-head" data-c="${t.color}"><div class="eyebrow">${esc(t.name)} · ${esc(s.week.label)} · Session ${s.n} of ${t.ids.length}</div>
    <h1>${esc(d.day)} · ${esc(d.session)}</h1>${d.objective ? `<p class="obj"><b>Objective:</b> ${linkNames(inline(d.objective))}</p>` : ''}
    ${done && burnLine(workoutBurn(id, S.done[id])) ? `<p class="burn-line">${esc(burnLine(workoutBurn(id, S.done[id])))}</p>` : ''}
    <div class="row wrap6">${done ? `<span class="pill bg-ok">✓ Completed ${fmtDate(S.done[id])}</span>` : ''}
    <button class="pill tgl" id="awake" aria-pressed="${!!S.settings.keepAwake}">Screen stays on: ${S.settings.keepAwake ? 'On' : 'Off'}</button>
    <button class="pill tgl" id="autorest" aria-pressed="${!!S.settings.autoRest}">Auto rest timer: ${S.settings.autoRest ? 'On' : 'Off'}</button>
    <button class="pill tgl" data-timer='${esc(JSON.stringify({ cfg: { mode: 'up', label: 'Stopwatch' }, label: 'Stopwatch' }))}'>⏱ Stopwatch</button></div></header>`;
  if (ctx.missing.size) h += `<p class="hint">Some loads below are written as rules. ${missingText(ctx.missing)} <a href="#progress">Add numbers</a></p>`;
  h += `<div class="blocks">${body}</div>`;
  h += `<section class="blk mt10"><h3>Cool-Down (2 min)</h3><label class="f">Notes<textarea class="notes" id="sNotes" placeholder="How did it go?">${esc(S.notes[id] || '')}</textarea></label></section>`;
  h += `<div class="complete-bar">${done
    ? `<div class="row"><button class="btn wide" id="undo">Reset this session</button>${seq[pos + 1] ? `<a class="btn primary" href="#s/${seq[pos + 1]}">Next →</a>` : ''}</div>`
    : `<button class="btn ok wide" id="complete">✓ Mark complete</button>`}</div>`;
  h += `<div class="s-nav">${seq[pos - 1] ? `<a class="btn ghost" href="#s/${seq[pos - 1]}">← Previous</a>` : '<span></span>'}${seq[pos + 1] ? `<a class="btn ghost" href="#s/${seq[pos + 1]}">Skip to next →</a>` : ''}</div>`;
  return h;
}
function missingText(m) {
  const w = [];
  if (m.has('1rm')) w.push('your 1RMs'); if (m.has('goal')) w.push('your Strength Ladder goals (G)'); if (m.has('two')) w.push('a 2-mile time');
  if (m.has('pull')) w.push('a pull-up max'); if (m.has('pt')) w.push('push-up and sit-up scores'); if (m.has('combine')) w.push('a Combine result');
  if (m.has('bw')) w.push('your bodyweight'); if (m.has('ruck')) w.push('a ruck test');
  return `Log ${w.join(', ').replace(/, ([^,]*)$/, ' and $1')} and the app works out your numbers.`;
}
AFTER.s = id => {
  const v = $('#view');
  if (S.settings.keepAwake) Awake.on('page');
  v.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.back !== undefined) { trainTrack = SESS[id].track; go('#train'); }
    else if (b.dataset.tog !== undefined) { const w = v.querySelector(`.logwrap[data-for="${CSS.escape(b.dataset.tog)}"]`); w.hidden = !w.hidden; b.setAttribute('aria-expanded', !w.hidden); }
    else if (b.dataset.ex !== undefined) showExercise(+b.dataset.ex);
    else if (b.dataset.flow !== undefined) showFlow(+b.dataset.flow);
    else if (b.dataset.qflow !== undefined) showQuickFlow(b.dataset.qflow);
    else if (b.dataset.hold !== undefined) holdTimer(b);
    else if (b.dataset.f === 'ok') checkSet(b);
    else if (b.id === 'complete') { S.done[id] = today(); save(); Rest.stop(true); Sfx.triad(); Haptic.win(); celebrate(id); }
    else if (b.id === 'undo') confirmTap(b, 'Tap again to reset', () => { delete S.done[id]; save(); render(); toast('Session reset'); });
    else if (b.id === 'awake') { S.settings.keepAwake = !S.settings.keepAwake; save(); if (S.settings.keepAwake) Awake.on('page').then(ok => { if (!ok && !Awake.supported()) toast('This phone can\'t hold the screen on from a web app. Set Auto-Lock to Never while you train.'); }); else Awake.off('page'); b.setAttribute('aria-pressed', S.settings.keepAwake); b.textContent = `Screen stays on: ${S.settings.keepAwake ? 'On' : 'Off'}`; }
    else if (b.id === 'autorest') { S.settings.autoRest = !S.settings.autoRest; save(); b.setAttribute('aria-pressed', S.settings.autoRest); b.textContent = `Auto rest timer: ${S.settings.autoRest ? 'On' : 'Off'}`; }
  });
  v.addEventListener('focusin', keepInView);
  v.addEventListener('input', e => { if (e.target.closest('.set')) storeSet(e.target.closest('.set')); if (e.target.id === 'sNotes') { S.notes[id] = e.target.value; save(); } });
};
// One tap: check the set. Empty boxes take the suggested numbers, then the rest timer starts.
function checkSet(b) {
  const row = b.closest('.set'), on = !b.classList.contains('on');
  if (on) row.querySelectorAll('[data-f=w],[data-f=r],[data-f=t]').forEach(i => { if (!i.value && i.dataset.ph && /^\d+([.:]\d+)?$/.test(i.dataset.ph)) i.value = i.dataset.ph; });
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  Sfx.click(); Haptic.tap();
  storeSet(row);
  const box = row.closest('.sets'), me = `${box.dataset.sid}|${box.dataset.key}|${row.dataset.k}`;
  if (on && S.settings.autoRest && box.dataset.rest) { Rest.start(Rest.parse(box.dataset.rest), box.dataset.name); if (S.timer) Rest.by = { set: me, end: S.timer.end }; }
  // a double tap (or a mis-tap) unchecks the set: the rest it started goes too, unless the rest was adjusted since
  else if (!on && Rest.by && Rest.by.set === me && S.timer && S.timer.end === Rest.by.end) Rest.stop(true);
}
function storeSet(row) {
  const box = row.closest('.sets'), sid = box.dataset.sid, key = box.dataset.key, k = +row.dataset.k;
  const get = f => row.querySelector(`[data-f=${f}]`);
  const val = f => (get(f) ? get(f).value.trim() : '');
  let w = val('w'), r = val('r'), tv = val('t'), t = tv ? parseTime(tv, true) : '';
  if (w && (isNaN(+w) || !inRange(+fromW(w), 'weight'))) { if (get('w')) get('w').value = ''; w = ''; toast(`Weight must be 0–${showW(2000)} ${U()}`); }
  if (r && (isNaN(+r) || !inRange(+r, 'reps'))) { if (get('r')) get('r').value = ''; r = ''; toast('Reps must be 0–1000'); }
  if (r) r = String(Math.round(+r) || 0);   // reps are whole numbers: "8.0", "0x8" or "1e1" never land in the log as typed
  if (tv && (t == null || isNaN(t) || !inRange(t, 'time'))) t = '';   // half-typed times wait until they read like 0:45
  S.logs[sid] = S.logs[sid] || {}; S.logs[sid]._names = S.logs[sid]._names || {}; S.logs[sid]._date = S.logs[sid]._date || today();
  S.logs[sid]._names[key] = box.dataset.name;
  if (w || r || t) askPersist();   // the first real set: a good moment to ask the browser to keep the data
  const arr = S.logs[sid][key] = S.logs[sid][key] || [];
  for (let i = 0; i < k; i++) if (!arr[i]) arr[i] = {};   // no gaps when set 3 is logged before set 2
  const ok = row.querySelector('.chk').classList.contains('on');
  const before = arr[k] || {};
  arr[k] = { w: fromW(w), r, t, ok, at: ok ? (before.at || Date.now()) : '' };
  const btn = document.querySelector(`.logbtn[data-tog="${CSS.escape(key)}"]`); if (btn && (w || r || t || ok)) { btn.classList.add('has'); btn.textContent = 'Logged'; }
  save();
  // only announce a PR when the set is checked off, so typing doesn't fire alerts on every keystroke
  if (ok && (!before.ok || before.w !== arr[k].w || before.r !== r)) { const pr = checkPR(box.dataset.name, +arr[k].w, +r, sid, key, k); if (pr) { toast(pr); row.classList.add('pr'); Sfx.triad(); Haptic.win(); } }
}
function celebrate(id) {
  const seq = seqOf(id), nx = seq[seq.indexOf(id) + 1];
  const t = trackOf(SESS[id].track), left = t.ids.filter(x => !isDone(x)).length;
  const bl = burnLine(workoutBurn(id, S.done[id]));
  sheet(`<div class="sheet-h"><h2>Session done</h2></div>
    ${bl ? `<p class="burn-line">${esc(bl)}</p>` : ''}
    <p>${left ? `${left} left in ${esc(t.name)}.` : `That's the last session of ${esc(t.name)}. Nice work.`}</p>
    ${nx ? `<a class="btn primary wide" href="#s/${nx}" data-close>Next session: ${esc(SESS[nx].day.session)}</a>` : ''}
    <a class="btn wide" href="#train" data-close>Back to the program</a>`);
}
/* ======================= EXERCISE / FLOW SHEETS ======================= */
function sheet(html) {
  const d = $('#sheet'); $('#sheetBody').innerHTML = html; paint($('#sheetBody'));
  if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } }
  $('#sheetBody').scrollTop = 0;
}
function closeSheet() { const d = $('#sheet'); if (d.open) d.close(); }
$('#sheet').addEventListener('click', e => {
  if (e.target.id === 'sheet') return closeSheet();
  const c = e.target.closest('[data-close]'); if (c) { closeSheet(); }
  const x = e.target.closest('[data-ex]'); if (x) showExercise(+x.dataset.ex);
  const pg = e.target.closest('[data-prog]'); if (pg) showProgress(pg.dataset.prog);
  const fl = e.target.closest('[data-flow]'); if (fl) showFlow(+fl.dataset.flow);
  const qf = e.target.closest('[data-qflow]'); if (qf) showQuickFlow(qf.dataset.qflow);
});
function showExercise(i) {
  const e = TY.exercises[i];
  sheet(`<div class="sheet-h"><h2>${esc(e.title)}</h2><button class="btn small" data-close>Close</button></div>
    ${e.mus && e.mus.length ? `<div class="eyebrow">${esc(e.mus.join(', '))}</div>` : ''}
    ${hasHistory(e.title) ? `<button class="btn small" data-prog="${esc(e.title)}">See my progress</button>` : ''}${md(e.md)}`);
}
function showFlow(i) {
  const f = TY.flows[i];
  // the Weekend Routine names the three flows: each opens its own movements
  const body = /^The Weekend Routine/.test(f.title) ? linkNames(md(f.md)) : md(f.md);
  sheet(`<div class="sheet-h"><h2>${esc(f.title)}</h2><button class="btn small" data-close>Close</button></div>${body}`);
}
function showQuickFlow(k) {
  const f = TY.flows.find(x => x.title.startsWith('The ' + k + ' Flow')), names = own(quickMoves(), k) ? quickMoves()[k] : [];
  if (!f || !names.length) return;
  const parts = f.md.split(/^(?=### )/m).filter(p => names.some(n => p.replace(/^###\s+\d+\.\s+/, '').startsWith(n)));
  sheet(`<div class="sheet-h"><h2>Quick ${esc(k)} Flow</h2><button class="btn small" data-close>Close</button></div>
    <p class="m0">The ${names.length} movements that matter most for the day, one round. Same reps and holds as the full ${esc(k)} Flow.</p>
    ${md(parts.map((p, n) => p.replace(/^###\s+\d+\./, `### ${n + 1}.`)).join('\n'))}`);
}

// When the number pad opens, scroll the active set row to the middle of what's left of the screen.
function keepInView(e) {
  if (!e.target.matches('input, textarea')) return;
  document.body.classList.add('typing');
  const el = e.target.closest('.set') || e.target;
  setTimeout(() => { try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) { el.scrollIntoView(); } }, 300);
}
document.addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement || !document.activeElement.matches('input, textarea, select')) document.body.classList.remove('typing'); }, 50));

// The ⏱ on a timed set: counts down the target (both sides when the work says "each side"), then fills in that set.
function holdTimer(b) {
  const box = b.closest('.sets'), k = +b.dataset.hold, row = b.closest('.set');
  const ph = (row.querySelector('[data-f=t]') || {}).dataset?.ph || '';
  const secs = parseTime(ph, true); if (!secs) return;
  const each = /each side|each leg|each hand/i.test(box.closest('.ex')?.querySelector('.ex-sub')?.textContent || '');
  const cfg = each ? { mode: 'int', work: secs, rest: 5, rounds: 2, label: `${mmss(secs)} each side` } : { mode: 'down', secs, label: `${mmss(secs)} hold` };
  Clock.start(cfg, `${box.dataset.name} · set ${k + 1}`, { sid: box.dataset.sid, key: box.dataset.key, k, name: box.dataset.name });
  Clock.play();
}
