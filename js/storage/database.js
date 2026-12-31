import { saveTrouble } from './save-status.js';

/* Where the data is kept: the phone's database (IndexedDB), with a small spare copy in localStorage. Either can be missing,
   blocked or full (private browsing, locked-down phones), and the app then runs on the other one. */

const DATABASE = 'fmf-program';
const TABLE = 'kv';
const LOCAL_PREFIX = 'fmf-'; // every localStorage key of this app; the calorie app shares the address and must not clash
const OPEN_LIMIT_MS = 2500; // never hang start-up on a database that doesn't answer

/** Reads one entry of the spare copy; null when it's missing or damaged. */
function readLocal(key) {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_PREFIX + key));
  } catch (error) {
    return null;
  }
}

/** Removes entries from the spare copy. */
function removeLocal(keys) {
  for (const key of keys) {
    try {
      localStorage.removeItem(LOCAL_PREFIX + key);
    } catch (error) {
      // blocked storage: there is nothing to remove
    }
  }
}

/** Opens the database, or gives null when it's missing, blocked or doesn't answer in time. */
function openDatabase() {
  return new Promise(resolve => {
    const giveUp = setTimeout(() => resolve(null), OPEN_LIMIT_MS);
    /** Gives the database, or null, and stops waiting. */
    const finish = database => {
      clearTimeout(giveUp);
      resolve(database);
    };
    try {
      const request = window.indexedDB.open(DATABASE, 1);
      /** The first time on this phone: makes the table. */
      request.onupgradeneeded = () => request.result.createObjectStore(TABLE);
      /** The database is open. */
      request.onsuccess = () => finish(request.result);
      /** Blocked storage, or another tab in the way: the app goes on without a database. */
      request.onerror = request.onblocked = () => finish(null);
    } catch (error) {
      finish(null);
    }
  });
}

/** Reads one entry of the database; null when it can't be read. */
function readDatabase(key) {
  return new Promise(resolve => {
    try {
      const request = DB.db.transaction(TABLE).objectStore(TABLE).get(key);
      /** The value, or null when there is none. */
      request.onsuccess = () => resolve(request.result ?? null);
      /** A value that can't be read counts as none. */
      request.onerror = () => resolve(null);
    } catch (error) {
      resolve(null);
    }
  });
}

/**
 * Runs `change(table)` as one transaction: all of it is stored, or none of it.
 * @returns {Promise<void>} rejects with the browser's error when nothing was stored
 */
function changeDatabase(change) {
  return new Promise((resolve, reject) => {
    const transaction = DB.db.transaction(TABLE, 'readwrite');
    /** Everything is written. */
    transaction.oncomplete = () => resolve();
    /** Nothing is written: a transaction does all or nothing. */
    transaction.onerror = transaction.onabort = () =>
      reject(transaction.error || new Error('write failed'));
    change(transaction.objectStore(TABLE));
  });
}

/** The localStorage half of one save. Remembers the first error, so it can be reported. */
class LocalSave {
  /** @param {[string, object, string][]} puts what to store: key, value, JSON */
  constructor(puts) {
    this.json = new Map(puts.map(([key, , json]) => [key, json]));
    this.error = null;
  }

  /** Stores these keys, in order. True when all of them fit. */
  put(keys) {
    let allStored = true;
    for (const key of keys) {
      try {
        localStorage.setItem(LOCAL_PREFIX + key, this.json.get(key));
      } catch (error) {
        this.error ||= error;
        allStored = false;
      }
    }
    return allStored;
  }
}

export const DB = {
  /** The open database, or null while the app runs on localStorage alone. */
  db: null,

  /** The channel that tells other tabs about a save, when the browser has one. js/app/other-tabs.js sets it. */
  bc: null,

  /** Opens the database. Always resolves, also when there is none. */
  async open() {
    DB.db = await openDatabase();
    if (!DB.db) return;
    /** Lets go when another tab needs a newer database. */
    DB.db.onversionchange = () => {
      DB.db.close();
      DB.db = null;
    };
  },

  /** Reads one entry from both places and returns whichever copy was saved last. */
  async get(key) {
    const spare = readLocal(key);
    const main = DB.db ? await readDatabase(key) : null;
    if (!main || !spare) return main || spare;
    return (spare._saved || 0) > (main._saved || 0) ? spare : main;
  },

  /** Keeps a spare copy under its own key: in the database when there is one, else in localStorage. True when stored. */
  async keep(key, value) {
    const json = JSON.stringify(value);
    try {
      if (DB.db) {
        await changeDatabase(table => table.put(JSON.parse(json), key));
        return true;
      }
    } catch (error) {
      // no room or no access there: try the other place
    }
    return new LocalSave([[key, value, json]]).put([key]);
  },

  /** Deletes one entry from both places. */
  drop(key) {
    removeLocal([key]);
    if (DB.db) changeDatabase(table => table.delete(key)).catch(() => {});
  },

  /**
   * One save: `meta` plus the months that changed. Each place stores it whole or keeps its last good copy.
   *
   * localStorage holds only the keys in `mirror`. If the database fails, the other keys go there too, when there's room.
   * How it went is reported to saveTrouble(), which warns the user in plain words.
   * @param {[string, object, string][]} puts key, value and JSON; months first and `meta` last, so a stored `meta` never
   *   names a month that isn't there yet
   * @param {Set<string>} mirror the keys to keep in localStorage as well (every key when there is no database)
   * @param {string[]} drops keys to delete from both places
   * @param {string[]} oldMirrored months to remove from localStorage, but only once the database has the save
   * @returns {Promise<boolean>} true once one place holds the whole save
   */
  async write(puts, mirror, drops, oldMirrored) {
    const keys = puts.map(([key]) => key);
    const local = new LocalSave(puts);
    const mirrorStored = local.put(keys.filter(key => mirror.has(key)));
    removeLocal(drops);

    if (!DB.db) {
      const stored = mirrorStored && keys.every(key => mirror.has(key));
      saveTrouble(stored, local.error, null);
      return stored;
    }
    try {
      await changeDatabase(table => {
        for (const [key, , json] of puts) table.put(JSON.parse(json), key);
        for (const key of drops) table.delete(key);
      });
    } catch (error) {
      const restStored = local.put(keys.filter(key => !mirror.has(key)));
      const stored = mirrorStored && restStored && local.put(['meta']); // meta again, so it's still written last
      saveTrouble(stored, local.error, error);
      return stored;
    }
    removeLocal(oldMirrored);
    saveTrouble(true, local.error, null);
    return true;
  },
};
