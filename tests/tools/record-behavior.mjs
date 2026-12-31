// Records what the app does, so two versions of the code can be compared line by line.
//
//   FMF_APP=/path/to/app node tools/record-behavior.mjs out.txt
//
// It freezes the clock and the random numbers, then
//   1. opens every screen, every workout and every exercise page (pounds, kilograms, men, women, empty and full logs), and
//   2. taps, types and changes things at random from a fixed seed,
// and writes one line per step: what was done, a hash of the screen, and a hash of the saved data.
// Same behavior means the same file. tools/compare-behavior.mjs runs it on two versions and shows the first difference.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { boot, sleep } from '../suites/harness.js';

const OUT = process.argv[2];
const SEEDS = (process.env.SEEDS || '1,2,3,4').split(',').map(Number);
const STEPS = Number(process.env.STEPS || 500);
const DUMP = process.env.DUMP; // "seed:step" or "screens:step": also write that step's full HTML and data to OUT.dump

const hash = text => createHash('sha1').update(text).digest('hex').slice(0, 12);
const lines = [];

/** Replaces Date, Math.random and the timers inside the page. `tick(ms)` moves the fake clock on. */
const freezeTime = w =>
  w.eval(`(() => {
  const RealDate = Date;
  let now = RealDate.UTC(2026, 9, 14, 15, 30), seed = 7, nextId = 1;
  const timers = new Map(), started = now;
  class FakeDate extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(now); }
    static now() { return now; }
  }
  window.Date = FakeDate;
  Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const add = (fn, ms, every) => { const id = nextId++; timers.set(id, { fn, at: now + Math.max(1, ms || 0), every }); return id; };
  window.setTimeout = (fn, ms) => add(fn, ms, 0);
  window.setInterval = (fn, ms) => add(fn, ms, Math.max(1, ms || 0));
  window.clearTimeout = window.clearInterval = id => { timers.delete(id); };
  window.requestAnimationFrame = fn => add(() => fn(now), 16, 0);
  window.scrollBy = () => { };
  window.cancelAnimationFrame = id => { timers.delete(id); };
  performance.now = () => now - RealDate.UTC(2026, 9, 14);
  window.__tickTo = ms => window.__tick(started + ms - now);
  window.__tick = ms => {
    const end = now + ms;
    for (;;) {
      let due = null;
      for (const [id, t] of timers) if (t.at <= end && (!due || t.at < due[1].at)) due = [id, t];
      if (!due) break;
      now = Math.max(now, due[1].at);
      if (due[1].every) due[1].at = now + due[1].every; else timers.delete(due[0]);
      due[1].fn();
    }
    now = end;
  };
})()`);

/** Blanks out the app's version in a text: a higher number alone is not a difference. */
function withoutVersion(app) {
  const version = app.w.eval('APP_VERSION');
  return text => text.split(version).join('x.y.z');
}

/** One line of the record: the step, the page's HTML, and everything saved. */
function note(run, step, what, app) {
  const { document: doc } = app.w;
  const sameVersion = withoutVersion(app);
  const typed = [...doc.querySelectorAll('input, select, textarea')]
    .map(e => (e.type === 'checkbox' ? e.checked : e.value))
    .join('|');
  const html =
    doc.body.innerHTML.replace(/\s*<script[^>]*><\/script>/g, '') +
    typed +
    doc.title +
    doc.documentElement.className +
    app.w.location.hash;
  const data = JSON.stringify({ ...app.w.eval('state'), _saved: 0 }); // when it was saved depends on how fast start-up was
  lines.push(
    `${run}:${step} ${what.replace(/\s+/g, ' ').slice(0, 90)} | screen ${hash(sameVersion(html))} | data ${hash(sameVersion(data))} | errors ${app.errors.length}`,
  );
  if (DUMP === `${run}:${step}`)
    fs.writeFileSync(
      `${OUT}.dump`,
      html.replace(/></g, '>\n<') +
        '\n' +
        JSON.stringify(app.w.eval('state'), null, 1) +
        '\n' +
        app.errors.map(e => e.stack || e).join('\n'),
    );
}

const settle = async (app, ms = 200) => {
  app.w.__tick(ms);
  await sleep(2);
  app.w.__tick(50);
};

async function start(options) {
  let ticking;
  const app = await boot({
    ...options,
    before: w => {
      freezeTime(w);
      ticking = setInterval(() => w.__tick(50), 5);
    },
  });
  clearInterval(ticking);
  app.w.__tickTo(600_000); // start-up takes a slightly different time on each run: line the clock up again
  await settle(app);
  return app;
}

/** Open every screen in one setup. */
async function screens(name, prepare) {
  const app = await start();
  app.w.eval(prepare);
  await settle(app);
  const routes = app.w.eval(`[
    '#train', '#map', '#progress', '#progress/edit', '#progress/charts', '#progress/tests', '#progress/lifts', '#progress/standards', '#progress/log',
    '#tests', '#body', '#combine', '#combine/run', '#more', '#my', '#my/new', '#glossary', '#flows', '#ex', '#settings', '#settings/profile', '#manuals', '#nowhere',
    ...['tests', 'nutrition', 'subs', 'standards', 'combine', 'about', 'new', 'schedule', 'warmup', 'travel', 'mindset', 'rules'].map(k => '#info/' + k),
    ...TRACKS.map(t => '#cycle/' + t.key), ...TRACKS.map(t => '#c/' + t.key), ...Object.keys(METRIC).map(k => '#progress/' + k),
    ...state.routines.flatMap(r => ['#my/run/' + r.id, '#my/edit/' + r.id]),
    ...Object.keys(SESS).map(id => '#s/' + id),
    ...TY.exercises.map((x, i) => '#ex/' + i), ...TY.flows.map((x, i) => '#flows/' + i)]`);
  let step = 0;
  for (const route of routes) {
    app.w.location.hash = route;
    await sleep(0);
    app.w.__tick(20);
    note(name, step++, route, app);
  }
  // Every exercise sheet and progress chart.
  if (name !== 'full') return app.close();
  const names = app.w.eval('TY.exercises.map(x => x.name)');
  for (const [i, n] of names.entries()) {
    for (const call of [
      `showExercise(${JSON.stringify(n)})`,
      `showProgress(${JSON.stringify(n)})`,
    ]) {
      try {
        app.w.eval(call);
      } catch (e) {
        lines.push(`${call} threw ${e.message}`);
      }
      note(name, step++, `${i} ${call}`, app);
    }
  }
  app.close();
}

/** Tap, type and change things at random; the same seed always does the same things. */
async function wander(seed) {
  const app = await start();
  if (seed % 2) app.w.eval('loadSample()');
  await settle(app);
  let r = seed * 7919;
  const pick = n => {
    r = (r * 48271) % 2147483647;
    return r % n;
  };
  const typed = ['5', '135', '225.5', '1:30', '', '0', '12', 'abc', '99999', '13:05', '45', '8'];
  for (let step = 0; step < STEPS; step++) {
    const doc = app.w.document;
    const sheet = doc.querySelector('dialog[open]');
    const root = sheet || (pick(4) ? doc.querySelector('#view') : doc.body);
    const all = [
      ...root.querySelectorAll('button, a[href^="#"], input, select, textarea, summary, [data-ex]'),
    ].filter(e => !e.closest('[hidden]') && !e.disabled && e.type !== 'file');
    let what = 'wait';
    if (!all.length || !pick(25)) {
      app.w.location.hash = `#s/${app.w.eval('Object.keys(SESS)')[pick(200)]}`;
      what = app.w.location.hash;
    } else {
      const e = all[pick(all.length)];
      what = `${e.tagName} ${e.id || ''} ${e.className && typeof e.className === 'string' ? e.className : ''} ${JSON.stringify(e.dataset)}`;
      const fire = type =>
        e.dispatchEvent(new app.w.Event(type, { bubbles: true, cancelable: true }));
      if (e.matches('input:not([type=checkbox]):not([type=radio]), textarea')) {
        e.value = e.type === 'date' ? '2026-10-0' + (1 + pick(9)) : typed[pick(typed.length)];
        fire('input');
        fire('change');
      } else if (e.matches('select')) {
        if (e.options.length) e.value = e.options[pick(e.options.length)].value;
        fire('input');
        fire('change');
      } else {
        // The harness's fake click on links only records them, so send the event a finger would.
        const go = e.dispatchEvent(
          new app.w.MouseEvent('click', { bubbles: true, cancelable: true }),
        );
        if (go && e.matches('a[href^="#"]')) app.w.location.hash = e.getAttribute('href');
      }
    }
    await sleep(0);
    app.w.__tick([20, 200, 1500, 30000][pick(4)]);
    await sleep(1);
    note(`tap${seed}`, step, what, app);
  }
  await app.flush();
  lines.push(`tap${seed} saved ${hash(withoutVersion(app)(JSON.stringify(app.lsDump())))}`);
  app.close();
}

const only = process.env.ONLY;
const FULL = `loadSample(); state.settings.maint = '2800'; state.profile.height = '70'; state.goals = { squat: '300' }; save();`;
const JOBS = {
  empty: () => screens('empty', ''),
  full: () => screens('full', FULL),
  kgWomen: () =>
    screens(
      'kgWomen',
      `${FULL} state.settings.units = 'kg'; state.settings.bracket = state.profile.gender = 'F'; save();`,
    ),
};
for (const seed of SEEDS) JOBS[`tap${seed}`] = () => wander(seed);
for (const [name, job] of Object.entries(JOBS))
  if (!only || only.split(',').includes(name)) await job();
fs.writeFileSync(OUT, lines.join('\n') + '\n');
process.exit(0);
