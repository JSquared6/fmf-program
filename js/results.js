/* FMF Program · Results tab: tests, targets, paces, Ladder goals, PRs, history. */
'use strict';

/* ======================= RESULTS (tests, goals, PRs) ======================= */
function viewTests() {
  const br = S.settings.bracket, b = bw();
  let h = backupBanner() + `<div class="sec-h" style="margin-top:4px"><h2>Your Numbers</h2><button class="btn small primary" id="tAddBtn">+ Log a test</button></div>
  <div class="stat-grid">${Object.entries(TESTS).map(([k, t]) => {
    const l = latest(k); let s = '';
    if (t.tgt) { const tg = b ? r5(b * t.tgt[br]) : null; s = tg ? `Target ${fmtLoad(tg)} (${t.tgt[br]}× BW)` : `Target ${t.tgt[br]}× bodyweight`; if (l && tg && +l.value >= tg) s = '✓ ' + s; }
    else if (t.tgtTxt) { s = t.tgtTxt[br]; if (l && t.tgtVal && (t.lower ? l.value <= t.tgtVal[br] : l.value >= t.tgtVal[br])) s = '✓ ' + s; }
    return `<button class="stat" data-test="${k}"><span class="k">${esc(t.label)}</span><span class="v">${l ? fmtVal(k, l.value) : '—'}</span><span class="s ${s.startsWith('✓') ? 'good' : ''}">${esc(s || (l ? fmtDate(l.date) : 'Not tested yet'))}</span></button>`;
  }).join('')}
  <div class="stat"><span class="k">Bodyweight</span><span class="v">${b ? fmtW(b) : '—'}</span><span class="s">Log it in Fuel</span></div></div>`;
  const p = paces(), cp = combinePace(), rp = ruckPace();
  h += `<div class="sec-h"><h2>Training Paces</h2></div><div class="card">${p || cp || rp ? `<ul class="lines">
    ${p ? `<li><b>Current pace:</b> ${mmss(p.cur)}/mi</li><li><b>1-mile pace:</b> ${mmss(p.mile)}/mi</li><li><b>800m pace:</b> ${mmss(p.m800)}/mi · 800 in ${mmss(p.m800 / 2)} · 400 in ${mmss(p.m800 / 4)}</li><li><b>Threshold:</b> ${mmss(p.thrLo)}–${mmss(p.thrHi)}/mi</li>` : ''}
    ${cp ? `<li><b>Combine pace:</b> ${mmss(cp)} per 800m · 800s ${mmss(cp - 5)} · 400s ${mmss(cp / 2 - 5)}</li>` : ''}
    ${rp ? `<li><b>Ruck interval pace:</b> ${mmss(rp)}/mi</li>` : ''}</ul>` : '<p class="empty" style="padding:0">Log a 2-mile, a Combine, or a ruck test and your paces appear here.</p>'}</div>`;
  h += `<div class="sec-h"><h2>Strength Ladder Goals</h2></div><form class="card stack" id="gForm"><p class="muted" style="margin:0;font-size:13px">Pick a goal 1RM (G) for each lift before the Strength cycle. Week 1's Ladder Max is 82% of G. Aim for a Week 1 Ladder Max around 85–90% of your current 1RM.</p>
    <div class="grid3">${['squat', 'hex', 'bench'].map(k => `<label class="f">${{ squat: 'Squat', hex: 'Hex Bar', bench: 'Bench' }[k]} G<input inputmode="numeric" data-g="${k}" type="number" min="0" step="any" value="${esc(showW(S.goals[k] || ''))}" placeholder="${oneRM(k) ? trimN(roundLoad(oneRM(k) * 1.05)) : U()}"></label>`).join('')}</div></form>`;
  const prs = prTable();
  h += `<div class="sec-h"><h2>Lift PRs</h2><button class="btn small" id="logLift">+ Log a lift</button></div><div class="list">${prs.map(x => `<button class="li" data-prog="${esc(x.name)}"><div class="t"><b>${esc(x.name)}</b><span>${[x.w ? `Heaviest ${fmtW(x.w)} × ${x.wr || '?'}` : '', x.e ? `est. 1RM ${Math.round(+showW(x.e))}` : '', x.r ? `most reps ${x.r}` : '', `${x.n} sets`].filter(Boolean).join(' · ')}</span></div><span class="chev">›</span></button>`).join('') || '<p class="empty">Log sets inside a session (tap Log under any exercise) and your PRs and progress charts build here.</p>'}</div>`;
  const hist = [...S.tests].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.ts - a.ts);
  h += `<div class="sec-h"><h2>Test History</h2></div><div class="list">${hist.map(t => `<div class="hrow"><div class="t"><b>${esc(TESTS[t.type].label)}: ${fmtVal(t.type, t.value)}</b><span>${fmtDate(t.date)}${t.note ? ' · ' + esc(t.note) : ''}</span></div><button class="del" data-delt="${esc(t.id)}">Delete</button></div>`).join('') || '<p class="empty">No tests logged yet. The Entry Week sets your first numbers.</p>'}</div>`;
  h += `<div class="sec-h"><h2>Combine History</h2></div><div class="list">${[...S.combine].sort((a, b) => (b.date || '').localeCompare(a.date || '')).map(c => `<div class="hrow"><div class="t"><b>${c.tot} / 36</b><span>${fmtDate(c.date)} · ${c.br === 'F' ? 'Female' : 'Male'} bracket</span></div></div>`).join('') || '<p class="empty">Score a Combine on the Combine tab.</p>'}</div>`;
  return h;
}
function testForm(type) {
  const opts = Object.entries(TESTS).map(([k, t]) => `<option value="${k}" ${k === type ? 'selected' : ''}>${esc(t.label)}</option>`).join('');
  sheet(`<div class="sheet-h"><h2>Log a Test</h2><button class="btn small" data-close>Close</button></div>
  <form class="stack" id="tForm" autocomplete="off"><label class="f">Test<select id="tType">${opts}</select></label>
  <div class="grid2"><label class="f">Date<input type="date" id="tDate" value="${today()}"></label><label class="f"><span id="tLbl">Result</span><input id="tVal" inputmode="decimal"></label></div>
  <label class="f" id="tSet3Wrap" hidden><span><input type="checkbox" id="tSet3" style="width:auto"> I did a hard set of 3, estimate my 1RM</span></label>
  <p class="muted" id="tHelp" style="font-size:13px;margin:0"></p>
  <label class="f">Note (optional)<input id="tNote" placeholder="Treadmill, 1% incline"></label>
  <button class="btn primary wide">Save</button></form>`);
  const upd = () => {
    const t = TESTS[$('#tType').value];
    $('#tLbl').textContent = t.unit === 'time' ? 'Time (m:ss)' : t.unit === 'in' ? (isKg() ? 'Distance (cm)' : 'Distance (inches or 7-3)') : t.unit === 'lb' ? `Weight (${U()})` : 'Reps';
    $('#tVal').placeholder = t.unit === 'time' ? (t.label.includes('400') ? '1:12' : t.label.includes('Ruck') ? '52:00' : '14:30') : t.unit === 'in' ? (isKg() ? '221' : '7-3') : '';
    $('#tSet3Wrap').hidden = t.kind !== 'lift';
    $('#tHelp').textContent = t.kind === 'lift' ? 'A hard set of 3 at RPE 9 is about 93% of your 1RM.' : '';
  };
  $('#tType').addEventListener('change', upd); upd();
  $('#tForm').addEventListener('submit', e => {
    e.preventDefault(); const type = $('#tType').value, t = TESTS[type]; let raw = $('#tVal').value.trim(), v;
    if (t.unit === 'time') v = parseTime(raw);
    else if (t.unit === 'in') { const m = raw.match(/^(\d+)\s*[-' ]\s*(\d+)/); v = isKg() ? parseFloat(raw) / 2.54 : (m ? +m[1] * 12 + +m[2] : parseFloat(raw)); }
    else if (t.unit === 'lb') v = +fromW(parseFloat(raw));
    else v = parseFloat(raw);
    v = testValue(t.unit, v);   // same limits and rounding as a restored backup
    if (v == null) return toast('Check the result');
    let note = $('#tNote').value.trim();
    if (t.kind === 'lift' && $('#tSet3').checked) { const est = r5(v / 0.93); if (testValue(t.unit, est) == null) return toast('Check the result'); note = `Estimated from a set of 3 at ${fmtW(v)}${note ? ' · ' + note : ''}`; v = est; }
    const date = formDay($('#tDate').value); if (!date) return toast('Check the date');
    S.tests.push({ id: uid(), ts: Date.now(), type, date, value: v, note }); save(); closeSheet(); render();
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
  $('#xMore').addEventListener('click', () => { const n = $$('#xSets .set').length; $('#xSets').insertAdjacentHTML('beforeend', `<div class="set" data-k="${n}"><span class="sn">${n + 1}</span><input type="number" min="0" step="any" inputmode="decimal" placeholder="${U()}" data-f="w"><input type="number" min="0" inputmode="numeric" placeholder="reps" data-f="r"><span></span><span></span></div>`); });
  $('#xForm').addEventListener('submit', e => {
    e.preventDefault(); const name = $('#xName').value.trim(); if (!name) return toast('Pick an exercise');
    const sets = $$('#xSets .set').map(r => ({ w: r.querySelector('[data-f=w]').value.trim(), r: r.querySelector('[data-f=r]').value.trim() })).filter(x => x.w || x.r).map(x => ({ w: fromW(x.w), r: x.r }));
    if (sets.some(x => (x.w !== '' && !inRange(+x.w, 'weight')) || (x.r && !inRange(+x.r, 'reps')))) return toast('Check the weights and reps');
    if (!sets.length) return toast('Enter at least one set');
    sets.forEach(x => { if (x.r) x.r = String(Math.round(+x.r) || 0); });   // reps are whole numbers
    const best = Math.max(...sets.map(x => +x.w || 0)); const prevBest = Math.max(0, ...allSets().filter(s => s.name === name).map(s => s.w));
    const date = formDay($('#xDate').value); if (!date) return toast('Check the date');
    S.extra.push({ id: uid(), name, date, sets }); save(); closeSheet(); render();
    toast(best > prevBest && prevBest ? `New PR: ${name} ${fmtW(best)}` : 'Lift saved');
  });
}
AFTER.tests = () => {
  const v = $('#view'); wireBackupBanner();
  $('#tAddBtn').addEventListener('click', () => testForm('squat'));
  $('#logLift').addEventListener('click', liftForm);
  v.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.test) testForm(b.dataset.test); if (b.dataset.prog) showProgress(b.dataset.prog); if (b.dataset.delt) confirmTap(b, 'Tap again', () => { S.tests = S.tests.filter(t => t.id !== b.dataset.delt); save(); render(); }); });
  $('#gForm').addEventListener('input', e => { const k = e.target.dataset.g; if (k) { const v = e.target.value.trim(); if (v && !inRange(+fromW(v), 'weight')) { e.target.value = ''; return; } S.goals[k] = fromW(v); save(); } });
};
