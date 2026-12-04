/* FMF Program · Rest timer (floating, non-blocking, survives screen lock and refresh) and keep-screen-on. */
'use strict';

const Rest = {
  tick: null,
  // "2 min", "90 s", "60–90 s", "2–3 min", "about 60–90 s", "1:30" → seconds (first number of a range)
  parse(txt) {
    const s = String(txt || '').toLowerCase();
    // anything over 4 hours isn't a rest (a typo like "60000 s" in a custom workout): no timer rather than a broken one
    const cap = n => (isFinite(n) && n >= 0 && n <= 4 * 3600) ? n : null;
    let m = s.match(/(\d+):(\d{2})/); if (m) return cap(+m[1] * 60 + +m[2]);
    m = s.match(/(\d+(?:\.\d+)?)\s*(?:[–-]\s*\d+(?:\.\d+)?\s*)?(min|s\b|sec)/); if (!m) return null;
    return cap(Math.round(m[2] === 'min' ? +m[1] * 60 : +m[1]));
  },
  start(sec, label) {
    if (!sec || sec < 5) return;
    S.timer = { end: Date.now() + sec * 1000, total: sec, label: label || 'Rest' }; save();
    Rest.ensure(); Rest.draw();
  },
  add(d) { if (!S.timer) return; S.timer.end += d * 1000; S.timer.total = Math.max(5, S.timer.total + d); save(); Rest.draw(); },
  stop(silent) { S.timer = null; save(); clearInterval(Rest.tick); Rest.tick = null; const el = $('#restBar'); if (el) el.hidden = true; document.body.classList.remove('resting'); if (!silent) toast('Rest skipped'); },
  ensure() { if (!Rest.tick) Rest.tick = setInterval(Rest.draw, 250); },
  draw() {
    const el = $('#restBar'); if (!el) return;
    if (!S.timer) { el.hidden = true; document.body.classList.remove('resting'); return; }
    const left = (S.timer.end - Date.now()) / 1000;
    if (left <= 0) {
      el.hidden = true; document.body.classList.remove('resting'); const lbl = S.timer.label; S.timer = null; save(); clearInterval(Rest.tick); Rest.tick = null;
      beep(); toast(`Rest over. ${lbl === 'Rest' ? 'Next set.' : lbl}`); return;
    }
    el.hidden = false; document.body.classList.add('resting');
    $('#restTime').textContent = mmss(Math.ceil(left));
    $('#restLbl').textContent = S.timer.label;
    $('#restFill').style.width = Math.max(0, Math.min(100, left / S.timer.total * 100)) + '%';
  },
};
$('#restBar').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.rest === 'skip') Rest.stop();
  else Rest.add(+b.dataset.rest);
});
// A locked phone pauses timers; the end time is stored, so the bar catches up the moment the screen comes back.
document.addEventListener('visibilitychange', () => { if (!document.hidden) { Rest.draw(); Awake.reacquire(); } });

function beep() {
  try { const a = new (window.AudioContext || window.webkitAudioContext)(); const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.value = .15; o.start(); o.stop(a.currentTime + .35); } catch (e) { }
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) { }
}

/* Keep the screen on during a session or the Combine clock. */
const Awake = {
  lock: null, wanted: false,
  supported: () => 'wakeLock' in navigator,
  async on() {
    Awake.wanted = true;
    if (!Awake.supported()) return false;
    try { Awake.lock = await navigator.wakeLock.request('screen'); Awake.lock.addEventListener('release', () => { Awake.lock = null; }); return true; } catch (e) { return false; }
  },
  off() { Awake.wanted = false; try { Awake.lock && Awake.lock.release(); } catch (e) { } Awake.lock = null; },
  reacquire() { if (Awake.wanted && !Awake.lock) Awake.on(); },
};
