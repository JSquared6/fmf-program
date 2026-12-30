/* FMF Program · More tab and the libraries: gut checks, Hotel WODs, WOD Library, exercises, flows, glossary. */
'use strict';

/* ======================= MORE + LIBRARY ======================= */
// More is a menu of sections, like a phone's Settings: tap a section to see what's in it.
const libCount = d => d.groups.reduce((a, g) => a + g.items.length, 0);
const MORE_SECTIONS = {
  workouts: {
    title: 'Additional Workouts',
    sub: 'Travel, extra work, and Gut Checks',
    ico: 'dumbbell',
    items: () => [
      {
        href: '#lib/hotel',
        title: 'Hotel WODs',
        sub: `Traveling? ${libCount(TY.hotel)} workouts for a hotel gym`,
        when: 'Away a few days: stay in the program. A week or more: pause and run these.',
      },
      {
        href: '#lib/wod',
        title: 'WOD Library',
        sub: `${libCount(TY.wods)} standalone workouts when you want more`,
        when: 'A rest week, an extra Saturday, or between programs. Never in place of a session.',
      },
      {
        href: '#lib/gut',
        title: 'Gut Checks',
        sub: `${libCount(TY.gut)} benchmarks: 7 in the program, 10 extra`,
        c: 'var(--khaki)',
        when: 'The scheduled ones come up in your Transition Weeks. The others are yours any time.',
      },
    ],
  },
  learn: {
    title: 'Learn the Movements',
    sub: 'Exercise guide, flows, substitutions',
    ico: 'book',
    items: () => [
      { href: '#ex', title: 'Exercise Guide', sub: 'How to do every movement in the program' },
      {
        href: '#flows',
        title: 'Mobility Flows',
        sub: '13 five-minute flows, 3 deep stretch flows',
      },
      { href: '#info/subs', title: 'Equipment Substitutions', sub: 'Same job, different tool' },
    ],
  },
  info: {
    title: 'Program Info',
    sub: 'How it works, tests, nutrition, glossary',
    ico: 'info',
    items: () => [
      {
        href: '#guide',
        title: 'How the program works',
        sub: 'On-Ramp or Entry Week, cycles, Transition Weeks',
      },
      {
        href: '#info/tests',
        title: 'Tests & Testing Calendar',
        sub: 'Protocols and when you test',
      },
      {
        href: '#info/nutrition',
        title: 'Nutrition Guide',
        sub: 'Calories, protein, rate of change',
      },
      { href: '#glossary', title: 'Glossary', sub: `${TY.glossary.length} terms` },
      {
        href: '#info/new',
        title: "What's new",
        sub: `What changed in each update. This is version ${APP_VERSION}.`,
      },
    ],
  },
  manuals: { title: 'Gym Manuals', view: () => viewManuals() }, // opened from the book buttons at the bottom of More, not from the menu
};
const ICO = {
  dumbbell:
    '<path d="M3 10h3v4H3zM18 10h3v4h-3zM6 7h3v10H6zM15 7h3v10h-3zM9 11h6v2H9z" fill="currentColor"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  info: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  me: '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21a8 8 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="2"/>',
  gear: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  build:
    '<path d="M4 20h16M6 16l9-9 3 3-9 9H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  phone:
    '<path d="M7 2.5h10v19H7zM12 6v7M9 10.5l3 3 3-3M10.5 18h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  share:
    '<circle cx="9" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M19 8v6M16 11h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
};
const ico = k =>
  `<span class="mico" aria-hidden="true"><svg viewBox="0 0 24 24">${ICO[k]}</svg></span>`;
function viewMore(sec) {
  const S2 = own(MORE_SECTIONS, sec) ? MORE_SECTIONS[sec] : null;
  if (S2 && S2.view) return S2.view();
  if (S2)
    return `<button class="back" data-back="#more">← More</button><div class="cyc-head"><h2>${esc(S2.title)}</h2></div>
    <div class="list mlist">${S2.items()
      .map(
        it =>
          `<a class="li" href="${it.href}"><div class="t"><b>${esc(it.title)}</b><span>${esc(it.sub)}</span>${it.when ? `<small class="when">${esc(it.when)}</small>` : ''}</div><span class="chev">›</span></a>`,
      )
      .join('')}</div>`;
  const P = S.profile,
    who = P.preferred || [P.first, P.last].filter(Boolean).join(' ');
  return `<div class="page-h"><h1>More</h1></div><div class="list mlist">
    <a class="li" href="#settings/profile">${ico('me')}<div class="t"><b>${who ? esc(who) : 'Your profile'}</b><span>${who ? 'Name, birthday, gender, height' : 'Add your name and details (optional)'}</span></div><span class="chev">›</span></a></div>
  <div class="list mlist grouped">
    <a class="li" href="#my">${ico('build')}<div class="t"><b>My Workouts</b><span>${S.routines.length ? `${S.routines.length} saved · build, edit, and run your own` : 'Build your own from the exercise library'}</span></div><span class="chev">›</span></a>
    ${Object.entries(MORE_SECTIONS)
      .filter(([, x]) => !x.view)
      .map(
        ([k, x]) =>
          `<a class="li" href="#more/${k}">${ico(x.ico)}<div class="t"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></div><span class="chev">›</span></a>`,
      )
      .join('')}</div>
  <div class="list mlist grouped">
    <a class="li" href="#settings">${ico('gear')}<div class="t"><b>Settings &amp; Backup</b><span>Units, theme, reminders, backup, start over</span></div><span class="chev">›</span></a>
    <a class="li" id="mCalories" href="${CALORIE_APP}" target="_blank" rel="noopener">${ico('phone')}<div class="t"><b>Get the FMF Calorie Counter</b><span>Our free food app. Opens in a new window.</span></div><span class="chev" aria-hidden="true">↗</span></a>
    <button class="li" id="mShare">${ico('share')}<div class="t"><b>Share with a friend</b><span>A link and a QR code, free for them too</span></div><span class="chev">›</span></button></div>
  <div class="sec-h minor"><h2>Book and Gym Manuals</h2></div>${bookButtons()}
  <div class="minor-links">
    ${isStandalone() ? '' : deferredInstall ? '<button class="linkbtn" id="mInstall">Install on this phone</button>' : '<button class="linkbtn" id="mTip">How to save it as an app</button>'}
  </div>
  <p class="muted fine">${esc(TY.title)} · ${esc(TY.author)} · App ${APP_VERSION}. Everything you log stays on this phone.</p>`;
}
AFTER.more = () => {
  const v = $('#view');
  v.addEventListener('click', e => {
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
  const tp = $('#mTip');
  if (tp) tp.addEventListener('click', () => firstTip(true));
  const sh = $('#mShare');
  if (sh) sh.addEventListener('click', share);
  const i = $('#mInstall');
  if (i)
    i.addEventListener('click', async () => {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      try {
        await deferredInstall.userChoice;
      } catch (e) {}
      deferredInstall = null;
      render();
    });
};
const LIBS = {
  gut: { name: 'Gut Check Library', data: () => TY.gut },
  hotel: { name: 'Hotel WODs', data: () => TY.hotel },
  wod: { name: 'WOD Library', data: () => TY.wods },
};
// One timer per lettered part ("**C. 20 Leg Blasters · For Time**") that reads as timed, plus a stopwatch for the whole workout.
function libTimers(it, k) {
  const parts = it.md.split(/\n(?=\*\*[A-Z]\. )/).filter(p => /^\*\*[A-Z]\. /.test(p));
  const out = [];
  parts.forEach(p => {
    const title = (p.match(/^\*\*[A-Z]\. ([^*]+)\*\*/) || [])[1] || '';
    if (/warm-up|tribute|flow|cool/i.test(title)) return;
    const rounds = +((p.match(/Rounds?:\s*(\d+)/i) || [])[1] || 0) || null;
    const c = detectTimer(p.replace(/\*\*/g, ''), {
      rounds,
      rest: (p.match(/Rest:\s*([^\n]+)/i) || [])[1],
    });
    if (c && !(c.mode === 'up' && out.some(x => x.c.mode === 'up')))
      out.push({ c, title: title.trim() });
  });
  if (!out.some(x => x.c.mode === 'up'))
    out.push({
      c: { mode: 'up', label: 'Stopwatch' },
      title: k === 'gut' ? 'Whole gut check, for time' : 'Stopwatch',
    });
  out.forEach(x => {
    if (/^(how it works|the work|workout)$/i.test(x.title) || !x.title)
      x.title = k === 'gut' ? 'Whole gut check, for time' : 'Stopwatch';
  });
  return out
    .map(
      x =>
        `<div class="blk-timer">${timerBtn(x.c, x.title)}${cfgSummary(x.c) === x.title ? '' : `<span class="muted">${esc(cfgSummary(x.c))}</span>`}</div>`,
    )
    .join('');
}
// One line under a library group saying when it's for.
const GROUP_NOTES = {
  'The Scheduled Seven': 'Already in your plan. Each one comes up on its scheduled day.',
  'Additional Gut Checks':
    'Yours any time you want a hard benchmark: between programs, on a long weekend, or to go above and beyond.',
};
function viewLib(k, gi, ii) {
  const L = own(LIBS, k) ? LIBS[k] : null;
  if (!L) return viewMore();
  const D = L.data();
  if (gi != null && ii != null) {
    const g = D.groups[+gi],
      it = g && g.items[+ii];
    if (!it) return viewLib(k);
    const id = `${k}-${gi}-${ii}`,
      dates = S.libDone[id] || [];
    const ctx = { missing: new Set(), wi: 0, lift: null };
    return `<button class="back" data-back="#lib/${k}">← ${esc(L.name)}</button>
      <header class="s-head"><div class="eyebrow">${esc(g.group)}</div><h1>${esc(it.title)}</h1>
      ${dates.length ? `<span class="pill">✓ Done ${dates.length}× · last ${fmtDate(dates[dates.length - 1])}</span>` : ''}</header>
      <div class="lib-timers">${libTimers(it, k)}</div>
      <div class="card">${linkNames(md(it.md, { ...ctx, links: true }))}</div>
      <div class="complete-bar"><div class="row"><button class="btn" id="libLift">+ Log a lift</button><button class="btn ok grow" id="libDone">✓ Done today</button></div></div>`;
  }
  return `<button class="back" data-back="#more/workouts">← Additional Workouts</button><div class="cyc-head"><h2>${esc(L.name)}</h2></div>
    <details class="card m0 mt10 mb10"><summary><b>How to use it</b></summary>${md(D.about)}</details>
    ${D.groups
      .map((g, gi) => ({ g, gi }))
      .filter(x => gi == null || x.gi === +gi)
      .map(
        ({ g, gi }) =>
          `<div class="sec-h"><h2 class="h-group">${esc(g.group)}</h2></div>${GROUP_NOTES[g.group] ? `<p class="muted group-note">${GROUP_NOTES[g.group]}</p>` : ''}<div class="list">${g.items
            .map((it, ii) => {
              const id = `${k}-${gi}-${ii}`,
                n = (S.libDone[id] || []).length;
              const m = it.md.match(/\*\*Expect:\*\*\s*([^\n]+)|\*\*Objective:\*\*\s*([^\n]+)/);
              return `<a class="li ${n ? 'done' : ''}" href="#lib/${k}/${gi}/${ii}"><div class="t"><b>${esc(it.title)}</b><span>${esc(m ? m[1] || m[2] : '')}</span></div><span class="chev">›</span></a>`;
            })
            .join('')}</div>`,
      )
      .join('')}`;
}
AFTER.lib = (k, gi, ii) => {
  const v = $('#view');
  v.addEventListener('click', e => {
    const b = e.target.closest('[data-back]');
    if (b) go(b.dataset.back);
    const x = e.target.closest('[data-ex]');
    if (x) showExercise(+x.dataset.ex);
    const f = e.target.closest('[data-flow]');
    if (f) showFlow(+f.dataset.flow);
    const q = e.target.closest('[data-qflow]');
    if (q) showQuickFlow(q.dataset.qflow);
  });
  const d = $('#libDone');
  if (d)
    d.addEventListener('click', () => {
      const id = `${k}-${gi}-${ii}`;
      (S.libDone[id] = S.libDone[id] || []).push(today());
      save();
      render();
      toast('Logged as done today');
    });
  const l = $('#libLift');
  if (l) l.addEventListener('click', liftForm);
};
let exFilter = { q: '', mus: '', eq: '' },
  exFilterLoaded = false; // mus and eq are remembered in settings.ui (v1.9.0)
function viewExercises() {
  if (!exFilterLoaded) {
    exFilterLoaded = true;
    exFilter.mus = S.settings.ui.mus || '';
    exFilter.eq = S.settings.ui.eq || '';
  }
  const seen = new Set();
  const items = TY.exercises
    .map((e, i) => ({ ...e, i }))
    .filter(e => {
      const k = e.title.toLowerCase();
      if (
        seen.has(k) ||
        e.md.length < 40 ||
        /^(how to|the rules|what|why|when|which|sets|rest|progress)/i.test(e.title)
      )
        return false;
      seen.add(k);
      return true;
    });
  const MUS = [
    'Legs',
    'Chest',
    'Back',
    'Shoulders',
    'Arms',
    'Trunk',
    'Conditioning',
    'Running',
    'Mobility',
  ];
  const EQ = ['Barbell', 'Kettlebell', 'Dumbbell', 'Sandbag', 'Cable', 'Pull-Up Bar', 'Bodyweight'];
  const chips = (list, k) =>
    `<div class="chips" role="group" aria-label="${k === 'mus' ? 'Muscle group' : 'Equipment'}">${list.map(x => `<button class="chip" data-f="${k}" data-v="${x}" aria-pressed="${exFilter[k] === x}">${x}</button>`).join('')}</div>`;
  return `<button class="back" data-back="#more/learn">← Learn the Movements</button><div class="cyc-head"><h2>Exercise Guide</h2><p>${items.length} movements from the book. Tap one for how to do it.</p></div>
    <input type="search" class="search mt10" id="exQ" placeholder="Search exercises" value="${esc(exFilter.q)}" autocomplete="off">
    <div class="eyebrow m0 mt4 mb6">Muscle group</div>${chips(MUS, 'mus')}
    <div class="eyebrow m0 mt10 mb6">Equipment</div>${chips(EQ, 'eq')}
    <p class="muted fs13 m0 mt10 mb6" id="exCount"></p>
    <div class="list" id="exList">${items.map(e => `<button class="li" data-ex="${e.i}" data-k="${esc((e.title + ' ' + (e.mus || []).join(' ') + ' ' + (e.eq || []).join(' ')).toLowerCase())}" data-mus="${esc((e.mus || []).join('|'))}" data-eq="${esc((e.eq || []).join('|'))}"><div class="t"><b>${esc(e.title)}</b><span>${esc([(e.mus || []).join(', '), (e.eq || []).join(', ')].filter(Boolean).join(' · ') || 'How to do it')}</span></div><span class="chev">›</span></button>`).join('')}</div>
    <p class="empty" id="exNone" hidden>No exercise matches. Clear a filter.</p>
    <a class="li mt14" href="#info/subs"><div class="t"><b>Equipment Substitutions</b><span>Missing a hex bar, cables, kettlebells, a sandbag, or a vest?</span></div><span class="chev">›</span></a>`;
}
AFTER.ex = () => {
  const v = $('#view'),
    q = $('#exQ');
  const filt = () => {
    const s = exFilter.q.toLowerCase().trim();
    let n = 0;
    $$('#exList .li').forEach(li => {
      const ok =
        (!s || li.dataset.k.includes(s)) &&
        (!exFilter.mus || li.dataset.mus.split('|').includes(exFilter.mus)) &&
        (!exFilter.eq || li.dataset.eq.split('|').includes(exFilter.eq));
      li.hidden = !ok;
      if (ok) n++;
    });
    $('#exCount').textContent = `${n} shown`;
    $('#exNone').hidden = n > 0;
  };
  q.addEventListener('input', () => {
    exFilter.q = q.value;
    filt();
  });
  filt();
  v.addEventListener('click', e => {
    const c = e.target.closest('.chip');
    if (c) {
      const k = c.dataset.f;
      exFilter[k] = exFilter[k] === c.dataset.v ? '' : c.dataset.v;
      S.settings.ui[k] = exFilter[k];
      save();
      $$(`.chip[data-f="${k}"]`).forEach(x =>
        x.setAttribute('aria-pressed', exFilter[k] === x.dataset.v),
      );
      filt();
      return;
    }
    const b = e.target.closest('[data-ex]');
    if (b) showExercise(+b.dataset.ex);
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
};
const flowRows = keep =>
  `<div class="list mt10">${TY.flows.map((f, i) => (!keep(f) ? '' : `<button class="li" data-flow="${i}"><div class="t"><b>${esc(f.n ? flowName(f) : f.title)}</b>${f.n ? `<span>${esc(f.sub)}</span>` : ''}</div><span class="chev">›</span></button>`)).join('')}</div>`;
function viewFlows() {
  return `<button class="back" data-back="#more/learn">← Learn the Movements</button><div class="cyc-head"><h2>Mobility Flows</h2></div>${flowRows(f => !f.kind)}${FLOW_KINDS.map(k => `<div class="eyebrow m0 mt14 mb6">${k === 'Deep' ? 'Deep stretch' : k} flows</div>${flowRows(f => f.n && f.kind === k)}`).join('')}`;
}
AFTER.flows = () =>
  $('#view').addEventListener('click', e => {
    const b = e.target.closest('[data-flow]');
    if (b) showFlow(+b.dataset.flow);
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
function viewGlossary() {
  return `<button class="back" data-back="#more/info">← Program Info</button><div class="cyc-head"><h2>Glossary</h2></div>
  <input type="search" class="search mt10" id="gQ" placeholder="Search terms">
  <div class="list" id="gList">${TY.glossary.map(g => `<div class="card" data-k="${esc((g.term + ' ' + g.definition).toLowerCase())}"><b>${esc(g.term)}</b><div class="fs14">${inline(g.definition)}</div></div>`).join('')}</div>`;
}
AFTER.glossary = () => {
  const q = $('#gQ');
  q.addEventListener('input', () => {
    const s = q.value.toLowerCase().trim();
    $$('#gList .card').forEach(c => (c.hidden = s && !c.dataset.k.includes(s)));
  });
  $('#view').addEventListener('click', e => {
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
};
function viewInfo(k) {
  if (k === 'new') return viewWhatsNew();
  const back = `<button class="back" data-back="#more/info">← Program Info</button>`;
  if (k === 'nutrition')
    return (
      back +
      `<div class="cyc-head"><h2>Nutrition</h2></div><div class="card mt10">${md(TY.nutrition)}</div>`
    );
  if (k === 'subs')
    return `<button class="back" data-back="#more/learn">← Learn the Movements</button><div class="cyc-head"><h2>Equipment Substitutions</h2></div><div class="card mt10">${md(TY.subs)}</div>`;
  return (
    back +
    `<div class="cyc-head"><h2>Tests</h2></div><div class="card mt10">${md(TY.tests.minor)}</div><div class="sec-h"><h2>Testing Calendar</h2></div><div class="card">${md(TY.tests.calendar)}</div>`
  );
}
AFTER.info = k => {
  $('#view').addEventListener('click', e => {
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
  if (k === 'new') wireWhatsNew();
};
