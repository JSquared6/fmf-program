// The phone (or the browser's share for this site) is out of space. Browsers name this differently.
const isQuota = e =>
  !!e &&
  (e.name === 'QuotaExceededError' ||
    e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    e.code === 22 ||
    e.code === 1014);

let tellSaveStatus = () => {};

/** Calls `listener` after every save with how it went: 'ok', 'low', 'full' or 'failed'. js/app/save-warning.js shows it. */
export function onSaveStatus(listener) {
  tellSaveStatus = listener;
}

/**
 * After every save: nothing stored is 'full' or 'failed'; stored, but the database is out of space, is 'low'. A full
 * localStorage alone is fine: it's a small spare copy, and the database holds the data.
 */
export function saveTrouble(saved, lsErr, idbErr) {
  if (!saved) tellSaveStatus(isQuota(lsErr) || isQuota(idbErr) ? 'full' : 'failed');
  else if (isQuota(idbErr)) tellSaveStatus('low');
  else tellSaveStatus('ok');
}
