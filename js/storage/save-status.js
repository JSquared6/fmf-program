const QUOTA_ERROR_NAMES = ['QuotaExceededError', 'NS_ERROR_DOM_QUOTA_REACHED'];
const QUOTA_ERROR_CODES = [22, 1014]; // the numbers older browsers use for the same error

/** The phone (or the browser's share for this site) is out of space. Browsers name this differently. */
const isQuota = error =>
  !!error && (QUOTA_ERROR_NAMES.includes(error.name) || QUOTA_ERROR_CODES.includes(error.code));

/** @type {(status: 'ok'|'low'|'full'|'failed') => void} */
let tellSaveStatus = () => {};

/** Calls `listener` after every save with how it went: 'ok', 'low', 'full' or 'failed'. js/app/save-warning.js shows it. */
export function onSaveStatus(listener) {
  tellSaveStatus = listener;
}

/**
 * Reports how a save went. Nothing stored is 'full' or 'failed'; stored, but the database is out of space, is 'low'. A full
 * localStorage alone is fine: it's a small spare copy, and the database holds the data.
 */
export function saveTrouble(saved, localError, databaseError) {
  if (!saved) tellSaveStatus(isQuota(localError) || isQuota(databaseError) ? 'full' : 'failed');
  else if (isQuota(databaseError)) tellSaveStatus('low');
  else tellSaveStatus('ok');
}
