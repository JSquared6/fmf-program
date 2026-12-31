/* Keeps the screen on during a workout. Each thing that needs it holds its own reason: 'page' (a workout is open),
   'stopwatch' (the timer runs), 'combine' (the Combine clock runs). One real lock is held while any reason is left, so
   pausing the stopwatch in a workout never lets the screen sleep, and asking on every redraw doesn't pile up locks. */

/** Gives a lock back. Some browsers refuse when the page is on its way out. */
function release(lock) {
  try {
    lock?.release().catch(() => {});
  } catch {
    // it's gone already
  }
}

export const Awake = {
  /** The lock we hold. @type {WakeLockSentinel|null} */
  lock: null,
  /** The answer we're waiting for. @type {Promise<boolean>|null} */
  pending: null,
  /** @type {Set<string>} */
  why: new Set(),

  /** True while anything still needs the screen on. */
  get wanted() {
    return Awake.why.size > 0;
  },

  /** False on phones where a web app can't hold the screen on. */
  supported: () => typeof navigator.wakeLock?.request === 'function',

  /** Adds a reason to keep the screen on. @returns {Promise<boolean>} true when it is held on */
  on(reason = 'page') {
    Awake.why.add(reason);
    return Awake.sync();
  },

  /** Takes one reason away, or all of them. */
  off(reason) {
    if (reason) Awake.why.delete(reason);
    else Awake.why.clear();
    return Awake.sync();
  },

  /** Makes the real lock match the reasons. @returns {Promise<boolean>} true when the screen is held on */
  sync() {
    if (!Awake.wanted) {
      const { lock } = Awake;
      Awake.lock = null;
      release(lock);
      return Promise.resolve(false);
    }
    if (!Awake.supported()) return Promise.resolve(false);
    if (Awake.lock && !Awake.lock.released) return Promise.resolve(true);
    if (Awake.pending) return Awake.pending;
    // browsers refuse while the app is hidden; reacquire() asks again
    if (document.visibilityState === 'hidden') return Promise.resolve(false);
    Awake.pending = Awake.request();
    return Awake.pending;
  },

  /** Asks the phone for a lock. Low battery mode refuses: the workout carries on, and the screen may dim. */
  async request() {
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (!Awake.wanted) {
        release(lock); // the workout ended while the phone was answering
        return false;
      }
      Awake.lock = lock;
      lock.addEventListener('release', () => {
        if (Awake.lock === lock) Awake.lock = null;
      });
      return true;
    } catch {
      return false;
    } finally {
      Awake.pending = null;
    }
  },

  /** Asks again when the app is back: switching apps or locking the phone takes the lock away. */
  reacquire() {
    if (Awake.wanted && (!Awake.lock || Awake.lock.released)) Awake.sync();
  },
};
