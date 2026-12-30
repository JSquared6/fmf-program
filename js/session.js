/* FMF Program · One session: the strip, folding blocks, set logging, the finish summary, how-to sheets. */
'use strict';

/* ======================= SESSION ======================= */
// The book's exercise index, by name. Own keys only: a custom exercise called "toString" isn't a book exercise.
const exIndex = name => own(TY.exmap, name) ? TY.exmap[name] : pickIndex(name) ?? (/Ground Start/.test(name) ? exIndex(proneStart(name)) : null);   // a workout saved before v1.9.2
// Any exercise by its book title. Where a title repeats, the fuller write-up wins.
let _exTitles = null;
function exTitleIndex(name) {
  if (!_exTitles) { _exTitles = new Map(); TY.exercises.forEach((e, i) => { const j = _exTitles.get(e.title); if (j == null || TY.exercises[j].md.length < e.md.length) _exTitles.set(e.title, i); }); }
  const i = _exTitles.get(name); return i == null ? null : i;
}
function exLink(name) { const i = exIndex(name); return i == null ? `<span class="n">${esc(name)}</span>` : `<button class="ex-link" data-ex="${i}">${esc(name)}</button>`; }
// What each movement logs (v1.9.2): only what Progress tracks. Everything else is one ✓ per set (kind 'done').
//   loaded lifts: weight and reps (Lift PRs)            pull-ups, push-ups, sit-ups, Combine sets: reps
//   plank, for-time work, runs of 400m and up: time     farmer carry: weight (the Combine carry)
// moveKind() reads what a set is made of; logKind() keeps the boxes only when the result is worth tracking.
const KIND_FIELDS = { wr: ['w', 'r'], r: ['r'], t: ['t'], wt: ['w', 't'], w: ['w'], done: [] };
const KIND_NOTE = { t: 'Log the time you held or finished', wt: 'Log the weight and the time', w: 'Log the weight you carried', done: '', r: '', wr: '' };
const REPS_TRACKED = /\b(?:pull|chin|push|sit)-ups?\b/i;   // the 2-minute tests and the pull-up max
const NO_LOAD_TO_TRACK = /\b(?:jump|throw|slam|halo|band(?:ed)?|pull-apart|ab rollout|sprint|shuttle|burpee|leg blaster|complex|plate arc)\b/i;
function logKind(ex) {
  if (ex.test) return 'r';   // On-Ramp's four tests: the result sets the reps of the weeks after it
  const kind = moveKind(ex), name = String(ex.name || ''), reps = String(ex.reps || '').toLowerCase(), load = String(ex.load || '').toLowerCase();
  if (kind === 'done' || /\b(?:sprint|shuttle|strides?)\b/i.test(name)) return 'done';
  if (/for time/i.test(name)) return 't';
  if (/^plank$/i.test(name)) return kind === 'wt' ? 'wt' : 't';
  if (/\bsandbag\b/i.test(name)) return 'done';
  if (/\brun\b|\bintervals?\b|\brepeats\b|\bjog\b/i.test(name)) {
    const d = /^(?:\d+ × )?(\d+)\s*(m|yd)\b/.exec(reps);   // a short leg inside a circuit is only checked off
    return kind === 'r' || (d && +d[1] * (d[2] === 'yd' ? 0.9144 : 1) < 400) ? 'done' : 't';
  }
  if (/^farmer carry/i.test(name)) return 'w';
  if (kind === 'r') return (REPS_TRACKED.test(name) && !/clapping/i.test(name)) || /combine (?:push press|deadlift) reps/.test(reps) ? 'r' : 'done';
  if (kind === 'wr' && !load && REPS_TRACKED.test(name) && !/weighted|vest/i.test(name)) return 'r';   // your own workout, load left blank
  if (kind === 'wr') return NO_LOAD_TO_TRACK.test(name) || /\b20 in\b/.test(load) ? 'done' : 'wr';
  return 'done';
}
function moveKind(ex) {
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
// What you typed for one set is the grey suggestion for the sets after it (v1.19.0). A set with its own planned number,
// different from the one you changed, keeps it: a ramp stays a ramp. Call it once per set, in order.
function carrier() { let v = '', from = ''; return (base, typed) => { const s = v !== '' && (base === '' || base === from) ? v : base; if (typed !== '') { v = String(typed); from = base; } return s; }; }
function carrySets(box) {
  for (const f of box.dataset.kind === 'wr' ? ['w', 'r'] : ['w']) {
    const next = carrier();
    box.querySelectorAll(`[data-f=${f}]`).forEach(i => { const s = next(i.dataset.base, i.value.trim()); i.dataset.ph = s; i.placeholder = s || (f === 'w' ? U() : 'reps'); });
  }
}
function setRows(sid, key, name, n, reps, loads, rest, kind, test) {
  kind = kind || 'wr'; const F = KIND_FIELDS[kind];
  const L = (S.logs[sid] && S.logs[sid][key]) || [];
  if (kind === 'done') return checkRow(sid, key, name, n, reps, rest, L);
  const prev = test ? null : lastTime(name, sid, F), tp = test && onrampTest(name, sid, true);
  let h = prev ? `<div class="last">Last time (${fmtDate(prev.date)}): ${prev.sets.filter(Boolean).map(x => kind === 'w' ? esc(fmtW(x.w)) : `${x.w ? showW(x.w) + '×' : ''}${esc(x.r || (x.t ? '' : '?'))}${x.t ? (x.r ? ' · ' : '') + mmss(x.t) : ''}`).join(', ')}</div>` : tp ? `<div class="last">Last test${tp.date ? ` (${fmtDate(tp.date)})` : ''}: ${esc(tp.v)} reps</div>` : '';
  const cw = carrier(), cr = carrier();
  for (let k = 0; k < n; k++) {
    const x = L[k] || {}, pv = prev && (prev.sets[k] || prev.sets[prev.sets.length - 1]);
    const tr = String(reps[k] ?? reps[0] ?? '').replace(/ reps?$/, '');
    const bl = loads ? trimN(roundLoad(loads[k] ?? loads[0])) : (pv && pv.w ? showW(pv.w) : '');
    const br = String(/^\d+$/.test(tr) ? tr : (pv && pv.r ? pv.r : ''));
    const tl = cw(bl, showW(x.w ?? '')), rr = kind === 'wr' ? cr(br, x.r ?? '') : br;
    const tt = timeTarget(tr) || (pv && pv.t ? mmss(pv.t) : '');
    const cells = {
      w: `<input type="number" min="0" step="any" inputmode="decimal" placeholder="${esc(tl || U())}" data-ph="${esc(tl)}" data-base="${esc(bl)}" value="${esc(showW(x.w ?? ''))}" data-f="w" aria-label="Set ${k + 1} weight in ${isKg() ? 'kilograms' : 'pounds'}">`,
      r: `<input type="number" min="0" step="1" inputmode="numeric" placeholder="${esc(rr || 'reps')}" data-ph="${esc(rr)}" data-base="${esc(br)}" value="${esc(x.r ?? '')}" data-f="r" aria-label="Set ${k + 1} reps">`,
      t: `<input type="text" inputmode="numeric" placeholder="${esc(tt || 'm:ss')}" data-ph="${esc(tt)}" value="${esc(x.t ? mmss(x.t) : '')}" data-f="t" aria-label="Set ${k + 1} time, minutes and seconds" autocomplete="off">`,
    };
    const hold = kind !== 'wr' && kind !== 'r' && timeTarget(tr) ? `<button class="hold-btn" data-hold="${k}" data-secs="${timeTarget(tr)}" aria-label="Start a ${timeTarget(tr)} timer for set ${k + 1}">⏱</button>` : '';
    h += `<div class="set ${hold ? 'has-hold' : ''}" data-k="${k}"><span class="sn">${k + 1}</span>${F.map(f => cells[f]).join('')}${hold}<button class="chk ${x.ok ? 'on' : ''}" data-f="ok" aria-label="Set ${k + 1} done" aria-pressed="${!!x.ok}">✓</button></div>`;
  }
  const lab = { w: U(), r: 'reps', t: 'time' }, cols = F.length, hasHold = kind !== 'wr' && kind !== 'r' && timeTarget(String(reps[0] || '').replace(/ reps?$/, ''));
  return `<div class="sets k-${kind}" ${test ? 'data-test="1" ' : ''}data-cols="${cols}" data-sid="${sid}" data-key="${esc(key)}" data-name="${esc(name)}" data-rest="${esc(rest || '')}" data-kind="${kind}">${KIND_NOTE[kind] ? `<div class="kind-note">${KIND_NOTE[kind]}</div>` : ''}<div class="set-h ${hasHold ? 'has-hold' : ''}"><span></span>${F.map(f => `<span>${lab[f]}</span>`).join('')}${hasHold ? '<span></span>' : ''}<span></span></div>${h}</div>`;
}
const setText = x => [x.w && x.r ? `${showW(x.w)} × ${x.r}` : x.w ? fmtW(x.w) : x.r ? `${x.r} reps` : '', x.t ? mmss(x.t) : ''].filter(Boolean).join(' · ');
// A movement that is only checked off: its sets side by side, one ✓ each, with a ⏱ when it is a timed hold.
// Results typed here before v1.9.2 are kept, and shown under the checks.
function checkRow(sid, key, name, n, reps, rest, L) {
  let h = '';
  for (let k = 0; k < n; k++) {
    const x = L[k] || {}, tt = timeTarget(reps[k] ?? reps[0]);
    h += `<div class="set" data-k="${k}">${n > 1 ? `<span class="sn">${k + 1}</span>` : ''}${tt ? `<button class="hold-btn" data-hold="${k}" data-secs="${tt}" aria-label="Start a ${tt} timer for set ${k + 1}">⏱</button>` : ''}<button class="chk ${x.ok ? 'on' : ''}" data-f="ok" aria-label="Set ${k + 1} done" aria-pressed="${!!x.ok}">✓</button></div>`;
  }
  const old = L.map(x => x ? setText(x) : '').filter(Boolean);
  return `<div class="sets k-done" data-sid="${sid}" data-key="${esc(key)}" data-name="${esc(name)}" data-rest="${esc(rest || '')}" data-kind="done">${h}</div>${old.length ? `<div class="last mt8">Logged: ${esc(old.join(', '))}</div>` : ''}`;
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
function lastTime(name, notSid, F = ['w', 'r']) {
  let best = null;
  // only the fields the movement still logs: an old carry's time doesn't show beside its weight
  const tracked = sets => sets.filter(x => x && F.some(f => x[f])).map(x => Object.fromEntries(F.map(f => [f, x[f]])));
  Object.entries(S.logs).forEach(([sid, o]) => {
    if (sid === notSid || !o._names) return;
    Object.entries(o._names).forEach(([key, n]) => {
      if (n !== name) return; const sets = tracked(o[key] || []);
      if (sets.length && (!best || (o._date || '') > best.date)) best = { date: o._date || '', sets };
    });
  });
  S.extra.forEach(e => { if (e.name !== name || !Array.isArray(e.sets)) return; const sets = tracked(e.sets); if (sets.length && (!best || e.date > best.date)) best = { date: e.date, sets }; });
  return best;
}
function loadsFor(rule, ctx) {
  const p = /^(\d+(?:\.\d+)?)% BW M \/ (\d+(?:\.\d+)?)% BW F(?: per dumbbell)?$/.exec(String(rule || ''));
  if (p) { const b = bw(); return b ? [Math.max(5, b * (S.settings.bracket === 'F' ? p[2] : p[1]) / 100)] : null; }
  const l = /^at least (\d+)% of your bodyweight$/.exec(String(rule || '')); if (l) { const b = bw(); return b ? [atLeast(b * l[1] / 100)] : null; }
  const o = /^(\d+)% of your (back squat|bench press|deadlift) 1RM$/.exec(String(rule || '')); if (o) { const x = maxFor(liftOf(o[2])); return x ? [r5(x * o[1] / 100)] : null; }
  const m = String(rule || '').match(/^((?:\d+(?:\.\d+)?\s*\/\s*)*\d+(?:\.\d+)?)% of (1RM|Ladder Max)$/);
  if (!m || !ctx.lift) return null;
  let base = null;
  if (m[2] === '1RM') base = maxFor(ctx.lift);
  else if (+S.goals[ctx.lift]) base = r5(+S.goals[ctx.lift] * LADDER[Math.min(ctx.wi, 5)] / 100);
  return base ? m[1].split('/').map(x => r5(base * parseFloat(x) / 100)) : null;
}
function numList(s) { return String(s || '').split('/').map(x => x.trim()); }
function exItem(sid, key, ex, rounds, ctx, open, rest) {
  // A session where face pulls were logged before v1.13.0 keeps showing them as face pulls, not as the fly that replaced them.
  const was = own(S.logs, sid) && S.logs[sid]._names; if (ex.name === REAR_DELT && was && was[key] === 'Face Pull') ex = { ...ex, name: 'Face Pull' };
  ctx.lift = liftOf(ex.name); ctx.name = ex.name; ctx.sid = sid;
  // a lighter day never hides a set that is already logged
  const n = Math.min(/^\d+$/.test(rounds) ? 12 : 10, Math.max(parseInt(rounds) || 3, ctx.light && own(S.logs, sid) ? (S.logs[sid][key] || []).length : 0));
  // reps written as a share of a test ("25% of your Combine pull-up max"): the number shows beside the rule and in the boxes
  const rule = /\d% of/.test(ex.reps || '') ? annotate(ex.reps, ctx) : '', rn = /→ (\d+) reps/.exec(rule);
  const reps = rn ? [rn[1]] : numList(ex.reps);
  // pre-fill weights from a computed load when the rule is a single % of 1RM
  const loads = loadsFor(ex.load, ctx);
  const kind = logKind(ex), rp = kind === 'done' && /^\d+(?:–\d+)?$/.test(ex.reps) ? ex.reps + ' reps' : ex.reps;   // no reps column to say so
  const sub = [rp && `<b>${rule || esc(plainRpe(rp))}</b>`, ex.rpe && esc(effort(ex.rpe, effortKind(ex)))].filter(Boolean).join(' · ');
  const load = ex.load && ex.load !== 'bodyweight' ? `<div class="ex-sub">${annotate(ex.load, ctx)}</div>` : '';
  // v1.9.0: no Log button. The set rows are always there; the block around them folds.
  return `<div class="ex"><div class="ex-name">${exLink(ex.name)}</div>
    <div class="ex-sub">${sub}</div>${load}${ex.how ? `<div class="ex-sub">${esc(ex.how)}</div>` : ''}${ex.secs ? `<div class="blk-timer">${timerBtn({ mode: 'down', secs: ex.secs, label: `${mmss(ex.secs)} test` }, '2-minute timer')}<span class="muted">Counts down ${mmss(ex.secs)}</span></div>` : ''}${askHTML(ex, ctx)}
    <div class="logwrap" data-for="${esc(key)}">${setRows(sid, key, ex.name, n, reps, loads, rest, kind, ex.test)}</div></div>`;
}
// On-Ramp and hand-written blocks: "Name · reps · load" lines become loggable when the name is a known exercise.
function lineEx(line) {
  const parts = line.split(' · '), name = parts[0].replace(/^\d+\.\s*/, '');
  return parts.length > 1 && exIndex(name) != null ? { name, reps: parts[1], load: parts.slice(2).join(' · '), rpe: '' } : null;
}
function lineItem(sid, key, line, ctx, rounds) {
  const ex = lineEx(line);
  return ex ? exItem(sid, key, ex, (ex.reps.match(/^(\d+) ×/) || [])[1] || rounds || 3, ctx, false) : null;
}
// "4 rounds. Work steadily…" above a block's exercises: one check per round.
const lineRounds = b => { for (const l of b.lines || []) { const m = /^(\d+) rounds?\./.exec(l); if (m) return m[1]; } return 0; };
/* ---------- no test yet: ask for one number, then suggest the weights (v1.17.0) ----------
   A lift written as a share of the 1RM asks what they can lift for 5 reps. One written as a share of bodyweight asks for that.
   Asked once per block, and only where the number is used. A tested 1RM always wins. */
const askLift = (ex, ctx) => { const m = /% of (?:your )?(back squat |bench press |bench |deadlift |hex bar |overhead press )?1RM/i.exec(ex.load || ''); return !m ? null : m[1] ? liftOf(m[1].trim() === 'bench' ? 'bench press' : m[1].trim()) : ctx.lift; };
const askKey = (ex, ctx) => askLift(ex, ctx) && !oneRM(askLift(ex, ctx)) ? askLift(ex, ctx) : /% BW\b|% of your bodyweight/.test(ex.load || '') && !bw() ? 'bw' : null;
function askHTML(ex, ctx) {
  if (!ctx.asked) return '';   // your own workouts and the WODs take the weight you type
  const k = askKey(ex, ctx); if (!k || ctx.asked.has(k)) return ''; ctx.asked.add(k); ctx.askedAny.add(k === 'bw' ? 'bw' : '1rm');
  const est = k !== 'bw' && own(S.settings.est, k) ? S.settings.est[k] : null;
  if (est) return `<div class="ask-set muted">Worked out from ${esc(fmtW(est))} for 5 reps. <button class="linkbtn" data-reask="${k}">Change</button></div>${askForm(k, showW(est), true)}`;
  return askForm(k, '');
}
const LIFT_DO = { squat: 'back squat', bench: 'bench press', ohp: 'press overhead', dead: 'deadlift' };   // the block may be another movement
function askForm(k, val, hide) {
  const g = k === 'bw' && !S.profile.gender;
  return `<div class="ask" data-ask="${k}"${hide ? ' hidden' : ''}><label class="f" for="ask-${k}">${k === 'bw' ? 'What do you weigh? The app then suggests your weights.' : `What weight can you ${LIFT_DO[k] || 'lift'} for 5 good reps? A guess is fine. The app then suggests each set.`}</label>
    ${g ? `<div class="seg" role="group" aria-label="Loads for">${[['M', 'Male'], ['F', 'Female']].map(([v, t]) => `<button type="button" data-askg="${v}" aria-pressed="${S.settings.bracket === v}">${t}</button>`).join('')}</div>` : ''}
    <div class="row"><input id="ask-${k}" type="number" min="0" step="any" inputmode="decimal" enterkeyhint="done" placeholder="${U()}" value="${esc(val)}"><button class="btn" data-askok="${k}">Suggest weights</button></div></div>`;
}
function askSave(box, id) {
  const k = box.dataset.ask, i = box.querySelector('input'), v = +fromW(i.value);
  if (k === 'bw' ? !inRange(v, 'bw') : !(v >= 5 && v <= 1000)) { toast(k === 'bw' ? 'Check your bodyweight' : v > 0 ? `Type a weight from ${showW(5)} to ${showW(1000)} ${U()}` : 'Type a weight first'); return i.focus(); }
  if (k === 'bw') { if (!S.profile.gender) S.profile.gender = S.settings.bracket; S.body.push({ id: uid(), date: today(), bw: v, waist: null }); askPersist(); } else S.settings.est[k] = v;
  save(); i.blur(); document.body.classList.remove('typing'); redrawBlocks(id); toast(k === 'bw' ? 'Weigh-in saved. Weights filled in.' : 'Weights filled in');
}
// "Add your 2-mile time" beside a rule that needs it (need() in js/calc.js): one box, then the number shows where the button was.
function numSheet(what, id) {
  const [k, arg] = what.split(':'); if (k === 'combine') return go('#combine');
  const NAMES = { squat: 'back squat', bench: 'bench press', dead: 'deadlift', hex: 'hex bar deadlift' }, time = k === 'two' || k === 'ruck', w = k === 'goal';
  const [t, q] = { pull: ['Pull-up max', 'How many strict pull-ups can you do in one set?'], pushups: ['Push-up score', 'How many push-ups can you do in 2 minutes?'], situps: ['Sit-up score', 'How many sit-ups can you do in 2 minutes?'],
    two: ['2-mile time', 'How long does a 2-mile run take you?'], ruck: ['Ruck test time', 'How long did your 4-mile ruck test take?'], ort: [ONRAMP_TEST_KEYS[arg], 'How many can you do in the test?'],
    goal: ['Goal max', `What one-rep max do you want for the ${NAMES[arg] || 'lift'} by the end of this cycle? About 5% above today's max is a good goal.`] }[k];
  sheet(`<div class="sheet-h"><h2>${esc(t)}</h2><button class="btn small" data-close>Close</button></div>
    <form class="stack" id="numForm" autocomplete="off"><label class="f">${esc(q)}<input class="lg" id="numVal" inputmode="${w ? 'decimal' : 'numeric'}" placeholder="${time ? 'm:ss' : w ? (maxFor(arg) ? trimN(roundLoad(maxFor(arg) * 1.05)) : U()) : 'reps'}"></label>
    <p class="muted fs13 m0">A guess is fine. ${w ? 'You can change it on Progress.' : 'Your next test replaces it.'}</p><button class="btn primary wide">Save</button></form>`);
  $('#numForm').addEventListener('submit', e => {
    e.preventDefault(); const raw = $('#numVal').value.trim(), type = k === 'pull' ? 'pullups' : k;
    if (w) { const v = +fromW(raw); if (!raw || !(v > 0) || !inRange(v, 'weight')) return toast('Check the weight'); S.goals[arg] = fromW(raw); }
    else if (k === 'ort') {
      if (!/^\d{1,3}$/.test(raw)) return toast('Type a whole number');
      const sid = ONRAMP_TESTS[0], o = S.logs[sid] = own(S.logs, sid) ? S.logs[sid] : {}, key = 'C:' + (+arg);
      o._date = o._date || today(); o._names = o._names || {}; o._names[key] = ONRAMP_TEST_KEYS[arg]; o[key] = [{ ...((o[key] || [])[0] || {}), r: String(+raw) }];
    } else {
      const v = raw && testValue(TESTS[type].unit, time ? parseTime(raw) : +raw); if (v == null || v === '') return toast('Check the number');
      S.tests.push({ id: uid(), ts: Date.now(), type, date: today(), value: v, note: 'Typed in during a workout' });
    }
    save(); closeSheet(); redrawBlocks(id); toast('Saved. Your numbers are filled in.');
  });
  $('#numVal').focus();
}
/* ---------- test results, typed where the test is done (v1.20.0) ----------
   A test block ("2-Minute Push-Ups", "2-Mile Run", "Back Squat 1RM", a hard set of 3) gets a box. What is typed goes to the same place as
   Log a test (S.tests), with sid = this session, so the box shows it again and typing over it corrects it instead of adding a second result.
   Times and feet take two boxes: number pads have no colon. */
const TEST_BLOCKS = [[/^2-Minute Push-Ups/, 'pushups'], [/^2-Minute Sit-Ups/, 'situps'], [/^Plank \(Max/, 'plank'], [/^Strict Pull-Ups \(Max/, 'pullups'], [/^2-Mile Run/, 'two'], [/^400m Run/, 'run400'],
  [/^Broad Jump/, 'broad'], [/^10-Minute Snatch Test/, 'snatch'], [/^4-Mile Ruck Test/, 'ruck'], [/^Back Squat 1RM/, 'squat'], [/^Bench Press 1RM/, 'bench'], [/^Deadlift 1RM/, 'dead'], [/^Hex Bar Deadlift 1RM/, 'hex']];
const LIFT_NAMES = [['squat', /Back Squat/], ['bench', /Bench Press/], ['hex', /Hex Bar Deadlift/], ['dead', /(?:^|[^r] )Deadlift/]];
// The tests in a block: [{ type, x3 }]. x3: a hard set of 3, so the 1RM is worked out from it.
function blockTests(b) {
  const t = String(b.title || ''); if (b.exercises) return [];
  if (/^Strength Check:|Sets? of 3\b/.test(t)) return LIFT_NAMES.filter(([, re]) => re.test(t)).map(([type]) => ({ type, x3: true }));
  const hit = (b.type === 'test' || / · Test$/.test(t)) && TEST_BLOCKS.find(([re]) => re.test(t));
  return hit ? [{ type: hit[1], x3: false }] : [];
}
const isCombineBlk = b => b.type === 'test' && /^Phantoms Combine/.test(b.title || '');
const isCombineDay = id => own(SESS, id) && SESS[id].day.blocks.some(isCombineBlk);
// "Record on the Progress tab" is what the box does now. The rest of the line stays.
const testLine = l => l.replace(/^Record your time(?: on the Progress tab)?\. (?:It sets|Set) your (.*?)(?: from it)?\.?$/, 'Your time sets your $1.')
  .replace(/^Record (?:your time )?on the Progress tab(?: and compare)?/, m => /compare$/.test(m) ? 'Compare' : '').replace(/^Estimate (?:your|each) 1RM and record it on the Progress tab$/, '');
const testOf = (sid, type) => S.tests.find(t => t.sid === sid && t.type === type);
const testParts = (type, x3) => { const u = TESTS[type].unit; return u === 'time' ? ['min', 'sec'] : u === 'in' ? (isKg() ? ['cm'] : ['ft', 'in']) : u === 'lb' ? [U()] : ['reps']; };
// A saved result as the text of its boxes.
function testShown(t) {
  const u = TESTS[t.type].unit, v = +t.value;
  if (u === 'time') return [String(Math.floor(v / 60)), String(v % 60).padStart(2, '0')];
  if (u === 'in') return isKg() ? [String(Math.round(v * 2.54))] : [String(Math.floor(v / 12)), trimN(v % 12)];
  return [u === 'lb' ? showW(+t.from3 > 0 ? t.from3 : v) : String(v)];
}
function testNote(sid, type, x3) {
  const now = testOf(sid, type), was = S.tests.filter(t => t.type === type && t !== now).sort(byDate)[0], last = was ? `Last test: ${fmtVal(type, was.value)} (${fmtDate(was.date)})` : '';
  return [now ? (x3 ? `Saved. Your one-rep max is about ${fmtVal(type, now.value)}.` : 'Saved to Progress.') : x3 && !last ? 'The app works out your one-rep max from it.' : '', last].filter(Boolean).join(' ');
}
function testBox(sid, { type, x3 }) {
  const t = TESTS[type], now = testOf(sid, type), val = now ? testShown(now) : [], P = testParts(type), name = t.label.replace(/ 1RM$/, ''), lab = x3 ? `${name}: weight for your hard set of 3` : t.kind === 'lift' ? 'Your best single' : 'Your result';
  return `<div class="tres" data-type="${type}" data-x3="${x3 ? 1 : ''}" data-name="${esc(name)}" role="group" aria-label="${esc(name)} result"><div class="tres-l">${esc(lab)}</div>
    <div class="tres-row">${P.map((p, i) => `<label><input data-tp="${i}" inputmode="${p === 'reps' || p === 'min' || p === 'sec' || p === 'ft' ? 'numeric' : 'decimal'}" autocomplete="off" placeholder="${p === 'sec' ? '00' : '0'}" value="${esc(val[i] ?? '')}" aria-label="${esc(`${name}, ${p}`)}"><span>${p}</span></label>`).join('')}<button class="chk ${now ? 'on' : ''}" data-tok="${type}" aria-label="Save ${esc(name)}" aria-pressed="${!!now}">✓</button></div>
    <div class="last">${esc(testNote(sid, type, x3))}</div></div>`;
}
// The boxes as one value in the test's own unit: null when empty, NaN when it can't be a result.
function testRead(box) {
  const u = TESTS[box.dataset.type].unit, raw = [...box.querySelectorAll('[data-tp]')].map(i => i.value.trim().replace(',', '.'));
  if (raw.every(x => !x)) return null;
  const n = raw.map(x => x === '' ? 0 : /^\d+(\.\d+)?$/.test(x) ? +x : NaN);
  let v = n[0];
  if (u === 'time') { if (raw[0].includes(':')) v = parseTime(raw[0]) ?? NaN; else v = n[0] && n[1] > 59 ? NaN : n[0] * 60 + n[1]; }
  else if (u === 'in') v = isKg() ? n[0] / 2.54 : n[1] >= 12 && n[0] ? NaN : n[0] * 12 + n[1];
  else if (u === 'lb') v = +fromW(n[0]);
  return testValue(u, v) ?? NaN;
}
// Saves what is in the boxes. Returns true when a result is saved. Emptying the box takes the result out again.
function testSave(id, box) {
  const type = box.dataset.type, t = TESTS[type], x3 = !!box.dataset.x3, now = testOf(id, type), v = testRead(box), inp = [...box.querySelectorAll('[data-tp]')];
  const show = () => { const n = testOf(id, type), s = n ? testShown(n) : []; if (n) inp.forEach((i, k) => { i.value = s[k]; }); const c = box.querySelector('.chk'); c.classList.toggle('on', !!n); c.setAttribute('aria-pressed', !!n); box.querySelector('.last').textContent = testNote(id, type, x3); };
  if (v === null) { if (now) { if (now.linked) { delete now.sid; delete now.linked; } else S.tests = S.tests.filter(x => x !== now); save(); show(); toast('Result removed'); } return false; }
  const val = x3 ? testValue('lb', r5(v / 0.93)) ?? NaN : v;   // a hard set of 3 is about 93% of the 1RM, as in Log a test
  if (isNaN(val)) { toast(t.unit === 'time' ? 'Check the time: minutes, then seconds from 0 to 59' : t.unit === 'in' && !isKg() ? 'Check the distance: feet, then inches' : 'Check the number'); show(); return false; }
  if (now && testShown(now).join() === testShown({ type, value: val, ...(x3 ? { from3: v } : {}) }).join()) { show(); return true; }
  const rec = { value: val, note: x3 ? `Estimated from a set of 3 at ${fmtW(v)}` : '', ...(x3 ? { from3: v } : {}) };
  const day = isDone(id) && isDay(S.done[id]) ? S.done[id] : today();
  const same = now || S.tests.find(x => x.type === type && x.date === day && !x.sid && +x.value === val);   // the same result, already logged that day another way
  if (same) Object.assign(same, now ? rec : { linked: true, ...(x3 ? { from3: v } : {}) }, { sid: id });   // linked: it was logged elsewhere, so emptying the box only lets go of it
   else S.tests.push({ id: uid(), ts: Date.now(), type, date: day, ...rec, sid: id });
  if (!sessStarted(id)) sessMark(id, box.closest('.blk').dataset.bk);
  save(); askPersist(); show(); flash(box.querySelector('.chk')); testRecord(id, type); return true;
}
// A result belongs to one time through the program: after a reset it stays in the history, and the box is empty again.
const letGo = ok => { for (const x of [...S.tests, ...S.combine]) if (x.sid && ok(x.sid)) { delete x.sid; delete x.linked; } };
document.addEventListener('visibilitychange', () => { if (document.hidden && route.name === 's') $$('#view .tres').forEach(b => { if (b.contains(document.activeElement) && testRead(b) >= 0) { testSave(route.args[0], b); flush(); } }); });   // an empty box may be half-way through an edit: left alone

/* ---------- the next set (v1.20.0) ----------
   In a superset or a circuit the next set is the other exercise. Worked out from the checks, so a reload points to the same set. */
function nextSet(sec) {
  let rows = [...sec.querySelectorAll('.set, .tres')]; const on = r => r.querySelector('.chk').classList.contains('on');
  if (sec.dataset.rr) rows = rows.map((r, i) => [r, i]).sort((a, b) => (+a[0].dataset.k || 0) - (+b[0].dataset.k || 0) || a[1] - b[1]).map(x => x[0]);
  const last = rows.map(on).lastIndexOf(true);
  return rows.slice(last + 1).find(r => !on(r)) || rows.find(r => !on(r)) || null;
}
// The rest timer names the set that comes after it.
function restNext(sec) { const n = nextSet(sec); if (n && S.timer && Rest.by && Rest.by.end === S.timer.end) { S.timer.label = setName(n); save(); Rest.draw(); } }
function setName(row) {
  const box = row.closest('.sets, .tres'); return box.dataset.name + (box.querySelectorAll('.set').length > 1 ? `, set ${+row.dataset.k + 1}` : '');
}
function drawNow(id, st) {
  const el = $('#sNow'); if (!el) return null;
  const secs = $$('#view .blocks > .blk'), sec = sessStarted(id) && !isDone(id) ? secs[atBlk(id, st)] || curBlk() : null, row = sec ? nextSet(sec) : null;
  $$('#view .now').forEach(x => { if (x !== row) x.classList.remove('now'); });
  if (row) row.classList.add('now');
  const txt = row ? `Now: ${setName(row)}` : ''; if (el.textContent !== txt) el.textContent = txt; el.hidden = !txt;
  return row;
}
// Brings the next set between the strip and the bars at the bottom, with its exercise name when it is another exercise.
// from: what was just checked off. Without it, a new block was opened: its title stays on top, unless a rest is running and its bars would cover the set.
function toNext(from) {
  setTimeout(() => {
    const row = $('#view .now'), st = $('.s-strip'); if (!row || !st || document.body.classList.contains('typing') || (!from && !S.timer)) return;
    const ex = row.closest('.ex'), top = st.getBoundingClientRect().bottom + 8, k = cssScale();
    const low = Math.min(...['.complete-bar', '#restBar', '.tabbar'].map(s => $(s)).filter(x => x && !x.hidden && x.offsetHeight && x.getBoundingClientRect().top > top).map(x => x.getBoundingClientRect().top), window.innerHeight) - 12;
    const r = row.getBoundingClientRect(), e = ex && !(from && ex.contains(from)) ? ex.getBoundingClientRect() : r, a = r.bottom - e.top <= low - top ? e : r;
    const d = a.top < top ? a.top - top : r.bottom > low ? Math.min(r.bottom - low, a.top - top) : 0;
    if (Math.abs(d) > 1) window.scrollBy({ top: d / k, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, 80);
}
const blockExName = b => b.title.replace(/\s*\((Strength Ladder|Clock Sets|Combine Sets)[^)]*\)$/, '');
// A block's key for logs[id]._bd: its letter, or one from its place in the session.
const blockKey = (b, i) => /^[A-Z]{1,2}$/.test(b.id || '') ? b.id : String.fromCharCode(65 + Math.min(25, i));
// The book's rest, as it reads on its own: "Rest 60 s", "Walk back to the start", "Start a set every 2 min", "No rest".
function restText(r) {
  r = String(r || '').trim();
  if (/^none\b/i.test(r)) return r.replace(/^none/i, 'No rest');
  return /^(walk|start|rest)\b/i.test(r) ? r[0].toUpperCase() + r.slice(1) : `Rest ${r}`;
}
// The short line a folded block shows: "4 rounds · Rest 60 s", or the minutes in its title.
function blockPresc(b) {
  const bits = [];
  if (b.rounds) bits.push(`${b.rounds} rounds`); else if (b.sets) bits.push(`${b.sets} sets`);
  if (b.rest) bits.push(restText(b.rest).replace(/ \([^)]*\)$/, '').replace(/^No rest\..*/, 'No rest'));
  if (!bits.length) { const m = /(\d{1,3})\s*min\b/i.exec(b.title || '') || /(\d{1,3})\s*min\b/i.exec(b.distance_or_time || ''); if (m) bits.push(`${m[1]} min`); }
  return bits.join(' · ');
}
function blockHTML(sid, b, ctx, i) {
  const id = b.id || '', bk = blockKey(b, i), title = plainMax(noRpe(b.title));
  ctx.asked = new Set();
  const tc = blockTimer(b), pr = blockPresc(b), isCb = isCombineBlk(b), bt = blockTests(b), rr = b.type === 'superset' || b.type === 'circuit' || /^Circuit\b/.test(b.title || '');   // the Combine has its own clock and scorer
  // supersets are named for the muscles they hit, so two can share a name: the folded row names the exercises too
  const exs = b.type !== 'exercise' && b.exercises ? b.exercises.map(x => x.name).join(' + ') : '';
  let h = `<section class="blk fold-blk" data-bi="${i}" data-bk="${bk}"${rr ? ' data-rr="1"' : ''}><div class="blk-h" data-open="${i}"><button class="blk-tick" data-bd="${bk}" aria-label="Block ${esc(id || bk)} done" aria-pressed="false">✓</button><span class="blk-id">${esc(id)}</span><div class="blk-t"><h3>${b.type === 'exercise' || /Flow|Routine/.test(b.title) ? flowLink(title) : linkNames(esc(title))}</h3>${pr ? `<span class="blk-pr muted">${esc(pr)}</span>` : ''}${exs ? `<span class="blk-ex muted">${esc(exs)}</span>` : ''}</div></div><div class="blk-body">${tc && !isCb && !(b.exercises || []).some(x => x.test) ? `<div class="blk-timer">${timerBtn(tc, noRpe(b.title))}<span class="muted">${esc(cfgSummary(tc))}</span></div>` : ''}`;
  const meta = [];
  if (b.type === 'superset' || b.type === 'circuit') meta.push(`${b.type === 'superset' ? 'Superset' : 'Circuit'} · ${esc(b.rounds)} rounds`);
  if (b.sets) meta.push(`${esc(b.sets)} sets`);
  if (b.rest) meta.push(esc(restText(b.rest)));
  if (b.cut) meta.push(esc(b.cut));
  if (b.rpe && b.type !== 'superset') meta.push(esc(effort(b.rpe, b.type === 'run' ? 'pace' : b.type === 'exercise' ? effortKind({ name: blockExName(b), reps: b.reps, load: b.load }) : /^(?:Builder|Superset)|\(Ramp\)/.test(b.title) ? 'reps' : effortKind({ name: b.title }))));
  if (ctx.sick && HARD_RUN.test(b.title) && b.type !== 'warm_up') h += '<p class="hint m0">Sick today: skip this one.</p>';
  if (meta.length) h += `<div class="meta">${meta.map(x => `<span class="pill">${x}</span>`).join('')}</div>`;
  if (b.type === 'exercise') {
    ctx.lift = liftOf(b.title);
    const ex = { name: blockExName(b), reps: b.reps, rpe: '', load: b.load };
    h += exItem(sid, id, ex, b.sets, ctx, true, b.rest);
    if (b.note) h += `<div class="ex-sub">${linkNames(annotate(b.note, ctx))}</div>`;
  } else if (b.exercises) {
    b.exercises.forEach((ex, k) => { h += exItem(sid, `${id}:${k}`, ex, ex.test ? 1 : b.rounds, ctx, false, ex.test ? ex.rest : k === b.exercises.length - 1 ? b.rest : ''); });
    if (b.note) h += `<div class="ex-sub">${linkNames(annotate(b.note, ctx))}</div>`;
  } else if (b.type === 'run') {
    const rows = [['Distance / time', b.distance_or_time], ['Pace', b.pace], ['Zone', b.zone], ['Indoors', b.indoors], ['Note', b.note]].filter(r => r[1]);
    h += `<ul class="lines">${rows.map(([k, v]) => `<li><b>${k}:</b> ${linkNames(annotate(v, ctx))}</li>`).join('')}</ul>`;
  }
  if (b.lines && b.lines.length) {
    let li = '', items = ''; const rounds = lineRounds(b);
    b.lines.forEach((l, k) => { if (bt.length && !(l = testLine(l))) return; const it = lineItem(sid, `${id}:L${k}`, l, ctx, rounds); if (it) items += it; else li += `<li>${linkNames(annotate(l, ctx))}</li>`; });
    if (li) h += `<ul class="lines">${li}</ul>`;
    // "25% of bodyweight for curls" in a sentence: ask here, since no exercise below does
    if (li && !bw() && !ctx.asked.has('bw') && b.lines.some(l => !lineEx(l) && /\d% (?:of )?(?:your )?(?:BW|bodyweight)\b/.test(l))) { ctx.asked.add('bw'); ctx.askedAny.add('bw'); h += askForm('bw', ''); }
    h += items;
  }
  h += bt.map(x => testBox(sid, x)).join('');
  return h + '</div></section>';
}
/* ---------- flows: a flow's name opens it, like any exercise ---------- */
// data-flow="<index in TY.flows>" opens a flow, a kind's list or the Weekend Routine; data-qflow="Hip 2" opens a Quick Flow.
// "Hip Flow 2" opens that flow. "Hip Flow" on its own (a WOD, your own workout) opens the list to pick from.
const FLOW_NAME = '(?:Quick )?(?:Hip|Upper|Run|Deep) [Ff]low(?: \\d)?|Weekend Mobility Routine', FLOW_RE = new RegExp(`^(?:${FLOW_NAME})$`);
function flowAttr(name) {
  if (!FLOW_RE.test(name)) return '';
  const m = /^(Quick )?(\w+) [Ff]low(?: (\d))?$/.exec(name);
  if (m && m[1]) return `data-qflow="${m[2]}${m[3] ? ' ' + m[3] : ''}"`;
  const i = m ? flowIndex(m[2], m[3]) : TY.flows.findIndex(f => f.title.startsWith('The Weekend Routine'));
  return i < 0 ? '' : `data-flow="${i}"`;
}
function flowLink(title) {
  const m = title.match(new RegExp(FLOW_NAME)), a = m && flowAttr(m[0]);
  return a ? `<button class="ex-link" ${a}>${esc(title)}</button>` : esc(title);
}
// Every known exercise or flow named in rendered text becomes a how-to link, as exercise rows are: "Then the Dumbbell
// Complex, 3 rounds", "100 Strict Pull-Ups", "Hip Flow". Text already inside a button is left alone. Names match as
// (a span with a button's role, not a button: a button can't wrap with the text around it, so a long name pushed its reps to a new line)
// written in the book (Title Case, an optional plural "s"/"es"), longest first. No lookbehind: older iPhones lack it.
let _names = null;
function nameIndex() {
  if (_names) return _names;
  const idx = new Map();
  Object.keys(TY.exmap).forEach(n => idx.set(esc(n), TY.exmap[n]));
  pickCatalog().forEach(c => c.items.forEach(it => { if (it.i != null && !idx.has(esc(it.label))) idx.set(esc(it.label), it.i); }));
  ['Dip', 'Stride', 'Deadlift'].forEach(n => idx.delete(n));   // too common as plain words
  const alt = [...idx.keys()].sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return (_names = { idx, re: new RegExp(`(^|[^\\w-])(${FLOW_NAME}|${alt.join('|')})((?:e?s)?)(?![\\w-])`, 'g') });
}
function linkNames(html) {
  const { idx, re } = nameIndex(); let depth = 0;
  return String(html).split(/(<[^>]*>)/).map(part => {
    if (part[0] === '<') { if (/^<button\b|^<span class="ex-link"/i.test(part)) depth++; else if (/^<\/(?:button|span)>/i.test(part)) depth = Math.max(0, depth - 1); return part; }
    if (depth) return part;
    return part.replace(re, (m, pre, name, pl) => {
      const f = FLOW_RE.test(name);
      const a = f ? flowAttr(name) : idx.has(name) ? `data-ex="${idx.get(name)}"` : '';
      return a && !(f && pl) ? `${pre}<span class="ex-link" role="button" tabindex="0" ${a}>${name}${pl}</span>` : m;
    });
  }).join('');
}
// The session strip's elapsed clock (cleared by render()), and the PRs set in this visit, for the finish summary.
let sTick = null;
const sessPRs = new Map();
// Earliest checked set in this session: when the workout started.
function sessStart(id) {
  const o = own(S.logs, id) ? S.logs[id] : null; let t = 0;
  if (o) for (const k of Object.keys(o)) if (!k.startsWith('_') && Array.isArray(o[k])) for (const x of o[k]) if (x && +x.at > 0 && (!t || +x.at < t)) t = +x.at;
  const u = S.settings.ui.sess;   // Start tapped before the first set
  if (u && u.id === id && u.at && (!t || (u.at < t && t - u.at < 6 * 36e5))) t = u.at;
  return t;
}
// Each block: done (ticked, or every set checked), or not. The current block is the first one not done.
function blockStates(id) {
  const v = $('#view'), bd = (own(S.logs, id) && S.logs[id]._bd) || {};
  return [...v.querySelectorAll('.blocks > .blk')].map(sec => {
    const chk = [...sec.querySelectorAll('.chk')];
    return !!bd[sec.dataset.bk] || (chk.length > 0 && chk.every(c => c.classList.contains('on')));
  });
}
// Folds and ticks the blocks and redraws the strip, without a full render (so a half-typed set keeps its focus).
function refreshBlocks(id) {
  const v = $('#view'); if (!v || route.name !== 's') return;
  const secs = [...v.querySelectorAll('.blocks > .blk')]; if (!secs.length) return;
  foldFeel(id);
  const st = blockStates(id), cur = st.indexOf(false), done = isDone(id);
  secs.forEach((sec, i) => {
    const d = st[i], c = !done && i === cur;
    sec.classList.toggle('done', d); sec.classList.toggle('cur', c); sec.classList.toggle('later', !d && !c);
    if (c && !sec.dataset.touched) sec.classList.add('open');
    else if (!sec.dataset.touched) sec.classList.remove('open');
    const t = sec.querySelector('.blk-tick'); if (t) t.setAttribute('aria-pressed', d);
  });
  const n = st.filter(Boolean).length, lbl = $('#sBlk');
  if (lbl) lbl.textContent = done ? `All ${secs.length} blocks` : `Block ${Math.min(secs.length, (cur < 0 ? secs.length : cur + 1))} of ${secs.length}`;
  v.querySelectorAll('.sbar-seg i').forEach((x, i) => { x.classList.toggle('ok', st[i]); x.classList.toggle('cur', !st[i] && i === cur && !done); });
  drawBar(id, st);
  return n;
}
function drawElapsed(id) {
  const el = $('#sElapsed'); if (!el) return;
  const t0 = sessStart(id); if (!t0) { el.textContent = 'not started'; return; }
  const sec = Math.max(0, Math.round((Date.now() - t0) / 1000));
  el.textContent = sec > 6 * 3600 ? 'started earlier' : `${mmss(sec)} elapsed`;
}
/* ---------- the one big button (v1.17.0): Start workout → Next block → Finish workout ----------
   Where they are (the block left open, when they started) is kept in settings.ui.sess, so a reload or a trip to another tab comes back to it. */
const sessUi = id => { const u = S.settings.ui.sess; return u && u.id === id ? u : null; };
const sessStarted = id => !!sessUi(id) || own(S.logs, id);
function sessMark(id, bk) { const u = sessUi(id) || (S.settings.ui.sess = own(S.logs, id) ? { id } : { id, at: Date.now() }); if (bk) u.bk = bk; else delete u.bk; save(); }
const isOptional = b => /^Optional\b/.test((b && b.title) || '');
const blockName = b => plainMax(noRpe(b.title)).replace(/\s*\([^)]*\)$/, '').replace(/ · \d+ min$/, '').replace(/^Circuit: /, '');
// The block being worked on: the one they started or opened. -1 when they just finished one and haven't gone on yet.
function atBlk(id, st) {
  const u = sessUi(id), i = u && u.bk ? $$('#view .blocks > .blk').findIndex(x => x.dataset.bk === u.bk) : -1;
  return i >= 0 && !st[i] ? i : -1;
}
function nextAct(id, st) {
  if (!sessStarted(id)) return { act: 'start', label: 'Start workout' };
  const at = SESS[id].day.blocks[atBlk(id, st)]; if (at && isCombineBlk(at)) return { act: 'combine', label: 'Open the Combine clock' };   // saving the score there finishes the workout
  // on from there, then back to any block left open; the last block's tap finishes the workout
  // An optional block never holds the finish back: open it to do it, and it counts then (v1.27.0)
  const cur = atBlk(id, st), todo = st.map((x, i) => x || isOptional(SESS[id].day.blocks[i])); let nx = todo.indexOf(false, cur + 1); if (nx < 0) { nx = todo.indexOf(false); if (nx === cur) nx = -1; }
  return nx < 0 ? { act: 'finish', label: 'Finish workout' } : { act: 'next', nx, label: `Next block: ${blockKey(SESS[id].day.blocks[nx], nx)} · ${blockName(SESS[id].day.blocks[nx])}` };
}
function drawBar(id, st) {
  const b = $('#mainAct'); if (!b) return; const a = nextAct(id, st);
  b.textContent = a.label; b.dataset.act = a.act; b.className = `btn wide ${a.act === 'finish' ? 'ok' : 'primary'}`;
  const e = $('#early'); if (e) { e.hidden = a.act === 'finish'; e.textContent = a.act === 'start' ? 'Already did it? Mark it done' : 'Finish early'; }
  drawNow(id, st);
}
const curBlk = () => $('#view .blocks > .blk.cur');
// Puts a block's title right under the strip, or its first set in sight when a rest is running.
function toBlk(sec) {
  const st = $('.s-strip'); if (!sec || !st) return; const k = cssScale();
  window.scrollTo(0, Math.max(0, (window.scrollY || 0) + (sec.getBoundingClientRect().top / k) - (st.offsetHeight + ($('header.top') ? $('header.top').offsetHeight : 0)) - 8));
  toNext();
}
function blkHit(sec) { flash(sec.querySelector('.blk-tick')); flash($$('#view .sbar-seg i')[+sec.dataset.bi]); }
function tickBlk(id, sec) {
  const o = S.logs[id] = own(S.logs, id) ? S.logs[id] : {}; o._date = o._date || today(); o._bd = o._bd || {}; o._bd[sec.dataset.bk] = true; delete sec.dataset.touched; save();
}
/* ---------- typed but not checked off (v1.32.0) ----------
   Only checked sets count as sets and records, so a number typed without its ✓ is asked about before the block or the workout ends.
   leftOut: the sets they said not to count, so they aren't asked about twice. Typing in one again takes it off the list. */
const leftOut = new Set();
const setKey = row => { const box = row.closest('.sets'); return `${box.dataset.sid}|${box.dataset.key}|${row.dataset.k}`; };
function typedRows(root) {
  return [...root.querySelectorAll('.sets .set')].filter(row => {
    const box = row.closest('.sets'), log = own(S.logs, box.dataset.sid) ? S.logs[box.dataset.sid] : {}, x = (log[box.dataset.key] || [])[row.dataset.k];
    return x && !x.ok && !leftOut.has(setKey(row)) && [...row.querySelectorAll('input')].some(i => i.value.trim() && x[i.dataset.f]);   // what the log took: a half-typed time isn't a set yet
  });
}
// Asks "Count these 7 sets?" when there are any, then goes on. Closing the question goes nowhere: they are still in the block.
function askTyped(id, root, onward) {
  const rows = typedRows(root), n = rows.length; if (!n) return onward();
  const names = new Map(); rows.forEach(r => { const x = r.closest('.sets').dataset.name; names.set(x, (names.get(x) || 0) + 1); });
  sheet(`<div class="sheet-h"><h2>Count ${n === 1 ? 'this set' : `these ${n} sets`}?</h2></div><p class="m0">You typed ${n === 1 ? 'a number' : 'numbers'} but didn't tap ✓.</p>
    <div class="list mt10">${[...names].map(([x, k]) => `<div class="hrow"><div class="t"><b>${esc(x)}</b></div><span>${k} ${k === 1 ? 'set' : 'sets'}</span></div>`).join('')}</div>
    <div class="stack mt10"><button class="btn primary wide" id="typedYes">Yes, count ${n === 1 ? 'it' : 'them'}</button><button class="btn wide" id="typedNo">No, leave ${n === 1 ? 'it' : 'them'} out</button></div>`);
  const answer = yes => {
    closeSheet();
    if (yes) { rows.forEach(r => markSet(r, true)); Sfx.click(); if (rows.some(r => r.closest('.sets').dataset.test)) redrawBlocks(id); }   // an On-Ramp test sets the reps further on
    else rows.forEach(r => leftOut.add(setKey(r)));
    onward();
  };
  $('#typedYes').addEventListener('click', () => answer(true)); $('#typedNo').addEventListener('click', () => answer(false));
}
let mainAt = 0;
function mainAct(id) {
  if (Date.now() - mainAt < 700) return;   // a double tap is one tap: the button already names the next step
  mainAt = Date.now();
  const st = blockStates(id), a = nextAct(id, st), sec = $$('#view .blocks > .blk')[atBlk(id, st)]; Haptic.tap();
  if (a.act === 'combine') return go('#combine');
  // leaving a block asks about the sets in it, finishing asks about the whole workout
  const step = () => mainStep(id, st, a, sec), root = a.act === 'finish' ? $('#view') : a.act === 'next' ? sec : null;
  return root ? askTyped(id, root, step) : step();
}
function mainStep(id, st, a, sec) {
  const secs = $$('#view .blocks > .blk');
  if (a.act === 'finish') { if (nothingLogged(id)) return finishEarly(id); if (sec) tickBlk(id, sec); return finishSession(id); }
  if (a.act === 'next' && sec) { tickBlk(id, sec); if (sec.querySelector('.tres')) redrawBlocks(id, sec); }   // a result fills in numbers further down
  if (a.act === 'next' && sec) blkHit(sec);
  const to = a.act === 'next' ? secs[a.nx] : secs[st.indexOf(false)];
  if (S.timer && to) { const n = nextSet(to); S.timer.label = n ? setName(n) : 'Rest'; save(); Rest.draw(); }   // a rest still running names the set in the new block
  sessMark(id, to ? to.dataset.bk : ''); Sfx.click();
  secs.forEach(x => delete x.dataset.touched);
  if (to) openOnly(to);
  refreshBlocks(id); drawElapsed(id); toBlk(to || curBlk());
}
// Opens one block and folds the first unfinished one, when that is another.
function openOnly(sec) {
  const c = $$('#view .blocks > .blk').find(x => x !== sec && x.classList.contains('cur'));
  if (c) { c.dataset.touched = '1'; c.classList.remove('open'); }
  sec.dataset.touched = '1'; sec.classList.add('open');
}
// Undoing a finished session clears its block ticks and its clock. Checked sets and typed numbers stay in the log.
function clearProgress(id) {
  const o = own(S.logs, id) ? S.logs[id] : null;
  if (o) { delete o._bd; if (!Object.keys(o).some(k => !k.startsWith('_'))) delete S.logs[id]; }
  for (const asked of [leftOut, weightAsked]) asked.forEach(k => { if (k.startsWith(id + '|')) asked.delete(k); });   // a fresh start asks again
  letGo(x => x === id); delete S.settings.feel[id]; if (sessUi(id)) delete S.settings.ui.sess;
}
const clearAllDone = () => { leftOut.clear(); weightAsked.clear(); const u = S.settings.ui.sess; new Set([...Object.keys(S.done), ...(u ? [u.id] : [])]).forEach(clearProgress); letGo(() => true); S.done = {}; S.settings.feel = {}; S.settings.from = ''; };
// Nothing checked off, in a workout that has sets to check, or that was only started a moment ago (v1.19.0).
function nothingLogged(id) {
  const o = own(S.logs, id) ? S.logs[id] : {}, t0 = sessStart(id);
  if (Object.keys(o).some(k => !k.startsWith('_') && Array.isArray(o[k]) && o[k].some(x => x && x.ok)) || S.tests.some(t => t.sid === id)) return false;
  return $$('#view .blocks .chk').length > 0 || (t0 > 0 && Date.now() - t0 < 60e3);
}
function finishEarly(id) {
  const n = blockStates(id).filter((x, i) => !x && !isOptional(SESS[id].day.blocks[i])).length;
  const none = nothingLogged(id); if (!n && !none) return finishSession(id);
  const v = $('#view'), did = !v.querySelector('.blocks .chk'), what = v.querySelector('.blocks .set') ? "checked off a set" : "saved a result";   // did: nothing in it to check off
  const left = n === 1 ? '1 block isn\'t done yet' : `${n} blocks aren't done yet`;
  sheet(`<div class="sheet-h"><h2>Finish now?</h2></div><p class="m0">${did ? 'Did you do this workout?' : none ? `You haven't ${what}${n ? `, and ${left}` : ''}. Finish only if you did this workout.` : `${left}. What you logged is kept either way.`}</p>
    <div class="stack mt10"><button class="btn primary wide" data-close>Keep going</button><button class="btn wide" id="finishNow">${did ? 'Yes, finish workout' : 'Finish workout'}</button></div>`);
  $('#finishNow').addEventListener('click', () => { closeSheet(); finishSession(id); });
}
function finishSession(id) {
  if (isDone(id)) return;
  S.done[id] = today(); Rest.stop(true); Record.hide(); Sfx.triad(); Haptic.win();
  const saved = flush(); render(); window.scrollTo(0, 0); celebrate(id);
  saved.then(ok => { if (ok === false) $$('.saved-msg').forEach(x => { x.textContent = "This phone couldn't save it. Keep the app open and export a backup in Settings."; }); });
}
// Works the numbers out again after a test, a weigh-in or a weight was typed. The block being typed in is left alone.
function redrawBlocks(id, keep) {
  const s = SESS[id], ctx = sessCtx(s), t = document.createElement('template');
  // the same escaped markup viewSession() prints, read in a template (nothing in one runs)
  t.innerHTML = dayFor(id).blocks.map((b, i) => blockHTML(id, b, ctx, i)).join('') + `<div class="new-hint">${sessHint(ctx)}</div>`;
  const now = $$('#view .blocks > .blk'), next = [...t.content.children];
  now.forEach((sec, i) => { const a = sec.querySelector('.blk-body'), b = next[i] && next[i].querySelector('.blk-body'); if (!b || sec === keep || (a.contains(document.activeElement) && document.activeElement.matches('input'))) return; a.replaceWith(b); paint(b); });
  const h = $('#sHint'), nh = t.content.querySelector('.new-hint'); if (h && nh) h.replaceChildren(...nh.childNodes);
  refreshBlocks(id);
}
const sessCtx = s => ({ light: dayFor(s.id) !== s.day, sick: feelOf(s.id) === 'sick', missing: new Set(), askedAny: new Set(), asked: new Set(), wi: s.wi, lift: null });
function sessHint(ctx) {
  ctx.askedAny.forEach(k => ctx.missing.delete(k));   // the block asks for these itself
  return ctx.missing.size ? `<p class="hint">${missingText(ctx.missing)} <a href="#progress">Add them</a></p>` : '';
}
function viewSession(id) {
  const s = SESS[id]; if (!s) return viewTrain();
  const t = trackOf(s.track), d = s.day;
  const ctx = sessCtx(s);
  const seq = seqOf(id), pos = seq.indexOf(id);
  let body = dayFor(id).blocks.map((b, i) => blockHTML(id, b, ctx, i)).join('');
  const done = isDone(id);
  const sw = esc(JSON.stringify({ cfg: { mode: 'up', label: 'Stopwatch' }, label: 'Stopwatch' }));
  let h = `<div class="s-strip"><div class="row"><button class="back m0" data-back aria-label="Back to Train">‹</button><b class="s-name">${esc(d.day)} · ${esc(d.session)}</b><span class="spacer"></span>
      <button class="icon-btn" data-timer='${sw}' aria-label="Stopwatch">⏱</button><button class="icon-btn" id="sMenu" aria-label="Session options">⋯</button></div>
    <div class="s-sub"><span id="sBlk">Block 1 of ${d.blocks.length}</span> · <span id="sElapsed"></span></div><div class="s-now" id="sNow" role="status" hidden></div>
    <div class="sbar-seg" aria-hidden="true">${d.blocks.map(() => '<i></i>').join('')}</div></div>
    <header class="s-head"><div class="eyebrow">${esc(t.name)}${s.week.label === t.name ? '' : ' · ' + esc(s.week.label)} · Session ${s.n} of ${t.ids.length}</div>
    ${d.objective ? `<p class="obj"><b>Objective:</b> ${linkNames(inline(plainMax(plainRpe(d.objective))))}</p>` : ''}
    ${/^Phantoms Combine/.test(d.session) ? '<a class="btn wide cb-open" href="#combine">Open the Combine clock and scorer</a>' : ''}
    ${done && burnLine(workoutBurn(id, S.done[id])) ? `<p class="burn-line">${esc(burnLine(workoutBurn(id, S.done[id])))}</p>` : ''}
    ${done ? `<div class="row wrap6"><span class="pill">✓ Completed ${fmtDate(S.done[id])}</span><span class="saved-msg">Saved on this phone</span></div>` : ''}</header>`;
  if (s.was && dayVersions(s.was).includes(d)) h += '<p class="hint">You logged this before the program changed, so it shows the workout you did.</p>';
  h += `<div id="sHint">${sessHint(ctx)}</div>`;
  h += feelHTML(id) + `<div class="blocks">${body}</div>`;
  h += `<section class="blk mt10"><h3>Cool-Down (2 min)</h3><p class="m0">Easy breathing and a short stretch, until your heart rate comes down.</p><label class="f">Notes<textarea class="notes" id="sNotes" placeholder="How did it go?">${esc(S.notes[id] || '')}</textarea></label></section>${done ? '' : '<div class="early"><button class="linkbtn" id="early">Finish early</button></div>'}`;
  h += `<div class="complete-bar">${done
    ? `<div class="row"><button class="btn wide" id="undo">Reset this session</button>${seq[pos + 1] ? `<a class="btn primary" href="#s/${seq[pos + 1]}">Next →</a>` : ''}</div>`
    : `<button class="btn primary wide" id="mainAct" data-act="start">Start workout</button>`}</div>`;
  return h;
}
// ⋯: screen on, auto rest, and moving to the previous or next session.
function sessionMenu(id) {
  const seq = seqOf(id), pos = seq.indexOf(id), pv = seq[pos - 1], nx = seq[pos + 1];
  sheet(`<div class="sheet-h"><h2>Session options</h2><button class="btn small" data-close>Close</button></div>
    <div class="stack"><button class="btn wide tgl" id="awake" aria-pressed="${!!S.settings.keepAwake}">Screen stays on: ${S.settings.keepAwake ? 'On' : 'Off'}</button>
    <button class="btn wide tgl" id="autorest" aria-pressed="${!!S.settings.autoRest}">Auto rest timer: ${S.settings.autoRest ? 'On' : 'Off'}</button>
    <div class="grid2">${pv ? `<a class="btn" href="#s/${pv}" data-close>← Previous</a>` : '<span></span>'}${nx ? `<a class="btn" href="#s/${nx}" data-close>Skip to next →</a>` : ''}</div></div>`);
  const sb = $('#sheetBody');
  const aw = sb.querySelector('#awake'), ar = sb.querySelector('#autorest');
  aw.addEventListener('click', () => { S.settings.keepAwake = !S.settings.keepAwake; save(); if (S.settings.keepAwake) Awake.on('page').then(ok => { if (!ok && !Awake.supported()) toast('This phone can\'t hold the screen on from a web app. Set Auto-Lock to Never while you train.'); }); else Awake.off('page'); aw.setAttribute('aria-pressed', S.settings.keepAwake); aw.textContent = `Screen stays on: ${S.settings.keepAwake ? 'On' : 'Off'}`; });
  ar.addEventListener('click', () => { S.settings.autoRest = !S.settings.autoRest; save(); ar.setAttribute('aria-pressed', S.settings.autoRest); ar.textContent = `Auto rest timer: ${S.settings.autoRest ? 'On' : 'Off'}`; });
}
function missingText(m) {
  const w = [];
  if (m.has('1rm')) w.push('your one-rep maxes'); if (m.has('goal')) w.push('your Strength Ladder goals'); if (m.has('two')) w.push('a 2-mile time');
  if (m.has('pull')) w.push('a pull-up max'); if (m.has('pt')) w.push('push-up and sit-up scores'); if (m.has('combine')) w.push('a Combine result');
  if (m.has('bw')) w.push('your bodyweight'); if (m.has('ruck')) w.push('a ruck test'); if (m.has('ort')) w.push('your On-Ramp Week 1 tests');
  return `Log ${w.join(', ').replace(/, ([^,]*)$/, ' and $1')} and the app fills in the numbers for this workout.`;
}
// Where a sticky bar stops: right under the top bar.
function underTopBar(el) { const hd = $('header.top'); if (hd && el && hd.offsetHeight) el.style.setProperty('top', Math.max(0, hd.offsetHeight - 1) + 'px'); }
AFTER.s = id => {
  const v = $('#view');
  // After a check mark: a finished block folds and the next one comes to the top, otherwise the next set is pointed out.
  const setDone = (sec, b, left = true) => {
    const was = curBlk(), i = +sec.dataset.bi, st = blockStates(id); if (left && st[i]) delete sec.dataset.touched;   // its last set: it folds, also when the big button opened it
    refreshBlocks(id);
    if (!isDone(id)) { sessMark(id, st[i] ? '' : sec.dataset.bk); drawBar(id, st); }
    if (left && st[i]) blkHit(sec);
    if (was === sec && curBlk() && curBlk() !== sec) toBlk(curBlk());
    else if (!isDone(id) && !st[i] && b.classList.contains('on')) { toNext(b); restNext(sec); }
  };
  if (S.settings.keepAwake) Awake.on('page');
  refreshBlocks(id); drawElapsed(id);
  // the strip sits right under the top bar, whatever its height (notch, text size)
  underTopBar($('.s-strip'));
  sTick = setInterval(() => drawElapsed(id), 1000);
  v.addEventListener('click', e => {
    const b = e.target.closest('button, .ex-link');
    if (e.target.closest('.cb-open') && !isDone(id)) { const c = v.querySelectorAll('.blocks > .blk')[SESS[id].day.blocks.findIndex(isCombineBlk)]; if (c) sessMark(id, c.dataset.bk); return; }
    if (!b) { const h = e.target.closest('[data-open]'); if (h) { const sec = h.closest('.blk'); sec.dataset.touched = '1'; const o = sec.classList.toggle('open'); if (sessStarted(id) && !isDone(id)) { sessMark(id, o ? sec.dataset.bk : ''); drawBar(id, blockStates(id)); } } return; }
    if (b.dataset.back !== undefined) { trainTrack = SESS[id].track; go(b.dataset.back || '#train'); }
    else if (b.dataset.bd !== undefined) {
      const o = S.logs[id] = S.logs[id] || {}; o._date = o._date || today(); o._bd = o._bd || {};
      if (o._bd[b.dataset.bd]) delete o._bd[b.dataset.bd]; else o._bd[b.dataset.bd] = true;
      if (!Object.keys(o._bd).length) delete o._bd;
      save(); const sec = b.closest('.blk'); delete sec.dataset.touched; const u = sessUi(id); if (u && u.bk === sec.dataset.bk) sessMark(id); refreshBlocks(id); if (own(o, '_bd') && o._bd[b.dataset.bd]) blkHit(sec); Haptic.tap();
    }
    else if (b.dataset.feel !== undefined) tapFeel(id, b.dataset.feel);
    else if (b.dataset.ex !== undefined) showExercise(+b.dataset.ex);
    else if (b.dataset.flow !== undefined) showFlow(+b.dataset.flow);
    else if (b.dataset.qflow !== undefined) showQuickFlow(b.dataset.qflow);
    else if (b.dataset.hold !== undefined) holdTimer(b);
    else if (b.dataset.tok) {
      const sec = b.closest('.blk'), box = b.closest('.tres'); Sfx.click(); Haptic.tap();
      if (testRead(box) === null) { toast('Type your result first'); return box.querySelector('input').focus(); }
      if (!testSave(id, box)) return;
      setDone(sec, b);
      redrawBlocks(id, sec);
    }
    else if (b.dataset.f === 'ok') {
      const sec = b.closest('.blk'), box = b.closest('.sets'), r = box.dataset.test && box.querySelector('[data-f=r]');
      if (r && !r.value && !b.classList.contains('on')) { toast('Type how many you did first'); return r.focus(); }
      if (askWeight(b)) return;
      const left = !blockStates(id)[+sec.dataset.bi]; checkSet(b); setDone(sec, b, left);
      if (box.dataset.test) redrawBlocks(id, sec);
    }
    else if (b.dataset.num) numSheet(b.dataset.num, id);
    else if (b.dataset.askok) askSave(b.closest('.ask'), id);
    else if (b.dataset.askg) { S.settings.bracket = S.profile.gender = b.dataset.askg; save(); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); }
    else if (b.dataset.reask) { const w = b.closest('.ask-set'), f = w.nextElementSibling; w.hidden = true; f.hidden = false; f.querySelector('input').focus(); }
    else if (b.id === 'mainAct') mainAct(id);
    else if (b.id === 'early') askTyped(id, v, () => finishEarly(id));
    else if (b.id === 'sMenu') sessionMenu(id);
    else if (b.id === 'undo') confirmTap(b, 'Tap again to reset', () => { delete S.done[id]; clearProgress(id); save(); render(); toast('Session reset'); });
  });
  // back in a workout under way: the block they were in is open, under the strip
  if (sessStarted(id) && !isDone(id)) {
    const u = sessUi(id), sec = (u && u.bk && v.querySelector(`.blk[data-bk="${u.bk}"]:not(.done)`)) || curBlk();
    if (sec) { if (sec !== curBlk()) openOnly(sec); if (sec.previousElementSibling) setTimeout(() => { if (sec.isConnected && !document.body.classList.contains('typing')) toBlk(sec); }, 0); }
  }
  v.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.ask')) { e.preventDefault(); askSave(e.target.closest('.ask'), id); } });
  v.addEventListener('change', e => { if (e.target.closest('.set')) storeSet(e.target.closest('.set')); const b = e.target.closest('.sets[data-test]'); if (b) redrawBlocks(id, b.closest('.blk')); });
  v.addEventListener('focusin', keepInView);
  v.addEventListener('focusout', e => { const b = e.target.closest('.tres'); if (!b || b.contains(e.relatedTarget)) return; testSave(id, b); if (!isDone(id)) drawBar(id, blockStates(id)); });
  v.addEventListener('input', e => { if (e.target.closest('.set')) storeSet(e.target.closest('.set'), true); if (e.target.id === 'sNotes') { S.notes[id] = e.target.value; save(); } });
};
// A barbell set with no weight, typed or suggested, asks for one: once per lift, and a second tap checks the set without it (v1.32.0).
const weightAsked = new Set();
const isBarbell = name => { const i = exIndex(name), eq = (i != null && TY.exercises[i].eq) || []; return eq.length === 1 && eq[0] === 'Barbell'; };   // a barbell and nothing else: pull-ups and cable work can go without a weight
function askWeight(b) {
  const row = b.closest('.set'), box = b.closest('.sets'), w = row.querySelector('[data-f=w]'), key = `${box.dataset.sid}|${box.dataset.key}`;
  if (!w || w.value || w.dataset.ph || b.classList.contains('on') || weightAsked.has(key) || !isBarbell(box.dataset.name)) return false;
  weightAsked.add(key); toast('What weight did you use? Or tap ✓ again to skip it.'); w.focus(); return true;
}
// Checks a set or clears its check. Checking fills empty boxes with the suggested numbers.
function markSet(row, on) {
  const b = row.querySelector('.chk');
  if (on) row.querySelectorAll('[data-f=w],[data-f=r],[data-f=t]').forEach(i => { if (!i.value && i.dataset.ph && /^\d+([.:]\d+)?$/.test(i.dataset.ph)) i.value = i.dataset.ph; });
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (on) flash(b);
  storeSet(row);
}
// Every set in this block is checked, and nothing but an optional block is left in the workout.
function lastSet(b) {
  const sid = b.closest('.sets').dataset.sid, open = root => [...root.querySelectorAll('.chk')].some(c => !c.classList.contains('on'));
  if (open(b.closest('.blk'))) return false;
  return own(SESS, sid) ? blockStates(sid).every((done, i) => done || isOptional(SESS[sid].day.blocks[i])) : !open($('#view'));
}
// One tap: check the set, then the rest timer starts, unless that was the last set of the workout.
function checkSet(b) {
  const row = b.closest('.set'), on = !b.classList.contains('on');
  Sfx.click(); Haptic.tap(); markSet(row, on);
  const box = row.closest('.sets'), me = setKey(row);
  if (on && lastSet(b)) { if (S.timer) Rest.stop(true); }
  else if (on && S.settings.autoRest && box.dataset.rest) { Rest.start(Rest.parse(box.dataset.rest), box.dataset.name); if (S.timer) Rest.by = { set: me, end: S.timer.end }; }
  // a double tap (or a mis-tap) unchecks the set: the rest it started goes too, unless the rest was adjusted since
  else if (!on && Rest.by && Rest.by.set === me && S.timer && S.timer.end === Rest.by.end) Rest.stop(true);
}
// typing: still in the box. A number past the limit waits there until they leave it, then the old one comes back (v1.20.0).
function storeSet(row, typing) {
  const box = row.closest('.sets'), sid = box.dataset.sid, key = box.dataset.key, k = +row.dataset.k;
  if (typing) leftOut.delete(setKey(row));
  const get = f => row.querySelector(`[data-f=${f}]`);
  const val = f => (get(f) ? get(f).value.trim() : '');
  let w = val('w'), r = val('r'), tv = val('t'), t = tv ? parseTime(tv, true) : '';
  const logged = (own(S.logs, sid) && Array.isArray(S.logs[sid][key]) && S.logs[sid][key][k]) || {};
  const back = (f, old, msg) => { const i = get(f), v = i.dataset.was ?? old ?? ''; if (!typing) { i.value = v; toast(`${msg}.${v ? ` Back to ${v}.` : ''}`); } return v; };
  if (w && (!isFinite(+w) || !inRange(+fromW(w), 'weight'))) w = back('w', showW(logged.w ?? ''), `Weight must be 0–${showW(2000)} ${U()}`);
  if (r && (isNaN(+r) || !inRange(+r, 'reps'))) r = back('r', logged.r, 'Reps must be 0–1000');
  if (r) r = String(Math.round(+r) || 0);   // reps are whole numbers: "8.0", "0x8" or "1e1" never land in the log as typed
  if (tv && (t == null || isNaN(t) || !inRange(t, 'time'))) t = '';   // half-typed times wait until they read like 0:45
  S.logs[sid] = S.logs[sid] || {}; S.logs[sid]._names = S.logs[sid]._names || {}; S.logs[sid]._date = S.logs[sid]._date || today();
  S.logs[sid]._names[key] = box.dataset.name;
  if (w || r || t || row.querySelector('.chk').classList.contains('on')) askPersist();   // the first real set: a good moment to ask the browser to keep the data
  const arr = S.logs[sid][key] = S.logs[sid][key] || [];
  for (let i = 0; i < k; i++) if (!arr[i]) arr[i] = {};   // no gaps when set 3 is logged before set 2
  const ok = row.querySelector('.chk').classList.contains('on');
  const before = arr[k] || {};
  // a box this movement no longer shows keeps what was typed in it before (v1.9.2)
  const kept = (f, v) => get(f) ? v : before[f] ?? '';
  arr[k] = { w: kept('w', fromW(w)), r: kept('r', r), t: kept('t', t), ok, at: ok ? (before.at || Date.now()) : '' };
  save(); carrySets(box);
  // only announce a PR when the set is checked off, so typing doesn't fire alerts on every keystroke
  if (ok && (!before.ok || before.w !== arr[k].w || before.r !== r)) { const pr = findPR(box.dataset.name, +arr[k].w, +r, sid, key, k); if (pr) { row.classList.add('pr'); const m = sessPRs.get(sid) || new Map(); if (firstRecord(sid, box.dataset.name)) Record.show(box.dataset.name, pr.big, pr.sub); /* the first record of a lift gets the banner; later sets only the PR mark */ m.set(box.dataset.name, { w: +arr[k].w || 0, r: +r }); sessPRs.set(sid, m); } }
}
// Volume and sets checked in one session's logs.
function sessVolume(sid) {
  const o = own(S.logs, sid) ? S.logs[sid] : null; let vol = 0, sets = 0;
  if (o) for (const k of Object.keys(o)) if (!k.startsWith('_') && Array.isArray(o[k])) for (const x of o[k]) if (x && x.ok) { sets++; vol += Math.max(0, +x.w || 0) * Math.max(0, +x.r || 0); }
  return { vol: Math.round(vol), sets };
}
// The finish summary (v1.9.0): time, about kcal, sets, new PRs, volume against the same day last week, notes, what's next.
function celebrate(id) {
  const seq = seqOf(id), nx = seq[seq.indexOf(id) + 1], s = SESS[id], t = trackOf(s.track);
  const w = workoutBurn(id, S.done[id]), t0 = sessStart(id), el = t0 ? (Date.now() - t0) / 1000 : 0;
  const sec = el > 0 && el < 6 * 3600 ? el : 0, quick = sec > 0 && sec < 60;   // the real time, never the planned one
  const v = sessVolume(id), prev = seq[seq.indexOf(id) - 5], pv = prev ? sessVolume(prev).vol : 0;
  const pct = v.vol && pv ? Math.round((v.vol - pv) / pv * 100) : null;
  const prs = [...(sessPRs.get(id) || new Map()).entries()];
  const res = S.tests.filter(x => x.sid === id).map(x => [TESTS[x.type].label, fmtVal(x.type, x.value)]).concat(S.combine.filter(x => x.sid === id).slice(-1).map(x => ['Phantoms Combine', `${x.tot} / 36`]));
  const stat = (big, unit, lbl) => `<div class="sum-stat"><b class="big-v">${big}${unit ? `<small> ${unit}</small>` : ''}</b><span>${lbl}</span></div>`;
  sheet(`<div class="sheet-h"><h2>Workout done</h2><button class="btn small" data-close>Close</button></div><p class="saved-msg" role="status">Done. Saved on this phone.</p>${weekRow(id)}
    <section class="card sum-card"><div class="eyebrow">${esc(t.name)}${t.weeks.length > 1 ? ' · ' + esc(s.week.label) : ''} · Session ${s.n}</div><h3 class="m0">${esc(s.day.session)}</h3>
      <div class="sum-row">${stat(quick ? 'Under 1' : sec ? Math.round(sec / 60) : '—', sec ? 'min' : '', 'Time')}${stat(w && w.kcal && !quick ? '~' + w.kcal.toLocaleString('en-US') : '—', '', w && w.need ? 'kcal (needs a weigh-in)' : 'kcal (est.)')}${res.length && !v.sets ? stat(res.length, '', res.length === 1 ? 'Result' : 'Results') : stat(v.sets, '', 'Sets')}</div></section>
    ${res.length ? `<section class="card mt10"><span class="eyebrow">Saved to Progress</span><div class="list">${res.map(([n, x]) => `<div class="hrow"><div class="t"><b>${esc(n)}</b></div><span>${esc(x)}</span></div>`).join('')}</div></section>` : ''}
    ${prs.length ? `<section class="card mt10"><span class="eyebrow">New PRs</span><div class="list">${prs.map(([n, x]) => `<div class="hrow"><span class="pr-tag">PR</span><div class="t"><b>${esc(n)}</b></div><span>${x.w ? esc(showW(x.w)) + ' × ' : ''}${esc(x.r)}${x.w ? '' : ' reps'}</span></div>`).join('')}</div></section>` : ''}
    ${v.vol ? `<div class="card row mt10"><span>Volume</span><span class="spacer"></span><b>${esc(showW(v.vol))} ${U()}</b>${pct != null ? `<span class="${pct >= 0 ? 'c-ok' : 'muted'} ml8">${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct)}% vs last week</span>` : ''}</div>` : ''}
    <label class="f mt10">How did it go? (optional)<textarea class="notes" id="sumNotes">${esc(S.notes[id] || '')}</textarea></label>
    ${nx ? `<a class="btn primary wide" href="#s/${nx}" data-close>Next: ${esc(SESS[nx].day.day)} · ${esc(SESS[nx].day.session)}</a>` : ''}
    <a class="btn wide" href="#train" data-close>Back to Train</a>`);
  const n = $('#sumNotes'); if (n) n.addEventListener('input', () => { S.notes[id] = n.value; save(); const pn = $('#sNotes'); if (pn) pn.value = n.value; });
}
/* ======================= EXERCISE / FLOW SHEETS ======================= */
function sheet(html) {
  const d = $('#sheet'); $('#sheetBody').innerHTML = html; paint($('#sheetBody'));
  if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } sheetGuard(); }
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
  if (e.qflow) return showQuickFlow(e.qflow);
  if (e.flow != null) return showFlow(e.flow);
  sheet(`<div class="sheet-h"><h2>${esc(e.title)}</h2><button class="btn small" data-close>Close</button></div>
    ${figure(e.title)}
    ${e.mus && e.mus.length ? `<div class="eyebrow">${esc(e.mus.join(', '))}</div>` : ''}
    ${hasHistory(e.title) ? `<button class="btn small" data-prog="${esc(e.title)}">See my progress</button>` : ''}${md(e.md)}`);
}
function showFlow(i) {
  const f = TY.flows[i]; if (!f) return;
  if (f.pick) return pickFlow(f.kind, false);
  sheet(`<div class="sheet-h"><h2>${esc(f.title)}</h2><button class="btn small" data-close>Close</button></div>${f.n ? md(f.md) : linkNames(md(f.md))}`);
}
// k is "Hip 2", or "Hip" for the list.
function showQuickFlow(k) {
  const [kind, n] = String(k).split(' '), f = flowOf(kind, n);
  if (!f) return pickFlow(kind, true);
  sheet(`<div class="sheet-h"><h2>Quick ${esc(flowName(f))}: ${esc(f.sub)}</h2><button class="btn small" data-close>Close</button></div>
    ${f.steps ? '' : '<p class="m0">Three movements, one round.</p>'}${md(flowMd(f, true))}`);
}
function pickFlow(kind, quick) {
  const list = FLOWS.filter(f => f.kind === kind); if (!list.length) return;
  sheet(`<div class="sheet-h"><h2>${quick ? 'Quick ' : ''}${esc(kind)} Flow</h2><button class="btn small" data-close>Close</button></div>
    <p class="m0">Pick any one${kind === 'Deep' ? ', about 10 minutes.' : ', one round.'}</p>
    <div class="list mt10">${list.map(f => `<button class="li" ${quick ? `data-qflow="${f.kind} ${f.n}"` : `data-flow="${flowIndex(f.kind, f.n)}"`}><div class="t"><b>${esc(flowName(f))}</b><span>${esc(f.sub)}</span></div><span class="chev">›</span></button>`).join('')}</div>`);
}

// Tapping a number selects all of it, so the next digits replace it (v1.20.0). The tap itself puts the cursor back in, so it selects once more
// after the click. A second tap in the same box places the cursor as usual.
document.addEventListener('focusin', e => {
  const i = e.target; if (!i.matches('input[inputmode="decimal"], input[inputmode="numeric"]')) return;
  i.dataset.was = i.value; if (!i.value) return;
  try { i.select(); } catch (x) { } i.addEventListener('click', () => { try { i.select(); } catch (x) { } }, { once: true });
});
document.addEventListener('focusout', e => { if (e.target.dataset) delete e.target.dataset.was; });
// When the number pad opens, scroll the active set row to the middle of what's left of the screen.
function keepInView(e) {
  if (!e.target.matches('input, textarea')) return;
  document.body.classList.add('typing');
  const el = e.target.closest('.set, .tres') || e.target;
  // not when the box was left by then: a quick ✓ has already moved on to the next set
  setTimeout(() => { if (typeof el.scrollIntoView !== 'function' || !el.isConnected || document.activeElement !== e.target) return; try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) { try { el.scrollIntoView(); } catch (y) { } } }, 300);
}
document.addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement || !document.activeElement.matches('input, textarea, select')) document.body.classList.remove('typing'); }, 50));

// The ⏱ on a timed set: counts down the target (both sides when the work says "each side"), then fills in that set.
function holdTimer(b) {
  const box = b.closest('.sets'), k = +b.dataset.hold, row = b.closest('.set');
  const ph = (row.querySelector('[data-f=t]') || {}).dataset?.ph || '';
  const secs = parseTime(ph || b.dataset.secs, true); if (!secs) return;
  const each = /each side|each leg|each hand/i.test(box.closest('.ex')?.querySelector('.ex-sub')?.textContent || '');
  const cfg = each ? { mode: 'int', work: secs, rest: 5, rounds: 2, label: `${mmss(secs)} each side` } : { mode: 'down', secs, label: `${mmss(secs)} hold` };
  Clock.start(cfg, `${box.dataset.name} · set ${k + 1}`, { sid: box.dataset.sid, key: box.dataset.key, k, name: box.dataset.name, ...(row.querySelector('[data-f=t]') ? {} : { chk: true }) });   // chk: only check the set, log no time
  Clock.play();
}
