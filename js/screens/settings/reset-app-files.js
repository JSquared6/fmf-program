import { toast } from '../../lib/feedback.js';
import { flush } from '../../storage/save.js';

const OUR_CACHES = 'fmf-'; // other apps on the same site have their own: leave those alone
const RELOAD_AFTER_MS = 700; // time to read the message

/** True when the site can be reached. The name is never in a cache, so this can't be answered by the service worker. */
async function isOnline() {
  try {
    const address = `sw.js/online?${Date.now()}`;
    const answer = await fetch(address, { cache: 'no-store', method: 'HEAD' });
    return navigator.onLine && answer.type !== 'error';
  } catch {
    return false;
  }
}

/** Deletes the saved copies of the app's files. Other apps on this address keep theirs. */
async function deleteCaches() {
  const names = await caches.keys();
  await Promise.all(
    names.filter(name => name.startsWith(OUR_CACHES)).map(name => caches.delete(name)),
  );
}

/** Removes this app's service worker, and no other app's. */
async function removeServiceWorker() {
  const scope = new URL('./', location.href).href;
  const workers = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    workers.filter(worker => worker.scope === scope).map(worker => worker.unregister()),
  );
}

/** For when a screen won't load: deletes the app's own files and downloads them again. The user's data stays. */
export async function resetCache() {
  flush();
  if (!(await isOnline())) {
    toast('No signal. Try again when you are online.');
    return;
  }
  /** A step that fails doesn't stop the reset. */
  const ignore = () => {}; // a browser without caches or a service worker has nothing to delete
  await deleteCaches().catch(ignore);
  await removeServiceWorker().catch(ignore);
  toast('App files cleared. Reloading…');
  setTimeout(() => location.reload(), RELOAD_AFTER_MS);
}
