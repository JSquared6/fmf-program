/* FMF Program · Progress tab (Results before v1.8.0): tests and tiers, runs and rucks, paces, Ladder goals, PRs, history. */
'use strict';

/* ======================= PROGRESS (v1.9.0) =======================
   #progress: the dashboard, then tests, runs and rucks, lift PRs, paces and Ladder goals.
   Full screens (browse): chart/<metric>, edit, insights, test/<type>, tests (all history), prs, runs. Sheets are for entry and delete. */
function viewTests(sub, a) {
  if (sub === 'chart') return viewChart(a);
  if (sub === 'edit') return viewDashEdit();
  if (sub === 'insights') return viewInsights();
  if (sub === 'test') return viewTestDetail(a);
  if (sub === 'tests') return viewTestHistory();
  if (sub === 'prs') return viewPRList();
  if (sub === 'runs') return viewRunList();
  return viewProgress();
}
// Anything logged at all: the dashboard has something to show.
const progressData = () =>
  Object.keys(S.done).length ||
  Object.keys(S.logs).length ||
  S.tests.length ||
  S.combine.length ||
  S.body.length ||
  S.cardio.length ||
  S.extra.length ||
  S.runs.length;
function viewProgress() {
  const D = dashData();
  let h = `<div class="sec-h page-h mt4"><h2>Progress</h2><a class="btn small" href="#progress/edit" id="dashEdit">Edit</a></div>`;
  if (!progressData())
    h += S.tombs.length
      ? `<div class="card stack empty-card"><b>Everything here was deleted</b><p class="muted m0">Restore a backup in Settings, or log something new and it shows up here.</p><a class="btn primary" href="#settings">Settings and backup</a></div>`
      : `<div class="card stack empty-card"><b>Your progress builds as you train</b><p class="muted m0">Finish a session or weigh in, and your numbers show up here.</p><a class="btn primary" href="#train">Go to today's session</a></div>`;
  h += dashTop(D);
  // One row each: the details open on their own screens, with their own Log button.
  const done = Object.keys(TESTS).filter(latest).length,
    c = lastCombine(),
    prs = prTable().length,
    runs = S.cardio.length,
    w = lastOf('bw'),
    wa = lastOf('waist');
  const row = (href, t, s) =>
    `<a class="li" href="${href}"><div class="t"><b>${t}</b><span>${esc(s)}</span></div><span class="chev">›</span></a>`;
  h += `<div class="list mlist grouped prog-menu">
    ${row('#body', 'Body', [w && fmtW(w.bw), wa && `${showLen(wa.waist)} ${LEN()} waist`].filter(Boolean).join(' · ') || 'Weight, waist and height')}
    ${row('#progress/tests', 'Tests', done ? `${done} of ${Object.keys(TESTS).length} tested` : 'Not tested yet')}
    ${row('#combine', 'Phantoms Combine', c ? `${c.tot} / 36 on ${fmtDate(c.date)}` : 'Clock and scorer for test day')}
    ${row('#progress/runs', 'Runs and Rucks', runs ? `${runs} logged` : 'None logged yet')}
    ${row('#progress/prs', 'Lift PRs', prs ? `${prs} lift${prs > 1 ? 's' : ''}` : 'They build as you log sets')}</div>`;
  const p = paces(),
    cp = combinePace(),
    rp = ruckPace();
  h += `<details class="card mt14 fold-card"><summary><b>Training Paces</b></summary>${
    p || cp || rp
      ? `<ul class="lines mt8">
    ${p ? `<li><b>Current pace:</b> ${mmss(p.cur)}/mi</li><li><b>1-mile pace:</b> ${mmss(p.mile)}/mi</li><li><b>800m pace:</b> ${mmss(p.m800)}/mi · 800 in ${mmss(p.m800 / 2)} · 400 in ${mmss(p.m800 / 4)}</li><li><b>Threshold:</b> ${mmss(p.thrLo)}–${mmss(p.thrHi)}/mi</li>` : ''}
    ${cp ? `<li><b>Combine pace:</b> ${mmss(cp)} per 800m · 800s ${mmss(cp - 5)} · 400s ${mmss(cp / 2 - 5)}</li>` : ''}
    ${rp ? `<li><b>Ruck interval pace:</b> ${mmss(rp)}/mi</li>` : ''}</ul>`
      : '<p class="empty p0">Log a 2-mile, a Combine, or a ruck test and your paces appear here.</p>'
  }</details>`;
  h += `<details class="card mt8 fold-card"><summary><b>Strength Ladder Goals</b></summary><form class="stack mt8" id="gForm"><p class="muted m0 fs13">Pick a goal 1RM (G) for each lift before the Strength cycle. Week 1's Ladder Max is 82% of G. Aim for a Week 1 Ladder Max around 85–90% of your current 1RM.</p>
    <div class="grid3">${['squat', 'dead', 'bench'].map(k => `<label class="f">${{ squat: 'Squat', dead: 'Deadlift', bench: 'Bench' }[k]} G<input inputmode="numeric" data-g="${k}" type="number" min="0" step="any" value="${esc(showW(S.goals[k] || ''))}" placeholder="${oneRM(k) ? trimN(roundLoad(oneRM(k) * 1.05)) : U()}"></label>`).join('')}</div></form></details>`;
  h += backupBanner();
  return h;
}
const prRow = x =>
  `<button class="li" data-prog="${esc(x.name)}"><div class="t"><b>${esc(x.name)}</b><span>${[x.w ? `Heaviest ${fmtW(x.w)} × ${x.wr || '?'}` : '', x.e ? `est. 1RM ${Math.round(+showW(x.e))}` : '', x.r ? `most reps ${x.r}` : '', `${x.n} sets`].filter(Boolean).join(' · ')}</span></div><span class="chev">›</span></button>`;
const testRow = t =>
  `<button class="hrow li-btn" data-tid="${esc(t.id)}"><div class="t"><b>${esc(TESTS[t.type].label)}: ${fmtVal(t.type, t.value)}</b><span>${fmtDate(t.date)}${t.note ? ' · ' + esc(t.note) : ''}</span></div><span class="chev">›</span></button>`;
const byDate = (a, b) => (b.date || '').localeCompare(a.date || '') || (b.ts || 0) - (a.ts || 0);
function viewTestDetail(type) {
  const t = TESTS[type],
    br = S.settings.bracket,
    list = S.tests.filter(x => x.type === type).sort(byDate),
    l = list[0];
  const tr = l ? tierOf(type, l.value, br) : null;
  const pts = [...list]
    .reverse()
    .map(x => ({
      y:
        t.unit === 'time'
          ? Math.round((x.value / 60) * 100) / 100
          : t.unit === 'lb'
            ? Math.round(+showW(x.value))
            : t.unit === 'in' && isKg()
              ? Math.round(x.value * 2.54)
              : x.value,
      label: shortDay(x.date),
    }));
  const unit =
    t.unit === 'time'
      ? 'min'
      : t.unit === 'lb'
        ? U()
        : t.unit === 'in'
          ? isKg()
            ? 'cm'
            : 'in'
          : 'reps';
  return `<button class="back" data-back="#progress">← Progress</button><div class="cyc-head"><h2>${esc(t.label)}</h2></div>
    <div class="card stack mt10"><div class="row"><div class="grow"><span class="eyebrow">Latest</span><div class="big-v">${l ? fmtVal(type, l.value) : '—'}</div><span class="muted fs13">${l ? esc(fmtDate(l.date)) : 'Not tested yet'}</span></div><button class="btn primary small" data-logtest="${type}">+ Log</button></div>
    ${t.tiers ? `<p class="m0 fs14 ${tr != null && tr >= 0 ? 'c-ok' : ''}">${esc(tierText(type, br, l ? l.value : null))}</p>` : ''}</div>
    <h3 class="mt14">Over time (${unit}${t.lower ? ', lower is better' : ''})</h3>${lineChart(pts, unit)}
    <div class="sec-h"><h2>History</h2></div><div class="list">${list.map(testRow).join('') || '<p class="empty">No results yet. Tap + Log to add one.</p>'}</div>`;
}
function viewTestHistory() {
  const hist = [...S.tests].sort(byDate),
    br = S.settings.bracket,
    b = bw();
  return `<button class="back" data-back="#progress">← Progress</button><div class="sec-h page-h mt4"><h2>Tests</h2><button class="btn small primary" id="tAddBtn">+ Log a test</button></div>
    <div class="stat-grid">${Object.entries(TESTS)
      .map(([k, t]) => {
        const l = latest(k),
          s = tierText(k, br, l ? l.value : null),
          tr = l ? tierOf(k, l.value, br) : null;
        return `<a class="stat nodeco cinherit" href="#progress/test/${k}" data-test="${k}"><span class="k">${esc(t.label)}</span><span class="v">${l ? fmtVal(k, l.value) : '—'}</span><span class="s ${tr != null && tr >= 0 ? 'good' : ''}">${esc(s || (l ? fmtDate(l.date) : 'Not tested yet'))}</span></a>`;
      })
      .join('')}
  <div class="stat"><span class="k">Bodyweight</span><span class="v">${b ? fmtW(b) : '—'}</span><span class="s">Weigh in from ＋ or Body</span></div></div>
    <div class="sec-h"><h2>Test History</h2></div>
    <div class="list mt10">${hist.map(testRow).join('') || '<p class="empty">No tests logged yet. The Entry Week sets your first numbers.</p>'}</div>
    <div class="sec-h"><h2>Combine History</h2></div><div class="list">${
      [...S.combine]
        .sort(byDate)
        .map(
          c =>
            `<div class="hrow"><div class="t"><b>${c.tot} / 36</b><span>${fmtDate(c.date)} · ${c.br === 'F' ? 'Female' : 'Male'} bracket</span></div></div>`,
        )
        .join('') || '<p class="empty">Score a Combine from ＋ → Run the Combine.</p>'
    }</div>`;
}
function viewPRList() {
  return `<button class="back" data-back="#progress">← Progress</button><div class="sec-h page-h mt4"><h2>Lift PRs</h2><button class="btn small primary" id="logLift">+ Log a lift</button></div><p class="muted m0">Every lift you've logged. Tap one for its chart.</p><div class="list mt10">${prTable().map(prRow).join('') || '<p class="empty">Log sets inside a session and your PRs build here.</p>'}</div>`;
}
function viewRunList() {
  return `<button class="back" data-back="#progress">← Progress</button><div class="sec-h page-h mt4"><h2>Runs and Rucks</h2><button class="btn small primary" id="cAddBtn">+ Log</button></div><p class="muted m0">Newest first. Tap one to delete it.</p><div class="list mt10">${cardioList(true) || '<p class="empty">Log a run or ruck with the ＋ button.</p>'}</div>`;
}
// Detail sheets: what was logged, and Delete (tap twice).
function testSheet(id) {
  const t = S.tests.find(x => x.id === id);
  if (!t) return;
  sheet(`<div class="sheet-h"><h2>${esc(TESTS[t.type].label)}</h2><button class="btn small" data-close>Close</button></div>
    <p class="big-v m0">${fmtVal(t.type, t.value)}</p><p class="muted m0">${esc(fmtDate(t.date))}${t.note ? ' · ' + esc(t.note) : ''}</p>
    ${TESTS[t.type].tiers ? `<p class="m0 fs14">${esc(tierText(t.type, S.settings.bracket, t.value))}</p>` : ''}
    <button class="btn wide" id="tDel">Delete this result</button>`);
  $('#tDel').addEventListener('click', e =>
    confirmTap(e.currentTarget, 'Tap again to delete', () => {
      S.tests = S.tests.filter(x => x.id !== id);
      save();
      closeSheet();
      render();
      toast('Result deleted');
    }),
  );
}
function runSheet(id) {
  const c = S.cardio.find(x => x.id === id);
  if (!c) return;
  const w = cardioBurn(c);
  sheet(`<div class="sheet-h"><h2>${c.kind === 'ruck' ? 'Ruck' : 'Run'}</h2><button class="btn small" data-close>Close</button></div>
    <div class="list">${cardioList(true, id)}</div>${w.need ? '<p class="muted fs13 m0">Add a weigh-in to see calories burned.</p>' : ''}
    <button class="btn wide" id="cDel" data-delc="${esc(id)}">Delete this ${c.kind === 'ruck' ? 'ruck' : 'run'}</button>`);
  $('#cDel').addEventListener('click', e =>
    confirmTap(e.currentTarget, 'Tap again to delete', () => {
      S.cardio = S.cardio.filter(x => x.id !== id);
      save();
      closeSheet();
      render();
      toast('Deleted');
    }),
  );
}
function testForm(type) {
  const opts = Object.entries(TESTS)
    .map(
      ([k, t]) => `<option value="${k}" ${k === type ? 'selected' : ''}>${esc(t.label)}</option>`,
    )
    .join('');
  sheet(`<div class="sheet-h"><h2>Log a Test</h2><button class="btn small" data-close>Close</button></div>
  <form class="stack" id="tForm" autocomplete="off"><label class="f">Test<select id="tType">${opts}</select></label>
  <div class="grid2"><label class="f">Date<input type="date" id="tDate" value="${today()}"></label><label class="f"><span id="tLbl">Result</span><input id="tVal" inputmode="decimal"></label></div>
  <label class="f" id="tSet3Wrap" hidden><span><input type="checkbox" id="tSet3" class="wauto"> I did a hard set of 3, estimate my 1RM</span></label>
  <p class="muted fs13 m0" id="tHelp"></p>
  ${S.profile.gender ? '' : `<div class="f"><span>Gender</span><div class="seg" id="tG"><button type="button" data-v="M" aria-pressed="${S.settings.bracket === 'M'}">Male</button><button type="button" data-v="F" aria-pressed="${S.settings.bracket === 'F'}">Female</button></div><span class="muted fs12">Sets your tiers. Asked once.</span></div>`}
  <label class="f" id="tHtW" hidden>Height (${isKg() ? 'cm' : 'inches'})<input id="tHt" inputmode="decimal" placeholder="${isKg() ? '178' : '70'}"></label>
  <label class="f">Note (optional)<input id="tNote" placeholder="Treadmill, 1% incline"></label>
  <button class="btn primary wide">Save</button></form>`);
  const tg = $('#tG');
  if (tg)
    tg.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      $$('#tG button').forEach(x => x.setAttribute('aria-pressed', x === b));
    });
  const upd = () => {
    const t = TESTS[$('#tType').value];
    $('#tLbl').textContent =
      t.unit === 'time'
        ? 'Time (m:ss)'
        : t.unit === 'in'
          ? isKg()
            ? 'Distance (cm)'
            : 'Distance (inches or 7-3)'
          : t.unit === 'lb'
            ? `Weight (${U()})`
            : 'Reps';
    $('#tVal').placeholder =
      t.unit === 'time'
        ? t.label.includes('400')
          ? '1:12'
          : t.label.includes('Ruck')
            ? '52:00'
            : t.label.includes('Plank')
              ? '2:30'
              : '14:30'
        : t.unit === 'in'
          ? isKg()
            ? '221'
            : '7-3'
          : '';
    $('#tSet3Wrap').hidden = t.kind !== 'lift';
    $('#tHelp').textContent =
      t.kind === 'lift' ? 'A hard set of 3 at RPE 9 is about 93% of your 1RM.' : '';
    $('#tHtW').hidden = !(t.htx && !heightIn());
  };
  $('#tType').addEventListener('change', upd);
  upd();
  $('#tForm').addEventListener('submit', e => {
    e.preventDefault();
    const type = $('#tType').value,
      t = TESTS[type];
    let raw = $('#tVal').value.trim(),
      v;
    if (t.unit === 'time')
      v = type === 'plank' && /^\d{1,3}$/.test(raw) ? +raw : parseTime(raw); // a bare plank number is seconds ("150" is 2:30), a bare run number minutes (14)
    else if (t.unit === 'in') {
      const m = raw.match(/^(\d+)\s*[-' ]\s*(\d+)/);
      v = isKg() ? parseFloat(raw) / 2.54 : m ? +m[1] * 12 + +m[2] : parseFloat(raw);
    } else if (t.unit === 'lb') v = +fromW(parseFloat(raw));
    else v = parseFloat(raw);
    v = testValue(t.unit, v); // same limits and rounding as a restored backup
    if (v == null) return toast('Check the result');
    let note = $('#tNote').value.trim();
    if (t.kind === 'lift' && $('#tSet3').checked) {
      const est = r5(v / 0.93);
      if (testValue(t.unit, est) == null) return toast('Check the result');
      note = `Estimated from a set of 3 at ${fmtW(v)}${note ? ' · ' + note : ''}`;
      v = est;
    }
    const date = formDay($('#tDate').value);
    if (!date) return toast('Check the date');
    const hv = !$('#tHtW').hidden && $('#tHt').value.trim().replace(',', '.');
    if (hv) {
      const ht = Math.round((isKg() ? +hv / 2.54 : +hv) * 10) / 10;
      if (!inRange(ht, 'height')) return toast('Check the height');
      S.profile.height = String(ht);
    }
    const gp = $('#tG [aria-pressed="true"]');
    if (gp) S.settings.bracket = S.profile.gender = gp.dataset.v;
    S.tests.push({ id: uid(), ts: Date.now(), type, date, value: v, note });
    save();
    closeSheet();
    render();
    toast(`${t.label}: ${fmtVal(type, v)} saved`);
  });
}
function liftForm() {
  const names = Object.keys(TY.exmap).sort();
  sheet(`<div class="sheet-h"><h2>Log a Lift</h2><button class="btn small" data-close>Close</button></div>
  <form class="stack" id="xForm" autocomplete="off"><label class="f">Exercise<input id="xName" list="exNames" placeholder="Start typing"></label><datalist id="exNames">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
  <label class="f">Date<input type="date" id="xDate" value="${today()}"></label>
  <div id="xSets" class="sets">${[0, 1, 2].map(k => `<div class="set" data-k="${k}"><span class="sn">${k + 1}</span><input type="number" min="0" step="any" inputmode="decimal" placeholder="${U()}" data-f="w"><input type="number" min="0" inputmode="numeric" placeholder="reps" data-f="r"><span></span><span></span></div>`).join('')}</div>
  <button type="button" class="btn small" id="xMore">+ Add a set</button><button class="btn primary wide">Save</button></form>`);
  $('#xMore').addEventListener('click', () => {
    const n = $$('#xSets .set').length;
    $('#xSets').insertAdjacentHTML(
      'beforeend',
      `<div class="set" data-k="${n}"><span class="sn">${n + 1}</span><input type="number" min="0" step="any" inputmode="decimal" placeholder="${U()}" data-f="w"><input type="number" min="0" inputmode="numeric" placeholder="reps" data-f="r"><span></span><span></span></div>`,
    );
  });
  $('#xForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#xName').value.trim();
    if (!name) return toast('Pick an exercise');
    const sets = $$('#xSets .set')
      .map(r => ({
        w: r.querySelector('[data-f=w]').value.trim(),
        r: r.querySelector('[data-f=r]').value.trim(),
      }))
      .filter(x => x.w || x.r)
      .map(x => ({ w: fromW(x.w), r: x.r }));
    if (sets.some(x => (x.w !== '' && !inRange(+x.w, 'weight')) || (x.r && !inRange(+x.r, 'reps'))))
      return toast('Check the weights and reps');
    if (!sets.length) return toast('Enter at least one set');
    sets.forEach(x => {
      if (x.r) x.r = String(Math.round(+x.r) || 0);
    }); // reps are whole numbers
    const best = Math.max(...sets.map(x => +x.w || 0));
    const prevBest = Math.max(
      0,
      ...allSets()
        .filter(s => s.name === name)
        .map(s => s.w),
    );
    const date = formDay($('#xDate').value);
    if (!date) return toast('Check the date');
    S.extra.push({ id: uid(), name, date, sets });
    save();
    closeSheet();
    render();
    const isPR = best > prevBest && prevBest;
    if (isPR) {
      Sfx.triad();
      Haptic.win();
    }
    toast(isPR ? `New PR: ${name} ${fmtW(best)}` : 'Lift saved');
  });
}
AFTER.tests = (sub, arg) => {
  const v = $('#view');
  wireBackupBanner();
  if (sub === 'edit') return wireDashEdit();
  const on = (id, f) => {
    const el = $(id);
    if (el) el.addEventListener('click', f);
  };
  on('#cAddBtn', () => cardioSheet());
  on('#tAddBtn', () => testForm('squat'));
  on('#logLift', liftForm);
  v.addEventListener('click', e => {
    const bk = e.target.closest('[data-back]');
    if (bk) return go(bk.dataset.back);
    const rg = e.target.closest('[data-range]');
    if (rg) {
      S.settings.ui.range = rg.dataset.range;
      save();
      Haptic.tap();
      return render();
    }
    const gp = e.target.closest('[data-grp]');
    if (gp && sub === 'chart') {
      S.settings.ui.grp[arg] = gp.dataset.grp;
      save();
      Haptic.tap();
      return render();
    }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.prog) showProgress(b.dataset.prog);
    else if (b.dataset.tid) testSheet(b.dataset.tid);
    else if (b.dataset.run) runSheet(b.dataset.run);
    else if (b.dataset.logtest) testForm(b.dataset.logtest);
  });
  const g = $('#gForm');
  if (g)
    g.addEventListener('input', e => {
      const k = e.target.dataset.g;
      if (k) {
        const val = e.target.value.trim();
        if (val && !inRange(+fromW(val), 'weight')) {
          e.target.value = '';
          return;
        }
        S.goals[k] = fromW(val);
        save();
      }
    });
};
