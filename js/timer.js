/* FMF Program · Rest timer (floating, non-blocking, survives screen lock and refresh) and keep-screen-on. */
'use strict';

const Rest = {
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
    S.timer = { end: Date.now() + sec * 1000, total: sec, label: label || 'Rest' };
    save();
    Rest.ensure();
    Rest.draw();
  },
  add(d) {
    if (!S.timer) return;
    S.timer.end += d * 1000;
    S.timer.total = Math.max(5, S.timer.total + d);
    save();
    Rest.draw();
  },
  stop(silent) {
    S.timer = null;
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
    if (!S.timer) {
      el.hidden = true;
      document.body.classList.remove('resting');
      return;
    }
    const left = (S.timer.end - Date.now()) / 1000;
    if (left <= 0) {
      el.hidden = true;
      document.body.classList.remove('resting');
      const lbl = S.timer.label;
      S.timer = null;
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
    $('#restLbl').textContent = S.timer.label;
    $('#restFill').style.width = Math.max(0, Math.min(100, (left / S.timer.total) * 100)) + '%';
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

// Timer beep (stopwatch segments, Combine blocks): through the shared sound engine, so the Sound effects setting covers it.
function beep() {
  Sfx.tone(880, 0.35, 0.15);
  Haptic.alert();
}

/* Keep the screen on during a workout. Each thing that needs it holds its own reason:
   'page' (a session or a custom workout is open), 'stopwatch' (running), 'combine' (the test clock is running).
   One real lock is held while any reason remains, so pausing the stopwatch mid-session never lets the screen sleep,
   and calling on() on every render never piles up extra locks. */
const Awake = {
  lock: null,
  pending: null,
  why: new Set(),
  get wanted() {
    return Awake.why.size > 0;
  },
  supported: () => !!(navigator.wakeLock && typeof navigator.wakeLock.request === 'function'),
  on(why = 'page') {
    Awake.why.add(why);
    return Awake.sync();
  },
  off(why) {
    if (why) Awake.why.delete(why);
    else Awake.why.clear();
    return Awake.sync();
  },
  sync() {
    if (!Awake.wanted) {
      const l = Awake.lock;
      Awake.lock = null;
      try {
        l && l.release().catch(() => {});
      } catch (e) {}
      return Promise.resolve(false);
    }
    if (!Awake.supported()) return Promise.resolve(false);
    if (Awake.lock && !Awake.lock.released) return Promise.resolve(true);
    if (Awake.pending) return Awake.pending;
    if (document.visibilityState === 'hidden') return Promise.resolve(false); // browsers refuse while hidden; coming back asks again
    try {
      Awake.pending = navigator.wakeLock.request('screen').then(
        l => {
          Awake.pending = null;
          // the workout ended while the phone was answering: give it straight back
          if (!Awake.wanted) {
            try {
              l.release().catch(() => {});
            } catch (e) {}
            return false;
          }
          Awake.lock = l;
          l.addEventListener('release', () => {
            if (Awake.lock === l) Awake.lock = null;
          });
          return true;
        },
        () => {
          Awake.pending = null;
          return false;
        },
      ); // low battery mode or not allowed: the workout carries on, the screen may dim
    } catch (e) {
      Awake.pending = null;
      return Promise.resolve(false);
    }
    return Awake.pending;
  },
  // Switching apps or locking the phone releases the lock; ask again the moment the app is back.
  reacquire() {
    if (Awake.wanted && !(Awake.lock && !Awake.lock.released)) Awake.sync();
  },
};
