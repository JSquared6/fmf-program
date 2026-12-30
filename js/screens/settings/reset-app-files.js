import { toast } from '../../lib/feedback.js';
import { flush } from '../../storage/save.js';

/* ---------- troubleshooting: clear the app's saved files, keep the user's data ---------- */
export async function resetCache() {
  flush();
  // the files have to download again, so check for a signal first. The unknown name is never in a cache (v1.19.0)
  try {
    const r = await fetch(`sw.js/online?${Date.now()}`, { cache: 'no-store', method: 'HEAD' });
    if (!navigator.onLine || r.type === 'error') throw 0;
  } catch (e) {
    return toast('No signal. Try again when you are online.');
  }
  // only this app's caches and service worker: other apps on the same site are left alone
  try {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('fmf-')).map(k => caches.delete(k)));
  } catch (e) {}
  try {
    const here = new URL('./', location.href).href,
      regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.filter(r => r.scope === here).map(r => r.unregister()));
  } catch (e) {}
  toast('App files cleared. Reloading…');
  setTimeout(() => location.reload(), 700);
}
