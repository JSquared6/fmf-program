/* FMF Program · More tab and the libraries: gut checks, Hotel WODs, WOD Library, exercises, flows, glossary. */
'use strict';

/* ======================= MORE + LIBRARY ======================= */
function viewMore() {
  const libs = [['gut', 'Gut Check Library', `${TY.gut.groups.reduce((a, g) => a + g.items.length, 0)} gut checks`, COLORS.gut], ['hotel', 'Hotel WODs', 'TDY, travel, and vacation', COLORS.hotel], ['wod', 'WOD Library', `${TY.wods.groups.reduce((a, g) => a + g.items.length, 0)} standalone WODs`, COLORS.wod]];
  return `<a class="li" href="#my" style="margin-top:4px;border-left:6px solid var(--accent)"><div class="t"><b>My Workouts</b><span>${S.routines.length ? `${S.routines.length} saved · build, edit, and run your own` : 'Build your own workouts from the exercise library'}</span></div><span class="chev">›</span></a>
  <div class="sec-h"><h2>Library</h2></div><div class="list">
    ${libs.map(([k, t, s, c]) => `<a class="li" href="#lib/${k}" style="border-left:6px solid ${c}"><div class="t"><b>${t}</b><span>${s}</span></div><span class="chev">›</span></a>`).join('')}
    <a class="li" href="#ex"><div class="t"><b>Exercise Guide</b><span>How to do every movement in the program</span></div><span class="chev">›</span></a>
    <a class="li" href="#info/subs"><div class="t"><b>Equipment Substitutions</b><span>Same job, different tool</span></div><span class="chev">›</span></a>
    <a class="li" href="#flows"><div class="t"><b>Mobility Flows</b><span>Hip, Upper, and Run flows, quick flows, weekend routine</span></div><span class="chev">›</span></a>
    <a class="li" href="#info/tests"><div class="t"><b>Tests &amp; Testing Calendar</b><span>Protocols and when you test</span></div><span class="chev">›</span></a>
    <a class="li" href="#info/nutrition"><div class="t"><b>Nutrition Guide</b><span>Calories, protein, rate of change</span></div><span class="chev">›</span></a>
    <a class="li" href="#glossary"><div class="t"><b>Glossary</b><span>${TY.glossary.length} terms</span></div><span class="chev">›</span></a></div>
  <div class="sec-h"><h2>The Book</h2></div><div class="booklinks" style="margin-top:0">${bookButtons()}</div>
  <div class="sec-h"><h2>App</h2></div><div class="list">
    <button class="li" id="mShare"><div class="t"><b>Share with a friend</b><span>Send the link or show a QR code</span></div><span class="chev">›</span></button>
    ${isStandalone() ? '' : deferredInstall ? `<button class="li" id="mInstall"><div class="t"><b>Install on this phone</b><span>Adds it to your home screen</span></div><span class="chev">›</span></button>` : isIOS() ? `<div class="li"><div class="t"><b>Install on this phone</b><span>In Safari: tap Share, then Add to Home Screen</span></div></div>` : ''}
    ${isStandalone() ? '' : `<button class="li" id="mTip"><div class="t"><b>How to save it as an app</b><span>Home screen steps for your phone</span></div><span class="chev">›</span></button>`}
    <a class="li" href="#settings"><div class="t"><b>Settings, Backup &amp; About</b><span>Units, bracket, theme, backup, start over, app version</span></div><span class="chev">›</span></a></div>
  <p class="muted" style="font-size:12px;margin-top:18px">${esc(TY.title)} · ${esc(TY.author)} · App ${APP_VERSION}. Everything you log stays on this phone.</p>`;
}
AFTER.more = () => {
  const tp = $('#mTip'); if (tp) tp.addEventListener('click', () => firstTip(true));
  $('#mShare').addEventListener('click', share);
  const i = $('#mInstall'); if (i) i.addEventListener('click', async () => { if (!deferredInstall) return; deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch (e) { } deferredInstall = null; render(); });
};
const LIBS = { gut: { name: 'Gut Check Library', data: () => TY.gut, color: COLORS.gut }, hotel: { name: 'Hotel WODs', data: () => TY.hotel, color: COLORS.hotel }, wod: { name: 'WOD Library', data: () => TY.wods, color: COLORS.wod } };
// One timer per lettered part ("**C. 20 Leg Blasters · For Time**") that reads as timed, plus a stopwatch for the whole workout.
function libTimers(it, k) {
  const parts = it.md.split(/\n(?=\*\*[A-Z]\. )/).filter(p => /^\*\*[A-Z]\. /.test(p));
  const out = [];
  parts.forEach(p => {
    const title = (p.match(/^\*\*[A-Z]\. ([^*]+)\*\*/) || [])[1] || ''; if (/warm-up|tribute|flow|cool/i.test(title)) return;
    const rounds = +((p.match(/Rounds?:\s*(\d+)/i) || [])[1] || 0) || null;
    const c = detectTimer(p.replace(/\*\*/g, ''), { rounds, rest: (p.match(/Rest:\s*([^\n]+)/i) || [])[1] });
    if (c && !(c.mode === 'up' && out.some(x => x.c.mode === 'up'))) out.push({ c, title: title.trim() });
  });
  if (!out.some(x => x.c.mode === 'up')) out.push({ c: { mode: 'up', label: 'Stopwatch' }, title: k === 'gut' ? 'Whole gut check, for time' : 'Stopwatch' });
  out.forEach(x => { if (/^(how it works|the work|workout)$/i.test(x.title) || !x.title) x.title = k === 'gut' ? 'Whole gut check, for time' : 'Stopwatch'; });
  return out.map(x => `<div class="blk-timer">${timerBtn(x.c, x.title)}<span class="muted">${esc(cfgSummary(x.c))}</span></div>`).join('');
}
function viewLib(k, gi, ii) {
  const L = LIBS[k]; if (!L) return viewMore(); const D = L.data();
  if (gi != null && ii != null) {
    const g = D.groups[+gi], it = g && g.items[+ii]; if (!it) return viewLib(k);
    const id = `${k}-${gi}-${ii}`, dates = S.libDone[id] || [];
    const ctx = { missing: new Set(), wi: 0, lift: null };
    return `<button class="back" data-back="#lib/${k}">← ${esc(L.name)}</button>
      <header class="s-head" style="--c:${L.color === '#2B2B2B' ? 'var(--khaki)' : L.color}"><div class="eyebrow">${esc(g.group)}</div><h1>${esc(it.title)}</h1>
      ${dates.length ? `<span class="pill" style="background:var(--ok);color:var(--ok-fg)">✓ Done ${dates.length}× · last ${fmtDate(dates[dates.length - 1])}</span>` : ''}</header>
      <div class="lib-timers">${libTimers(it, k)}</div>
      <div class="card">${md(it.md, ctx)}</div>
      <div class="complete-bar"><div class="row"><button class="btn" id="libLift">+ Log a lift</button><button class="btn ok" style="flex:1" id="libDone">✓ Done today</button></div></div>`;
  }
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>${esc(L.name)}</h2></div>
    <details class="card" style="margin:10px 0"><summary><b>How to use it</b></summary>${md(D.about)}</details>
    ${D.groups.map((g, gi) => `<div class="sec-h"><h2 style="font-size:18px">${esc(g.group)}</h2></div><div class="list">${g.items.map((it, ii) => {
      const id = `${k}-${gi}-${ii}`, n = (S.libDone[id] || []).length;
      const m = it.md.match(/\*\*Expect:\*\*\s*([^\n]+)|\*\*Objective:\*\*\s*([^\n]+)/);
      return `<a class="li ${n ? 'done' : ''}" href="#lib/${k}/${gi}/${ii}"><div class="t"><b>${esc(it.title)}</b><span>${esc(m ? (m[1] || m[2]) : '')}</span></div><span class="chev">›</span></a>`;
    }).join('')}</div>`).join('')}`;
}
AFTER.lib = (k, gi, ii) => {
  const v = $('#view');
  v.addEventListener('click', e => { const b = e.target.closest('[data-back]'); if (b) go(b.dataset.back); });
  const d = $('#libDone'); if (d) d.addEventListener('click', () => { const id = `${k}-${gi}-${ii}`; (S.libDone[id] = S.libDone[id] || []).push(today()); save(); render(); toast('Logged as done today'); });
  const l = $('#libLift'); if (l) l.addEventListener('click', liftForm);
};
let exFilter = { q: '', mus: '', eq: '' };
function viewExercises() {
  const seen = new Set();
  const items = TY.exercises.map((e, i) => ({ ...e, i })).filter(e => { const k = e.title.toLowerCase(); if (seen.has(k) || e.md.length < 40 || /^(how to|the rules|what|why|when|which|sets|rest|progress)/i.test(e.title)) return false; seen.add(k); return true; });
  const MUS = ['Legs', 'Chest', 'Back', 'Shoulders', 'Arms', 'Trunk', 'Conditioning', 'Running', 'Mobility'];
  const EQ = ['Barbell', 'Kettlebell', 'Dumbbell', 'Sandbag', 'Cable', 'Pull-Up Bar', 'Bodyweight'];
  const chips = (list, k) => `<div class="chips" role="group" aria-label="${k === 'mus' ? 'Muscle group' : 'Equipment'}">${list.map(x => `<button class="chip" data-f="${k}" data-v="${x}" aria-pressed="${exFilter[k] === x}">${x}</button>`).join('')}</div>`;
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Exercise Guide</h2><p>${items.length} movements from the book. Tap one for how to do it.</p></div>
    <input type="search" class="search" id="exQ" placeholder="Search exercises" value="${esc(exFilter.q)}" style="margin-top:10px" autocomplete="off">
    <div class="eyebrow" style="margin:4px 0 6px">Muscle group</div>${chips(MUS, 'mus')}
    <div class="eyebrow" style="margin:10px 0 6px">Equipment</div>${chips(EQ, 'eq')}
    <p class="muted" id="exCount" style="font-size:13px;margin:10px 0 6px"></p>
    <div class="list" id="exList">${items.map(e => `<button class="li" data-ex="${e.i}" data-k="${esc((e.title + ' ' + (e.mus || []).join(' ') + ' ' + (e.eq || []).join(' ')).toLowerCase())}" data-mus="${esc((e.mus || []).join('|'))}" data-eq="${esc((e.eq || []).join('|'))}"><div class="t"><b>${esc(e.title)}</b><span>${esc([(e.mus || []).join(', '), (e.eq || []).join(', ')].filter(Boolean).join(' · ') || 'How to do it')}</span></div><span class="chev">›</span></button>`).join('')}</div>
    <p class="empty" id="exNone" hidden>No exercise matches. Clear a filter.</p>
    <a class="li" href="#info/subs" style="margin-top:14px"><div class="t"><b>Equipment Substitutions</b><span>Missing a hex bar, cables, kettlebells, a sandbag, or a vest?</span></div><span class="chev">›</span></a>`;
}
AFTER.ex = () => {
  const v = $('#view'), q = $('#exQ');
  const filt = () => {
    const s = exFilter.q.toLowerCase().trim(); let n = 0;
    $$('#exList .li').forEach(li => {
      const ok = (!s || li.dataset.k.includes(s)) && (!exFilter.mus || li.dataset.mus.split('|').includes(exFilter.mus)) && (!exFilter.eq || li.dataset.eq.split('|').includes(exFilter.eq));
      li.hidden = !ok; if (ok) n++;
    });
    $('#exCount').textContent = `${n} shown`; $('#exNone').hidden = n > 0;
  };
  q.addEventListener('input', () => { exFilter.q = q.value; filt(); }); filt();
  v.addEventListener('click', e => {
    const c = e.target.closest('.chip'); if (c) { const k = c.dataset.f; exFilter[k] = exFilter[k] === c.dataset.v ? '' : c.dataset.v; $$(`.chip[data-f="${k}"]`).forEach(x => x.setAttribute('aria-pressed', exFilter[k] === x.dataset.v)); filt(); return; }
    const b = e.target.closest('[data-ex]'); if (b) showExercise(+b.dataset.ex);
    const bk = e.target.closest('[data-back]'); if (bk) go(bk.dataset.back);
  });
};
function viewFlows() {
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Mobility Flows</h2></div><div class="list" style="margin-top:10px">${TY.flows.map((f, i) => `<button class="li" data-flow="${i}"><div class="t"><b>${esc(f.title)}</b></div><span class="chev">›</span></button>`).join('')}</div>`;
}
AFTER.flows = () => $('#view').addEventListener('click', e => { const b = e.target.closest('[data-flow]'); if (b) showFlow(+b.dataset.flow); const bk = e.target.closest('[data-back]'); if (bk) go(bk.dataset.back); });
function viewGlossary() {
  return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>Glossary</h2></div>
  <input type="search" class="search" id="gQ" placeholder="Search terms" style="margin-top:10px">
  <div class="list" id="gList">${TY.glossary.map(g => `<div class="card" data-k="${esc((g.term + ' ' + g.definition).toLowerCase())}"><b>${esc(g.term)}</b><div style="font-size:14px">${inline(g.definition)}</div></div>`).join('')}</div>`;
}
AFTER.glossary = () => { const q = $('#gQ'); q.addEventListener('input', () => { const s = q.value.toLowerCase().trim(); $$('#gList .card').forEach(c => c.hidden = s && !c.dataset.k.includes(s)); }); $('#view').addEventListener('click', e => { const bk = e.target.closest('[data-back]'); if (bk) go(bk.dataset.back); }); };
function viewInfo(k) {
  const back = `<button class="back" data-back="#more">← More</button>`;
  if (k === 'nutrition') return back + `<div class="cyc-head"><h2>Nutrition</h2></div><div class="card" style="margin-top:10px">${md(TY.nutrition)}</div>`;
  if (k === 'subs') return `<button class="back" data-back="#ex">← Exercise Guide</button><div class="cyc-head"><h2>Equipment Substitutions</h2></div><div class="card" style="margin-top:10px">${md(TY.subs)}</div>`;
  return back + `<div class="cyc-head"><h2>Tests</h2></div><div class="card" style="margin-top:10px">${md(TY.tests.minor)}</div><div class="sec-h"><h2>Testing Calendar</h2></div><div class="card">${md(TY.tests.calendar)}</div>`;
}
AFTER.info = () => $('#view').addEventListener('click', e => { const bk = e.target.closest('[data-back]'); if (bk) go(bk.dataset.back); });
