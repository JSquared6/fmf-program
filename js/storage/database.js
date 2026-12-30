import { saveTrouble } from './save-status.js';

export const DB = {
  db: null,
  // IndexedDB can be missing or blocked (private browsing, locked-down profiles). The app then runs on the localStorage mirror.
  open() {
    return new Promise(res => {
      const done = () => res();
      const guard = setTimeout(done, 2500); // never hang start-up on a stuck open
      try {
        if (!window.indexedDB) {
          clearTimeout(guard);
          return done();
        }
        const rq = indexedDB.open('fmf-program', 1);
        rq.onupgradeneeded = () => {
          try {
            rq.result.createObjectStore('kv');
          } catch (e) {}
        };
        rq.onsuccess = () => {
          clearTimeout(guard);
          DB.db = rq.result;
          DB.db.onversionchange = () => {
            try {
              DB.db.close();
            } catch (e) {}
            DB.db = null;
          };
          done();
        };
        rq.onerror = rq.onblocked = () => {
          clearTimeout(guard);
          DB.db = null;
          done();
        };
      } catch (e) {
        clearTimeout(guard);
        done();
      }
    });
  },
  // Reads IndexedDB and the localStorage mirror and returns whichever copy was saved last.
  get(k) {
    let ls = null;
    try {
      ls = JSON.parse(localStorage.getItem('fmf-' + k));
    } catch (e) {
      ls = null;
    }
    return new Promise(res => {
      if (!DB.db) {
        res(ls);
        return;
      }
      const pick = idb =>
        res(!idb ? ls : !ls ? idb : (ls._saved || 0) > (idb._saved || 0) ? ls : idb);
      try {
        const rq = DB.db.transaction('kv').objectStore('kv').get(k);
        rq.onsuccess = () => pick(rq.result ?? null);
        rq.onerror = () => pick(null);
      } catch (e) {
        pick(null);
      }
    });
  },
  // Writes both copies. Each write is all-or-nothing (a localStorage item or one IndexedDB transaction), so a failed
  // write leaves the last good copy in place instead of half-written data. Resolves true once at least one store holds it.
  // Trouble is reported to saveTrouble(), which tells the user in plain words and offers a backup.
  set(k, v) {
    let lsOk = true,
      lsErr = null,
      json = '';
    try {
      json = JSON.stringify(v);
      localStorage.setItem('fmf-' + k, json);
    } catch (e) {
      lsOk = false;
      lsErr = e;
    }
    if (!DB.db) {
      saveTrouble(lsOk, lsErr, null);
      return Promise.resolve(lsOk);
    }
    return new Promise(res => {
      let settled = false;
      const end = (ok, err) => {
        if (settled) return;
        settled = true;
        saveTrouble(ok, lsErr, err);
        res(ok);
      };
      try {
        const tx = DB.db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(JSON.parse(json || JSON.stringify(v)), k);
        tx.oncomplete = () => end(true, null);
        tx.onerror = tx.onabort = () => end(lsOk, tx.error || new Error('write failed'));
      } catch (e) {
        end(lsOk, e);
      }
    });
  },
  // A spare copy under its own key: IndexedDB first (it has the room), localStorage if that's all there is. Resolves true if stored.
  keep(k, v) {
    return new Promise(res => {
      const ls = () => {
        try {
          localStorage.setItem('fmf-' + k, JSON.stringify(v));
          res(true);
        } catch (e) {
          res(false);
        }
      };
      if (!DB.db) return ls();
      try {
        const tx = DB.db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(JSON.parse(JSON.stringify(v)), k);
        tx.oncomplete = () => res(true);
        tx.onerror = tx.onabort = ls;
      } catch (e) {
        ls();
      }
    });
  },
  drop(k) {
    try {
      localStorage.removeItem('fmf-' + k);
    } catch (e) {}
    try {
      if (DB.db) DB.db.transaction('kv', 'readwrite').objectStore('kv').delete(k);
    } catch (e) {}
  },
  // One save (v1.7.0): `meta` plus the month chunks that changed, in one IndexedDB transaction (all or nothing).
  // puts are [key, value, json], chunks first and `meta` last, so a copy of `meta` never names a chunk that isn't there yet.
  // localStorage keeps a spare copy of the keys in `mirror` (every key when IndexedDB is missing). drops are deleted from both;
  // lsDrops (old months in the spare copy) only once IndexedDB has the save. If IndexedDB fails, the other keys go to
  // localStorage too, when there's room. Resolves true once one store holds the whole save.
  write(puts, mirror, drops, lsDrops) {
    let lsOk = true,
      lsErr = null;
    const lsPut = k => {
      const p = puts.find(x => x[0] === k);
      try {
        localStorage.setItem('fmf-' + k, p[2]);
        return true;
      } catch (e) {
        lsErr = lsErr || e;
        return false;
      }
    };
    const lsDel = ks => {
      for (const k of ks) {
        try {
          localStorage.removeItem('fmf-' + k);
        } catch (e) {}
      }
    };
    // chunks first, meta last (as puts are ordered)
    for (const [k] of puts) if (mirror.has(k) && !lsPut(k)) lsOk = false;
    lsDel(drops);
    const lsAll = () => lsOk && puts.every(([k]) => mirror.has(k));
    if (!DB.db) {
      saveTrouble(lsAll(), lsErr, null);
      return Promise.resolve(lsAll());
    }
    return new Promise(res => {
      let settled = false;
      const end = (ok, err) => {
        if (settled) return;
        settled = true;
        saveTrouble(ok, lsErr, err);
        res(ok);
      };
      const fallback = err => {
        // IndexedDB failed: the rest of the save goes to localStorage, then meta again (last)
        let ok = lsOk;
        for (const [k] of puts) if (!mirror.has(k) && !lsPut(k)) ok = false;
        if (ok && !lsPut('meta')) ok = false;
        end(ok, err);
      };
      try {
        const tx = DB.db.transaction('kv', 'readwrite'),
          st = tx.objectStore('kv');
        for (const [k, , json] of puts) st.put(JSON.parse(json), k);
        for (const k of drops) st.delete(k);
        tx.oncomplete = () => {
          lsDel(lsDrops);
          end(true, null);
        };
        tx.onerror = tx.onabort = () => fallback(tx.error || new Error('write failed'));
      } catch (e) {
        fallback(e);
      }
    });
  },
};
