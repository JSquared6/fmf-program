/* FMF Program · Router, launch animation, and start-up. Loads last. */
'use strict';

/* ======================= ROUTER ======================= */
let route = { name: 'train', args: [] };
let trainTrack = null;   // selected cycle tab on Train
function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }
window.addEventListener('hashchange', () => { closeSheet(); render(); window.scrollTo(0, 0); });
function render() {
  let parts; try { parts = (location.hash.slice(1) || 'train').split('/').map(decodeURIComponent); } catch (e) { parts = ['train']; }
  route = { name: parts[0], args: parts.slice(1) };
  // first run: the welcome screen, unless they followed a link into a specific screen
  if (!S.settings.welcomed && !hasData() && ['train', ''].includes(route.name)) route = { name: 'welcome', args: [] };
  // links to things that don't exist (old bookmarks, typos) go home instead of half-rendering
  const a = route.args;
  const valid = { s: () => !!SESS[a[0]], lib: () => !!LIBS[a[0]] && (a[1] == null || (LIBS[a[0]].data().groups[+a[1]] && LIBS[a[0]].data().groups[+a[1]].items[+a[2]])), my: () => !a[0] || (a[0] === 'edit' && (a[1] === 'new' || !!routineById(a[1]))) || (a[0] === 'run' && !!routineById(a[1])), info: () => ['tests', 'nutrition', 'subs', undefined].includes(a[0]), food: () => !a[0] || /^\d{4}-\d{2}-\d{2}$/.test(a[0]), train: () => !a[0] || !!trackOf(a[0]) }[route.name];
  if (valid && !valid()) { history.replaceState(null, '', '#train'); route = { name: 'train', args: [] }; }
  const tab = { welcome: 'train', s: 'train', train: 'train', food: 'food', combine: 'combine', tests: 'tests', more: 'more', lib: 'more', ex: 'more', settings: 'more', my: 'more', glossary: 'more', flows: 'more', info: 'more' }[route.name] || 'train';
  $$('.tabbar a').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === tab) || (a.dataset.tab === tab && a.setAttribute('aria-current', 'page')));
  $$('.tabbar a').forEach(a => a.dataset.tab === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const V = { welcome: viewWelcome, train: viewTrain, s: viewSession, food: viewFood, combine: viewCombine, tests: viewTests, more: viewMore, lib: viewLib, my: viewMy, settings: viewSettings, glossary: viewGlossary, flows: viewFlows, ex: viewExercises, info: viewInfo }[route.name] || viewTrain;
  if (route.name !== 's' && route.name !== 'combine' && !(route.name === 'my' && route.args[0] === 'run')) Awake.off();
  if (route.name !== 'combine') { clearInterval(clk.timer); clk.timer = null; }
  // a fresh #view each time, so handlers from the last screen never stack up
  const old = $('#view'), fresh = old.cloneNode(false); old.replaceWith(fresh);
  const names = { welcome: 'Welcome', train: 'Train', s: 'Session', food: 'Fuel', combine: 'Phantoms Combine', tests: 'Results', more: 'More', lib: 'Library', my: 'My Workouts', settings: 'Settings', glossary: 'Glossary', flows: 'Mobility Flows', ex: 'Exercise Guide', info: 'Reference' };
  const html = V(...route.args) || '';
  fresh.innerHTML = (/<h1[\s>]/.test(html) ? '' : `<h1 class="sr-only">${names[route.name] || 'FMF Program'}</h1>`) + html;
  document.title = route.name === 'train' ? 'FMF Program' : `${names[route.name] || 'FMF'} · FMF Program`;
  const after = AFTER[route.name]; if (after) after(...route.args);
}
/* ======================= SPLASH ======================= */
function splash() {
  const sp = $('#splash'); if (!sp) return Promise.resolve();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return new Promise(res => {
    setTimeout(() => {
      const mark = $('.brand-mark').getBoundingClientRect(), c = $('.sp-mark').getBoundingClientRect();
      const dx = (mark.left + mark.width / 2) - (c.left + c.width / 2), dy = (mark.top + mark.height / 2) - (c.top + c.height / 2);
      $('.sp-center').style.setProperty('--fly', `translate(${dx}px,${dy}px) scale(${mark.width / c.width})`);
      sp.classList.add('out');
      setTimeout(() => { sp.remove(); res(); }, 550);
    }, reduce ? 200 : 1750);
  });
}
/* ======================= START ======================= */
(async function start() {
  buildModel();
  await DB.open();
  const saved = await DB.get('state');
  S = hydrate(saved);
  applyTheme();
  render();
  if (S.timer) Rest.ensure();
  if (S.bt) { Clock.ensure(); Clock.draw(); }
  splash().then(() => firstTip());
  registerSW();
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
})();
