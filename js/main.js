/* FMF Program · Router, launch animation, and start-up. Loads last. */
'use strict';

/* ======================= ROUTER ======================= */
// Exercise and flow names inside a sentence are spans, so they wrap: Enter and Space open them, like a button.
document.addEventListener('keydown', e => {
  if (
    (e.key === 'Enter' || e.key === ' ') &&
    e.target.matches &&
    e.target.matches('span.ex-link')
  ) {
    e.preventDefault();
    e.target.click();
  }
});
let route = { name: 'train', args: [] };
let trainTrack = null; // selected cycle tab on Train
/* ---------- navigation (v1.14.0): Back always goes to the screen you were just on ----------
   navStack is this visit's trail of screens and navPos is where we are in it. It mirrors the browser's history (each entry's
   state holds its place, n), so the ← button on a screen and the phone's own back button or swipe do the same thing.
   - Going to a screen already behind us steps back to it, so Back never bounces between two screens.
   - Stepping from session to session swaps the screen: Back leaves for where you came from.
   - Train is always at the bottom of the trail. */
const normHash = h => (h && h !== '#' ? h : '#train');
const NAV_SWAP = [/^#s\//]; // screens of one kind: moving between two of them swaps
let navStack = [normHash(location.hash)],
  navPos = 0;
let navBusy = 0,
  navNext = null,
  navBounce = false,
  navSwap = false;
const navSave = () => {
  try {
    sessionStorage.setItem('fmf-nav', JSON.stringify(navStack));
  } catch (e) {}
};
const navStamp = () => {
  try {
    history.replaceState({ n: navPos }, '');
  } catch (e) {}
  navSave();
};
function navStart() {
  const here = normHash(location.hash),
    st = history.state;
  let old = null;
  try {
    old = JSON.parse(sessionStorage.getItem('fmf-nav'));
  } catch (e) {}
  // a reload: pick the trail up where it was
  if (
    st &&
    Number.isInteger(st.n) &&
    Array.isArray(old) &&
    old.every(x => typeof x === 'string' && x[0] === '#') &&
    old[st.n] === here
  ) {
    navStack = old;
    navPos = st.n;
    return;
  }
  navStack = ['#train'];
  navPos = 0;
  // opened straight on another screen: put Train underneath it, so Back has somewhere to go
  if (here !== '#train') {
    try {
      history.replaceState({ n: 0 }, '', '#train');
      history.pushState({ n: 1 }, '', here);
      navStack.push(here);
      navPos = 1;
    } catch (e) {
      navStack = [here];
    }
    navSave();
  } else navStamp();
}
// On the first screen there is nothing behind us, so the phone's back would leave the app with a sheet still open.
// One spare history entry for that screen takes the back press instead, and popstate closes the sheet.
function sheetGuard() {
  if (navPos === 0 && !(history.state && history.state.guard)) {
    try {
      history.pushState({ n: 0, guard: 1 }, '');
    } catch (e) {}
  }
}
addEventListener('popstate', () => {
  if (
    navPos === 0 &&
    $('#sheet').open &&
    !(history.state && history.state.guard) &&
    normHash(location.hash) === navStack[0]
  )
    closeSheet();
});
// Back between two entries with the same address fires no hashchange, so navPos moves here. Without this, a later step
// back to the start went one page too far and left the app (v1.19.0).
addEventListener('popstate', () => {
  const st = history.state,
    h = normHash(location.hash);
  if (h === lastHash && st && Number.isInteger(st.n) && !st.guard && navStack[st.n] === h)
    navPos = st.n;
});
function navSteps(k) {
  navBusy = Date.now();
  history.go(k);
}
function go(hash) {
  hash = normHash(hash);
  const here = normHash(location.hash);
  if (navBusy && Date.now() - navBusy < 500) return; // a step back is on its way: a double tap doesn't take two
  if (here === hash) return render();
  // leaving the welcome screens: they don't stay behind Back
  if (route.name === 'welcome' && !/^#welcome/.test(hash) && navPos > 0) {
    if (hash !== '#train') navNext = hash;
    return navSteps(-navPos);
  }
  const k = navStack.lastIndexOf(hash, navPos - 1);
  if (navPos > 0 && k >= 0) return navSteps(k - navPos);
  if (NAV_SWAP.some(r => r.test(here) && r.test(hash)) && navPos > 0) {
    navSwap = true;
    location.replace(hash);
    return;
  }
  location.hash = hash;
}
// Every link to a screen goes through go(), so links follow the same rules as buttons.
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || a.target)
    return;
  e.preventDefault();
  go(a.getAttribute('href'));
});
// What the ← button calls a screen.
const SCREEN_NAMES = {
  guide: 'How the program works',
  welcome: 'Welcome',
  train: 'Train',
  map: 'Program map',
  s: 'Session',
  body: 'Body',
  combine: 'Phantoms Combine',
  tests: 'Progress',
  progress: 'Progress',
  more: 'More',
  lib: 'Library',
  my: 'My Workouts',
  settings: 'Settings',
  glossary: 'Glossary',
  flows: 'Mobility Flows',
  ex: 'Exercise Guide',
  info: 'Reference',
};
function screenName(hash) {
  const [n, a, b] = normHash(hash).slice(1).split('/');
  if (n === 's' && own(SESS, a)) return SESS[a].day.session;
  if (n === 'lib' && own(LIBS, a)) return LIBS[a].name;
  if (n === 'more' && own(MORE_SECTIONS, a)) return MORE_SECTIONS[a].title;
  if (n === 'progress' && a === 'chart' && own(METRIC, b)) return METRIC[b].label;
  if (n === 'progress' && a)
    return (
      {
        edit: 'Edit Progress',
        tests: 'Tests',
        prs: 'Lift PRs',
        runs: 'Runs and Rucks',
        insights: 'Insights',
      }[a] || (a === 'test' && own(TESTS, b) ? TESTS[b].label : 'Progress')
    );
  if (n === 'settings' && a === 'profile') return 'Your Profile';
  if (n === 'info')
    return (
      { new: "What's New", nutrition: 'Nutrition', subs: 'Equipment Substitutions' }[a] || 'Tests'
    );
  return own(SCREEN_NAMES, n) ? SCREEN_NAMES[n] : 'Back';
}
// Points each ← button at the screen we came from, and names it.
function wireBack(root) {
  if (navPos < 1) return;
  const prev = navStack[navPos - 1],
    name = screenName(prev);
  $$('[data-back]', root).forEach(b => {
    b.dataset.back = prev;
    if (b.classList.contains('m0')) b.setAttribute('aria-label', `Back to ${name}`);
    else b.textContent = `← ${name}`;
  });
}
// Long lists keep their scroll position when reopened; any screen keeps it when you come Back to it.
const scrollMem = new Map(),
  KEEP_SCROLL = /^#(progress|tests|ex|map|lib\/[a-z]+|progress\/(tests|prs|runs|insights))$/;
let lastHash = normHash(location.hash);
window.addEventListener('hashchange', () => {
  const here = normHash(location.hash),
    st = history.state;
  navBusy = 0;
  if (navBounce) {
    navBounce = false;
    if (here === lastHash) return;
  }
  const known = st && Number.isInteger(st.n) && navStack[st.n] === here,
    back = known && st.n < navPos;
  // the phone's back with a sheet open closes the sheet and stays on the screen
  if (back && !navNext && $('#sheet').open && st.n === navPos - 1) {
    closeSheet();
    navBounce = true;
    history.go(1);
    return;
  }
  if (known) navPos = st.n;
  else if (navSwap) {
    navStack[navPos] = here;
    navStamp();
  } else {
    navStack = navStack.slice(0, ++navPos);
    navStack.push(here);
    navStamp();
  }
  navSwap = false;
  if (navNext) {
    const h = navNext;
    navNext = null;
    route = { name: 'train', args: [] };
    lastHash = here;
    return void (location.hash = h);
  }
  scrollMem.set(lastHash, window.scrollY || 0);
  lastHash = here;
  closeSheet();
  render();
  // keyboard and screen reader users start at the top of the new screen, not on the button that is gone
  if (!$('#sheet').open) $('#view').focus({ preventScroll: true });
  window.scrollTo(0, back || KEEP_SCROLL.test(here) ? scrollMem.get(here) || 0 : 0);
});
function render() {
  let parts;
  try {
    parts = (location.hash.slice(1) || 'train').split('/').map(decodeURIComponent);
  } catch (e) {
    parts = ['train'];
  }
  // Body lived under Fuel until v1.30.0: its old address still opens it. The other Fuel screens go home, like any unknown one.
  if (parts[0] === 'food' && parts[1] === 'body') {
    parts = ['body'];
    history.replaceState({ n: navPos }, '', '#body');
    navStack[navPos] = lastHash = '#body';
    navSave();
  }
  route = { name: parts[0], args: parts.slice(1) };
  // first run: the welcome screen, unless they followed a link into a specific screen
  if (!S.settings.welcomed && !hasData() && ['train', ''].includes(route.name))
    route = { name: 'welcome', args: [] };
  // links to things that don't exist (old bookmarks, typos) go home instead of half-rendering
  const a = route.args;
  const G = () => LIBS[a[0]].data().groups,
    grp = () => /^\d+$/.test(a[1]) && G()[+a[1]];
  const valid = {
    s: () => own(SESS, a[0]),
    lib: () =>
      own(LIBS, a[0]) &&
      (a[1] == null || (grp() && (a[2] == null || (/^\d+$/.test(a[2]) && !!grp().items[+a[2]])))),
    more: () => !a[0] || own(MORE_SECTIONS, a[0]),
    settings: () => !a[0] || a[0] === 'profile',
    guide: () => !a[0] || /^[0-4]$/.test(a[0]),
    welcome: () => !a[0] || /^[01]$/.test(a[0]),
    my: () =>
      !a[0] ||
      (a[0] === 'edit' && (a[1] === 'new' || !!routineById(a[1]))) ||
      (a[0] === 'run' && !!routineById(a[1])),
    info: () => ['tests', 'nutrition', 'subs', 'new', undefined].includes(a[0]),
    progress: () => progressArgs(a),
    tests: () => progressArgs(a),
    map: () => !a[0] || !!trackOf(a[0]),
    body: () => !a[0],
    train: () => !a[0] || !!trackOf(a[0]),
  }[route.name];
  // unknown screens (old bookmarks, typos, hostile links) go home instead of half-rendering
  const known = [
    'welcome',
    'guide',
    'train',
    'map',
    's',
    'body',
    'combine',
    'tests',
    'progress',
    'more',
    'lib',
    'my',
    'settings',
    'glossary',
    'flows',
    'ex',
    'info',
  ];
  if (!known.includes(route.name) || (valid && !valid())) {
    history.replaceState({ n: navPos }, '', '#train');
    navStack[navPos] = lastHash = '#train';
    navSave();
    route = { name: 'train', args: [] };
  }
  const tab =
    {
      guide: 'more',
      welcome: 'train',
      s: 'train',
      train: 'train',
      map: 'train',
      body: 'progress',
      combine: 'progress',
      tests: 'progress',
      progress: 'progress',
      more: 'more',
      lib: 'more',
      ex: 'more',
      settings: 'more',
      my: 'more',
      glossary: 'more',
      flows: 'more',
      info: 'more',
    }[route.name] || 'train';
  $$('.tabbar a').forEach(a =>
    a.dataset.tab === tab
      ? a.setAttribute('aria-current', 'page')
      : a.removeAttribute('aria-current'),
  );
  const V =
    {
      guide: viewGuide,
      welcome: viewWelcome,
      train: viewTrain,
      map: viewMap,
      s: viewSession,
      body: viewBody,
      combine: viewCombine,
      tests: viewTests,
      progress: viewTests,
      more: viewMore,
      lib: viewLib,
      my: viewMy,
      settings: viewSettings,
      glossary: viewGlossary,
      flows: viewFlows,
      ex: viewExercises,
      info: viewInfo,
    }[route.name] || viewTrain;
  if (route.name !== 's' && !(route.name === 'my' && route.args[0] === 'run')) Awake.off('page');
  if (route.name !== 'combine') Awake.off('combine');
  if (route.name !== 'combine') {
    clearInterval(clk.timer);
    clk.timer = null;
  }
  clearInterval(sTick);
  sTick = null; // the session strip's elapsed clock
  // a fresh #view each time, so handlers from the last screen never stack up
  const old = $('#view'),
    fresh = old.cloneNode(false);
  old.replaceWith(fresh);
  const names = SCREEN_NAMES;
  let html;
  try {
    html = V(...route.args) || '';
  } catch (err) {
    return crashCard(err);
  }
  fresh.innerHTML =
    (/<h1[\s>]/.test(html)
      ? ''
      : `<h1 class="sr-only">${names[route.name] || 'FMF Program'}</h1>`) + html;
  paint(fresh);
  wireBack(fresh);
  document.title =
    route.name === 'train' ? 'FMF Program' : `${names[route.name] || 'FMF'} · FMF Program`;
  const after = AFTER[route.name === 'progress' ? 'tests' : route.name];
  if (after) {
    try {
      after(...route.args);
    } catch (err) {
      return crashCard(err);
    }
  }
  if (tipDue && route.name !== 'welcome') {
    tipDue = false;
    setTimeout(firstTip, 60);
  }
  try {
    maybeTour();
  } catch (e) {}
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
  try {
    flush();
  } catch (e) {}
  const v = $('#view');
  if (!v) return;
  v.innerHTML = `<section class="card stack crash" role="alert"><h1 class="h-crash">This screen didn't load</h1>
    <p class="m0">Your training data is safe on this phone. Go back to Train, or save a backup first if you're worried.</p>
    <div class="grid2"><button class="btn primary" id="cAgain">Try again</button><button class="btn" id="cExp">Save a backup</button></div>
    <button class="btn" id="cHome">Go to Train</button>
    <button class="btn small" id="cReset">Reset app files (keeps your data)</button>
    <details><summary class="muted">Details for support</summary><pre class="crash-msg">${esc(String((err && (err.stack || err.message)) || err)).slice(0, 1500)}</pre></details></section>`;
  $('#cHome').addEventListener('click', () => {
    history.replaceState({ n: navPos }, '', '#train');
    navStack[navPos] = lastHash = '#train';
    navSave();
    try {
      render();
    } catch (e) {}
  });
  $('#cExp').addEventListener('click', exportData);
  $('#cAgain').addEventListener('click', () => {
    try {
      render();
    } catch (e) {}
  });
  $('#cReset').addEventListener('click', e =>
    confirmTap(e.currentTarget, 'Tap again to reset app files', resetCache),
  );
}
// Anything that slips through still gets the data saved.
addEventListener('error', () => {
  try {
    flush();
  } catch (e) {}
});
addEventListener('unhandledrejection', () => {
  try {
    flush();
  } catch (e) {}
});
// Another tab or window of the app saved: pick up its data instead of overwriting it later.
function onOtherTab() {
  loadAll()
    .then(r => {
      if (!r || !(r.data._saved > (S._saved || 0))) return;
      S = hydrate(r.data);
      rememberStored(r);
      stampBase(S);
      applyTheme();
      if (!document.activeElement || !document.activeElement.matches('input, textarea, select'))
        render();
    })
    .catch(() => {});
}
try {
  const bc = new BroadcastChannel('fmf-program');
  bc.onmessage = e => {
    if (e.data === 'saved') onOtherTab();
  };
  DB.bc = bc;
} catch (e) {}
addEventListener('storage', e => {
  if (e.key === 'fmf-meta' && !DB.bc) onOtherTab();
});
// Never run inside someone else's page (clickjacking): break out of any frame.
if (window.top !== window.self) {
  try {
    window.top.location.replace(location.href);
  } catch (e) {
    document.documentElement.classList.add('framed');
  }
}
/* ======================= SPLASH ======================= */
// The full animation plays on the first launch only. Later launches, and phones set to reduce motion, open straight to the app.
function splash() {
  const sp = $('#splash');
  if (!sp) return Promise.resolve();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || S.settings.splashSeen) {
    sp.remove();
    return Promise.resolve();
  }
  S.settings.splashSeen = true;
  save();
  return new Promise(res => {
    setTimeout(() => {
      const mark = $('.brand-mark').getBoundingClientRect(),
        c = $('.sp-mark').getBoundingClientRect();
      const k = cssScale(),
        dx = (mark.left + mark.width / 2 - (c.left + c.width / 2)) / k,
        dy = (mark.top + mark.height / 2 - (c.top + c.height / 2)) / k;
      $('.sp-center').style.setProperty(
        '--fly',
        `translate(${dx}px,${dy}px) scale(${mark.width / c.width})`,
      );
      sp.classList.add('out');
      setTimeout(() => {
        sp.remove();
        res();
      }, 680);
    }, 2200);
  });
}
/* ======================= START ======================= */
(async function start() {
  window.fmfStarted = true; // from here on start() decides about the welcome page, not js/gate.js
  buildModel();
  await DB.open();
  // v1.7.0 layout first. Nothing there yet (the first launch after the update): the old single copy, moved into the new layout.
  // A month that can't be read while the old copy still exists: both are merged, newest record wins.
  const found = await loadAll(),
    legacy = !found || found.missing.length ? await DB.get('state') : null;
  if (found && !legacy) {
    S = hydrate(found.data);
    dataRead = true;
    rememberStored(found);
  } else {
    S = found
      ? hydrate(
          mergeState(
            hydrate(found.data),
            hydrate(legacy),
            +legacy._saved || 0,
            +found.meta._saved || 0,
          ),
        )
      : hydrate(legacy);
    dataRead = true;
    if (legacy) moveToChunks().catch(() => {});
  }
  // a browser visitor who hasn't started yet: the welcome page first. Nothing has been saved at this point
  if (!Gate.hasStarted(S) && Gate.visitor() && Gate.go()) return;
  Gate.chose();
  stampBase(S);
  applyTheme();
  navStart();
  render();
  if (S.timer) Rest.ensure();
  if (S.bt) {
    Clock.ensure();
    Clock.draw();
    if (Clock.running()) Awake.on('stopwatch');
  }
  splash().then(() => {
    if (!maybeWhatsNew() && S.settings.welcomed) firstTip();
  });
  registerSW();
})();
