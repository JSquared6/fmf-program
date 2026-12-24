/* FMF Program · Router, launch animation, and start-up. Loads last. */
'use strict';

/* ======================= ROUTER ======================= */
// Exercise and flow names inside a sentence are spans, so they wrap: Enter and Space open them, like a button.
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('span.ex-link')) { e.preventDefault(); e.target.click(); } });
let route = { name: 'train', args: [] };
let trainTrack = null;   // selected cycle tab on Train
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
// Lists people come back to keep their scroll position (v1.9.0): Progress, the Exercise Guide, the libraries, Program map.
const scrollMem = new Map(), KEEP_SCROLL = /^#(progress|tests|ex|map|lib\/[a-z]+|food\/history|progress\/(tests|prs|runs|insights))$/;
let lastHash = location.hash;
window.addEventListener('hashchange', () => {
  if (KEEP_SCROLL.test(lastHash)) scrollMem.set(lastHash, window.scrollY || 0);
  lastHash = location.hash;
  closeSheet(); render();
  const y = KEEP_SCROLL.test(location.hash) ? scrollMem.get(location.hash) || 0 : 0;
  window.scrollTo(0, y);
});
function render() {
  let parts; try { parts = (location.hash.slice(1) || 'train').split('/').map(decodeURIComponent); } catch (e) { parts = ['train']; }
  route = { name: parts[0], args: parts.slice(1) };
  // first run: the welcome screen, unless they followed a link into a specific screen
  if (!S.settings.welcomed && !hasData() && ['train', ''].includes(route.name)) route = { name: 'welcome', args: [] };
  // links to things that don't exist (old bookmarks, typos) go home instead of half-rendering
  const a = route.args;
  const G = () => LIBS[a[0]].data().groups, grp = () => /^\d+$/.test(a[1]) && G()[+a[1]];
  const valid = { s: () => own(SESS, a[0]), lib: () => own(LIBS, a[0]) && (a[1] == null || (grp() && (a[2] == null || (/^\d+$/.test(a[2]) && !!grp().items[+a[2]])))),
    more: () => !a[0] || own(MORE_SECTIONS, a[0]), settings: () => !a[0] || a[0] === 'profile', guide: () => !a[0] || /^[0-4]$/.test(a[0]), welcome: () => !a[0] || /^[0-7]$/.test(a[0]), my: () => !a[0] || (a[0] === 'edit' && (a[1] === 'new' || !!routineById(a[1]))) || (a[0] === 'run' && !!routineById(a[1])), info: () => ['tests', 'nutrition', 'subs', 'new', undefined].includes(a[0]),
    progress: () => progressArgs(a), tests: () => progressArgs(a), map: () => !a[0] || !!trackOf(a[0]), food: () => !a[0] || a[0] === 'history' || /^\d{4}-\d{2}-\d{2}$/.test(a[0]), train: () => !a[0] || !!trackOf(a[0]) }[route.name];
  // unknown screens (old bookmarks, typos, hostile links) go home instead of half-rendering
  const known = ['welcome', 'guide', 'train', 'map', 's', 'food', 'combine', 'tests', 'progress', 'more', 'lib', 'my', 'settings', 'glossary', 'flows', 'ex', 'info'];
  if (!known.includes(route.name) || (valid && !valid())) { history.replaceState(null, '', '#train'); route = { name: 'train', args: [] }; }
  const tab = { guide: 'more', welcome: 'train', s: 'train', train: 'train', map: 'train', food: 'food', combine: 'progress', tests: 'progress', progress: 'progress', more: 'more', lib: 'more', ex: 'more', settings: 'more', my: 'more', glossary: 'more', flows: 'more', info: 'more' }[route.name] || 'train';
  $$('.tabbar a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const V = { guide: viewGuide, welcome: viewWelcome, train: viewTrain, map: viewMap, s: viewSession, food: viewFood, combine: viewCombine, tests: viewTests, progress: viewTests, more: viewMore, lib: viewLib, my: viewMy, settings: viewSettings, glossary: viewGlossary, flows: viewFlows, ex: viewExercises, info: viewInfo }[route.name] || viewTrain;
  if (route.name !== 's' && !(route.name === 'my' && route.args[0] === 'run')) Awake.off('page');
  if (route.name !== 'combine') Awake.off('combine');
  if (route.name !== 'combine') { clearInterval(clk.timer); clk.timer = null; }
  clearInterval(sTick); sTick = null;   // the session strip's elapsed clock
  // a fresh #view each time, so handlers from the last screen never stack up
  const old = $('#view'), fresh = old.cloneNode(false); old.replaceWith(fresh);
  const names = { guide: 'How the program works', welcome: 'Welcome', train: 'Train', map: 'Program map', s: 'Session', food: 'Fuel', combine: 'Phantoms Combine', tests: 'Progress', progress: 'Progress', more: 'More', lib: 'Library', my: 'My Workouts', settings: 'Settings', glossary: 'Glossary', flows: 'Mobility Flows', ex: 'Exercise Guide', info: 'Reference' };
  let html;
  try { html = V(...route.args) || ''; } catch (err) { return crashCard(err); }
  fresh.innerHTML = (/<h1[\s>]/.test(html) ? '' : `<h1 class="sr-only">${names[route.name] || 'FMF Program'}</h1>`) + html;
  paint(fresh);
  document.title = route.name === 'train' ? 'FMF Program' : `${names[route.name] || 'FMF'} · FMF Program`;
  const after = AFTER[route.name === 'progress' ? 'tests' : route.name]; if (after) { try { after(...route.args); } catch (err) { return crashCard(err); } }
  try { maybeTour(); } catch (e) { }
}
// Progress sub-screens (v1.9.0): chart/<metric>, edit, insights, test/<type>, tests, prs, runs.
function progressArgs(a) {
  if (!a[0]) return true;
  if (a[0] === 'chart') return DASH_IDS.includes(a[1]) && a.length === 2;
  if (a[0] === 'test') return own(TESTS, a[1]) && a.length === 2;
  return ['edit', 'insights', 'tests', 'prs', 'runs'].includes(a[0]) && a.length === 1;
}
/* A screen that fails shows this card instead of a blank page. The data is untouched, and a backup is one tap away. */
function crashCard(err) {
  try { flush(); } catch (e) { }
  const v = $('#view'); if (!v) return;
  v.innerHTML = `<section class="card stack crash" role="alert"><h1 class="h-crash">This screen didn't load</h1>
    <p class="m0">Your training data is safe on this phone. Go back to Train, or save a backup first if you're worried.</p>
    <div class="grid2"><button class="btn primary" id="cAgain">Try again</button><button class="btn" id="cExp">Save a backup</button></div>
    <button class="btn" id="cHome">Go to Train</button>
    <button class="btn small" id="cReset">Reset app files (keeps your data)</button>
    <details><summary class="muted">Details for support</summary><pre class="crash-msg">${esc(String(err && (err.stack || err.message) || err)).slice(0, 1500)}</pre></details></section>`;
  $('#cHome').addEventListener('click', () => { history.replaceState(null, '', '#train'); try { render(); } catch (e) { } });
  $('#cExp').addEventListener('click', exportData);
  $('#cAgain').addEventListener('click', () => { try { render(); } catch (e) { } });
  $('#cReset').addEventListener('click', e => confirmTap(e.currentTarget, 'Tap again to reset app files', resetCache));
}
// Anything that slips through still gets the data saved.
addEventListener('error', () => { try { flush(); } catch (e) { } });
addEventListener('unhandledrejection', () => { try { flush(); } catch (e) { } });
// Another tab or window of the app saved: pick up its data instead of overwriting it later.
function onOtherTab() {
  loadAll().then(r => {
    if (!r || !(r.data._saved > (S._saved || 0))) return;
    S = hydrate(r.data); rememberStored(r); stampBase(S); applyTheme();
    if (!document.activeElement || !document.activeElement.matches('input, textarea, select')) render();
  }).catch(() => { });
}
try { const bc = new BroadcastChannel('fmf-program'); bc.onmessage = e => { if (e.data === 'saved') onOtherTab(); }; DB.bc = bc; } catch (e) { }
addEventListener('storage', e => { if (e.key === 'fmf-meta' && !DB.bc) onOtherTab(); });
// Never run inside someone else's page (clickjacking): break out of any frame.
if (window.top !== window.self) { try { window.top.location.replace(location.href); } catch (e) { document.documentElement.classList.add('framed'); } }
/* ======================= SPLASH ======================= */
// The full animation plays on the first launch only. Later launches, and phones set to reduce motion, open straight to the app.
function splash() {
  const sp = $('#splash'); if (!sp) return Promise.resolve();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || S.settings.splashSeen) { sp.remove(); return Promise.resolve(); }
  S.settings.splashSeen = true; save();
  return new Promise(res => {
    setTimeout(() => {
      const mark = $('.brand-mark').getBoundingClientRect(), c = $('.sp-mark').getBoundingClientRect();
      const k = cssScale(), dx = ((mark.left + mark.width / 2) - (c.left + c.width / 2)) / k, dy = ((mark.top + mark.height / 2) - (c.top + c.height / 2)) / k;
      $('.sp-center').style.setProperty('--fly', `translate(${dx}px,${dy}px) scale(${mark.width / c.width})`);
      sp.classList.add('out');
      setTimeout(() => { sp.remove(); res(); }, 680);
    }, 2200);
  });
}
/* ======================= START ======================= */
(async function start() {
  buildModel();
  await DB.open();
  // v1.7.0 layout first. Nothing there yet (the first launch after the update): the old single copy, moved into the new layout.
  // A month that can't be read while the old copy still exists: both are merged, newest record wins.
  const found = await loadAll(), legacy = (!found || found.missing.length) ? await DB.get('state') : null;
  if (found && !legacy) { S = hydrate(found.data); dataRead = true; rememberStored(found); }
  else {
    S = found ? hydrate(mergeState(hydrate(found.data), hydrate(legacy), +legacy._saved || 0, +found.meta._saved || 0)) : hydrate(legacy);
    dataRead = true;
    if (legacy) moveToChunks().catch(() => { });
  }
  stampBase(S);
  applyTheme();
  render();
  if (S.timer) Rest.ensure();
  if (S.bt) { Clock.ensure(); Clock.draw(); if (Clock.running()) Awake.on('stopwatch'); }
  splash().then(() => { if (!maybeWhatsNew()) firstTip(); });
  registerSW();
})();
