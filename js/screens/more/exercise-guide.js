import { $, $$, esc } from '../../lib/dom.js';
import { showExercise } from '../shared/how-to.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { go } from '../../ui/router.js';

let exFilter = { q: '', mus: '', eq: '' },
  exFilterLoaded = false; // mus and eq are remembered in settings.ui (v1.9.0)

export function viewExercises() {
  if (!exFilterLoaded) {
    exFilterLoaded = true;
    exFilter.mus = state.settings.ui.mus || '';
    exFilter.eq = state.settings.ui.eq || '';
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

export const wireExercises = () => {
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
      state.settings.ui[k] = exFilter[k];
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
