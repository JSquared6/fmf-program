import { $, esc } from '../../lib/dom.js';
import { confirmTap, toast } from '../../lib/feedback.js';
import { inline } from '../../lib/inline-text.js';
import { SHORTDAY } from '../../program/book.js';
import { SESS, TRACKS, isDone, pickup, seqOf, trackOf } from '../../program/sessions.js';
import { showFlow } from '../shared/how-to.js';
import { weekendLinks } from './train.js';
import { save } from '../../storage/save.js';
import { setTrainTrack, trainTrack } from '../../store/cycle-tab.js';
import { state } from '../../store/state.js';
import { letGo } from '../../training/workout-state.js';
import { go, render } from '../../ui/router.js';

// v1.14.0: today's session, this week in one row, and at most one reminder. Nothing else. The cycles, the full
// 52-week grid and the next test live on Program map (#map); Hotel WODs and extra work live in More.
const TEST_RE = /Phantoms Combine|\bTest\b|Retest/;

function nextTest(from) {
  if (!from) return null;
  const seq = seqOf(from),
    i = seq.indexOf(from);
  for (let k = i; k < seq.length; k++) {
    const id = seq[k];
    if (!isDone(id) && TEST_RE.test(SESS[id].day.session)) return { id, away: k - i };
  }
  return null;
}

export function viewMap(trackKey) {
  const nx = pickup();
  if (trackKey) setTrainTrack(trackKey);
  if (!trainTrack) setTrainTrack(nx ? SESS[nx].track : 'entry');
  const t = trackOf(trainTrack);
  let h = `<button class="back" data-back="#train">← Train</button><div class="cyc-head"><h2>Program map</h2><p>Every cycle and session. Tap a number to open it.</p></div>`;
  const nt = nextTest(nx);
  if (nt) {
    const x = SESS[nt.id],
      wks = Math.round(nt.away / 5),
      when =
        nt.away === 0
          ? 'today'
          : nt.away < 5
            ? `in ${nt.away} session${nt.away > 1 ? 's' : ''}`
            : `in about ${wks} week${wks > 1 ? 's' : ''}`;
    h += `<p class="next-test m0">Next test: <a class="linkbtn" href="#s/${nt.id}">${esc(x.day.session)}</a>, ${esc(when)}</p>`;
  }
  h += `<div class="cycles" role="tablist" aria-label="Cycles">${TRACKS.map(x => {
    const d = x.ids.filter(isDone).length;
    return `<button class="cyc" role="tab" data-track="${x.key}" aria-pressed="${x.key === trainTrack}"><small>${esc(x.short)}</small><b>${esc(x.name)}</b><small>${d}/${x.ids.length} done</small></button>`;
  }).join('')}</div>`;
  const td = t.ids.filter(isDone).length;
  h += `<div class="cyc-head"><div class="row"><h2>${esc(t.name)}</h2><span class="spacer"></span>${td ? `<button class="btn small ghost" id="resetTrack">Reset ${esc(t.key.startsWith('c') ? 'cycle' : t.name)}</button>` : ''}</div>
    <p>${esc(t.objective || '')}</p></div>`;
  h += `<div class="weeks">${t.weeks
    .map((w, wi) => {
      const hasInfo = w.notes.length || w.weekend.length || w.running;
      return `<div><div class="wk-h">${t.weeks.length > 1 ? `<b>${esc(w.label)}</b>` : ''}${w.running ? `<span class="muted">${esc(w.running)}</span>` : ''}${hasInfo ? `<button class="wk-info" data-wk="${wi}" aria-expanded="false">Week notes</button>` : ''}</div>
      <div class="days">${w.ids
        .map(id => {
          const s = SESS[id];
          return `<a class="sess ${isDone(id) ? 'done' : ''} ${id === nx ? 'next' : ''} ${/combine|test/i.test(s.day.session) ? 'test' : ''}" href="#s/${id}" title="${esc(s.day.session)}" aria-label="Session ${s.n}, ${esc(s.day.day)}: ${esc(s.day.session)}${isDone(id) ? ', done' : ''}"><b>${s.n}</b><i>${SHORTDAY[s.day.day] || ''}</i></a>`;
        })
        .join('')}
      <div class="weekend" id="wk-${wi}" hidden>${w.notes.map(n => `<p>${inline(n)}</p>`).join('')}${w.weekend.map(n => `<p>${weekendLinks(n)}</p>`).join('')}</div></div></div>`;
    })
    .join('')}</div>`;
  return h;
}

export const wireMap = () => {
  const v = $('#view');
  v.addEventListener('click', e => {
    const f = e.target.closest('.weekend [data-flow]');
    if (f) showFlow(+f.dataset.flow);
    const bk = e.target.closest('[data-back]');
    if (bk) go(bk.dataset.back);
  });
  v.querySelector('.cycles').addEventListener('click', e => {
    const b = e.target.closest('.cyc');
    if (!b) return;
    setTrainTrack(b.dataset.track);
    render();
  });
  const sel = v.querySelector('.cyc[aria-pressed="true"]'),
    row = v.querySelector('.cycles');
  if (sel)
    row.scrollLeft = sel.offsetLeft - row.offsetLeft - (row.clientWidth - sel.offsetWidth) / 2;
  v.querySelectorAll('.wk-info').forEach(b =>
    b.addEventListener('click', () => {
      const el = $('#wk-' + b.dataset.wk);
      el.hidden = !el.hidden;
      b.setAttribute('aria-expanded', !el.hidden);
      b.textContent = el.hidden ? 'Week notes' : 'Hide notes';
    }),
  );
  const rt = $('#resetTrack');
  if (rt)
    rt.addEventListener('click', () =>
      confirmTap(rt, 'Tap again to clear this cycle', () => {
        const ids = new Set(trackOf(trainTrack).ids);
        ids.forEach(id => delete state.done[id]);
        letGo(x => ids.has(x));
        save();
        toast('Check marks cleared');
        render();
      }),
    );
};
