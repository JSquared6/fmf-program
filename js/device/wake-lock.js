/* Keep the screen on during a workout. Each thing that needs it holds its own reason:
   'page' (a session or a custom workout is open), 'stopwatch' (running), 'combine' (the test clock is running).
   One real lock is held while any reason remains, so pausing the stopwatch mid-session never lets the screen sleep,
   and calling on() on every render never piles up extra locks. */
export const Awake = {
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
