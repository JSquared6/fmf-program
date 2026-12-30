import { Haptic, Sfx } from '../device/sound.js';
import { Awake } from '../device/wake-lock.js';
import { $ } from '../lib/dom.js';
import { toast } from '../lib/feedback.js';
import { mmss } from '../lib/time.js';
import { save } from '../storage/save.js';
import { state } from '../store/state.js';

export const Rest = {
  tick: null,
  by: null, // the set whose check-off started this rest (not saved): unchecking it cancels the rest
  // "2 min", "90 s", "60–90 s", "2–3 min", "about 60–90 s", "1:30" → seconds (first number of a range)
  parse(txt) {
    const s = String(txt || '').toLowerCase();
    // anything over 4 hours isn't a rest (a typo like "60000 s" in a custom workout): no timer rather than a broken one
    const cap = n => (isFinite(n) && n >= 0 && n <= 4 * 3600 ? n : null);
    let m = s.match(/(\d+):(\d{2})/);
    if (m) return cap(+m[1] * 60 + +m[2]);
    m = s.match(/(\d+(?:\.\d+)?)\s*(?:[–-]\s*\d+(?:\.\d+)?\s*)?(min|s\b|sec)/);
    if (!m) return null;
    return cap(Math.round(m[2] === 'min' ? +m[1] * 60 : +m[1]));
  },
  start(sec, label) {
    Rest.by = null;
    if (!sec || sec < 5) return;
    state.timer = { end: Date.now() + sec * 1000, total: sec, label: label || 'Rest' };
    save();
    Rest.ensure();
    Rest.draw();
  },
  add(d) {
    if (!state.timer) return;
    state.timer.end += d * 1000;
    state.timer.total = Math.max(5, state.timer.total + d);
    save();
    Rest.draw();
  },
  stop(silent) {
    state.timer = null;
    save();
    clearInterval(Rest.tick);
    Rest.tick = null;
    const el = $('#restBar');
    if (el) el.hidden = true;
    document.body.classList.remove('resting');
    if (!silent) toast('Rest skipped');
  },
  ensure() {
    if (!Rest.tick) Rest.tick = setInterval(Rest.draw, 250);
  },
  draw() {
    const el = $('#restBar');
    if (!el) return;
    if (!state.timer) {
      el.hidden = true;
      document.body.classList.remove('resting');
      return;
    }
    const left = (state.timer.end - Date.now()) / 1000;
    if (left <= 0) {
      el.hidden = true;
      document.body.classList.remove('resting');
      const lbl = state.timer.label;
      state.timer = null;
      save();
      clearInterval(Rest.tick);
      Rest.tick = null;
      Sfx.chime();
      Haptic.alert();
      toast(`Rest over. ${lbl === 'Rest' ? 'Next set.' : lbl}`);
      return;
    }
    el.hidden = false;
    document.body.classList.add('resting');
    $('#restTime').textContent = mmss(Math.ceil(left));
    $('#restLbl').textContent = state.timer.label;
    $('#restFill').style.width = Math.max(0, Math.min(100, (left / state.timer.total) * 100)) + '%';
  },
};

$('#restBar').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  Sfx.click();
  Haptic.tap();
  if (b.dataset.rest === 'skip') Rest.stop();
  else Rest.add(+b.dataset.rest);
});

// A locked phone pauses timers; the end time is stored, so the bar catches up the moment the screen comes back.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    Rest.draw();
    Awake.reacquire();
  }
});
