// The app in a real browser, the way people use it: the first visit, a whole workout in airplane mode, their own workout, the
// timers, the Combine, and what a thumb and an iPhone need. Serve the app first (npm start), then: node everyday-use.js
const { chromium, devices } = require('./browser');

const APP = 'http://localhost:8765/';
const SPLASH_MS = 3200; // the opening animation
const SMALLEST_TAP_AREA = 24; // pixels, the least WCAG 2.2 accepts (two stacked links share some). The aim is 48, see DESIGN.md
const SMALLEST_INPUT_TEXT = 16; // an iPhone zooms in on smaller ones

let failures = 0;
function check(name, isRight, details = '') {
  if (!isRight) failures++;
  console.log(`${isRight ? 'PASS' : 'FAIL'}  ${name}${isRight || !details ? '' : ` · ${details}`}`);
}

/** Opens a new phone. Script errors on it are collected in `page.errors`. */
async function newPhone(browser, device) {
  const context = await browser.newContext({ ...devices[device] });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', error => page.errors.push(error.message));
  page.show = async hash => {
    await page.evaluate(to => go(to), hash);
    await page.waitForTimeout(300);
  };
  page.look = () => page.textContent('#view');
  return page;
}

/** Opens a block of the workout on show, when it is folded. */
async function openBlock(page, section) {
  const isOpen = await section.evaluate(element => element.classList.contains('open'));
  if (!isOpen) await section.$eval('[data-open]', title => title.click());
  await page.waitForTimeout(50);
}

async function firstVisit(browser) {
  const page = await newPhone(browser, 'iPhone 13');
  await page.goto(`${APP}?app`);
  await page.waitForTimeout(SPLASH_MS);
  check('the first visit asks one question', (await page.$$('[data-start]')).length > 1);
  await page.click('[data-start=entry]');
  await page.waitForTimeout(400);
  check('Entry Week opens its first session', page.url().includes('#s/entry-0-0'), page.url());
  for (const hash of ['#body', '#progress', '#combine', '#more', '#ex', '#my', '#settings'])
    await page.show(hash);
  check('empty screens show without errors', !page.errors.length, page.errors.join('; '));
  await page.context().close();
}

async function savingItAsAnApp(browser) {
  const words = { 'iPhone 13': /Add to Home Screen/, 'Pixel 7': /Install app/ };
  for (const [device, expected] of Object.entries(words)) {
    const page = await newPhone(browser, device);
    await page.goto(`${APP}?app`);
    await page.waitForTimeout(SPLASH_MS);
    await page.evaluate(() => {
      state.settings.welcomed = true;
      return flush();
    });
    await page.show('#more');
    await page.click('#mTip');
    await page.waitForTimeout(300);
    check(
      `${device}: the steps to save it as an app`,
      expected.test(await page.textContent('#sheet')),
    );
    await page.context().close();
  }
}

/** Checks off every set of the workout on show, with weights, reps and times typed. Gives the number of sets. */
async function logEverySet(page) {
  let count = 0;
  for (const section of await page.$$('.blk[data-bk]')) {
    await openBlock(page, section);
    for (const set of await section.$$('.set')) {
      for (const [field, value] of [
        ['w', '185'],
        ['r', '5'],
        ['t', '1:30'],
      ]) {
        const box = await set.$(`[data-f=${field}]`);
        if (box) await box.fill(value);
      }
      await set.$eval('.chk', button => button.click());
      count++;
    }
  }
  return count;
}

async function workoutInAirplaneMode(browser) {
  const page = await newPhone(browser, 'iPhone 13');
  const context = page.context();
  await page.goto(`${APP}?app`);
  await page.evaluate(() => {
    state.settings.welcomed = true;
    state.settings.tips = false;
    return flush();
  });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.goto(`${APP}#s/c1-0-0`);
  await page.reload();
  await page.waitForTimeout(SPLASH_MS);
  check('the app opens in airplane mode', !!(await page.$('.blk')));
  await page.click('#mainAct');
  const count = await logEverySet(page);
  check('every set can be checked off', count > 10, `${count} sets`);
  await page.fill('#sNotes', 'felt strong');
  await page.evaluate(() => Rest.start(90, 'Back Squat'));
  const restEnd = await page.evaluate(() => state.timer.end);
  await page.waitForTimeout(400);
  await page.reload();
  await page.waitForTimeout(1000);
  const after = await page.evaluate(() => ({
    checked: document.querySelectorAll('.set .chk.on').length,
    notes: document.querySelector('#sNotes').value,
    restEnd: state.timer?.end,
    hasBar: !document.querySelector('#restBar').hidden,
  }));
  check('a reload keeps every set', after.checked === count, `${after.checked} of ${count}`);
  check('a reload keeps the notes', after.notes === 'felt strong');
  check('a reload keeps the rest timer', after.restEnd === restEnd && after.hasBar);
  await page.evaluate(() => Rest.stop(true));
  if (await page.isVisible('#early')) {
    await page.click('#early');
    if (await page.isVisible('#finishNow')) await page.click('#finishNow');
  } else await page.click('#mainAct');
  await page.waitForTimeout(400);
  check('the workout finishes', await page.evaluate(() => !!state.done['c1-0-0']));
  check('no script errors in airplane mode', !page.errors.length, page.errors.join('; '));
  await context.close();
}

async function combine(page) {
  await page.show('#combine');
  await page.fill('[data-cb=dl]', '-5');
  check('negative reps score nothing', (await page.textContent('#pt-dl')).includes('0 pt'));
  await page.fill('[data-cb=dl]', '22');
  await page.click('#clkStart');
  await page.waitForTimeout(1500);
  await page.reload();
  await page.waitForTimeout(1000);
  const draft = await page.evaluate(() => ({
    reps: document.querySelector('[data-cb=dl]').value,
    clock: document.querySelector('#clkTime').textContent,
  }));
  check('a reload keeps the scores being typed', draft.reps === '22');
  check('a reload keeps the Combine clock running', !/^0*:?0+$/.test(draft.clock), draft.clock);
  await page.$eval('#cbSave', button => {
    button.click();
    button.click();
  });
  await page.waitForTimeout(300);
  check('a double tap saves one result', await page.evaluate(() => state.combine.length === 1));
}

async function ownWorkout(page) {
  await page.show('#my');
  await page.click('text=Build my first workout');
  await page.waitForTimeout(300);
  await page.click('button:has-text("Save workout")');
  check('a workout needs a name', (await page.textContent('#toast')).includes('name'));
  await page.evaluate(() => {
    state.routines.push({
      id: 'r1',
      name: 'Upper Pump',
      notes: '',
      items: ['Bench Press', 'Hammer Curl'].map(name => ({
        name,
        sets: '3',
        reps: '5',
        rest: '60 s',
      })),
    });
    return flush();
  });
  await page.show('#my');
  check('it is in the list', (await page.look()).includes('Upper Pump'));
  await page.click('a:has-text("Start")');
  await page.waitForTimeout(400);
  for (const set of (await page.$$('.set')).slice(0, 3)) {
    await (await set.$('[data-f=w]')).fill('185');
    await (await set.$('[data-f=r]')).fill('5');
    await set.$eval('.chk', button => button.click());
  }
  check('checking a set starts the rest', await page.isVisible('#restBar'));
  await page.reload();
  await page.waitForTimeout(1000);
  check('a reload keeps it', (await page.$$('.set .chk.on')).length === 3);
  await page.click('#runDone');
  await page.waitForTimeout(400);
  check('finishing it counts', await page.evaluate(() => state.runs.some(run => run.done)));
  await page.show('#my');
  await page.click('a:has-text("Start")');
  await page.waitForTimeout(400);
  check('the next time shows the last', (await page.textContent('.last')).includes('185×5'));
}

async function holdTimer(page) {
  const id = 'c1-0-2'; // ends with a 0:30 plank
  await page.show(`#s/${id}`);
  for (const section of await page.$$('.blk[data-bk]')) await openBlock(page, section);
  await page.$eval('.hold-btn', button => button.click());
  await page.waitForTimeout(400);
  check('⏱ starts the hold', await page.evaluate(() => !!state.bt?.startedAt));
  await page.evaluate(() => (state.bt.segStart -= 10 * 60 * 1000));
  await page.waitForTimeout(1500);
  const set = await page.evaluate(
    sid =>
      Object.values(state.logs[sid] || {})
        .filter(Array.isArray)
        .flat()
        .find(logged => logged?.ok),
    id,
  );
  check('a finished hold checks its set', !!set);
  await page.evaluate(() => Clock.close());
}

async function blockTimer(page) {
  await page.show('#s/c1-0-1');
  const setup = await page.evaluate(() =>
    SESS['c1-0-1'].day.blocks.map(block => blockTimer(block)).find(Boolean),
  );
  await page.evaluate(timer => Clock.start(timer, 'Test'), setup);
  await page.waitForTimeout(300);
  if (await page.isVisible('#btPlay')) await page.click('#btPlay');
  await page.waitForTimeout(1500);
  const before = await page.evaluate(() => Clock.total());
  await page.reload();
  await page.waitForTimeout(1000);
  const after = await page.evaluate(() => (state.bt ? Clock.total() : 0));
  check('a timer goes on after a reload', before > 0 && after > before, `${before} s, ${after} s`);
  check('its bar shows', await page.isVisible('#btBar'));
  await page.evaluate(() => Clock.close());
}

const SCREENS = [
  '#train',
  '#s/c3-0-0',
  '#body',
  '#combine',
  '#progress',
  '#more',
  '#ex',
  '#settings',
  '#lib/gut/0/0',
  '#my/edit/new',
];

/** What is wrong on the screen on show for a thumb, an iPhone or a screen reader. */
function findSmallThings({ tapArea, inputText }) {
  const isShown = element => element.offsetParent !== null;
  const nameOf = element => element.id || element.dataset.f || element.className || element.tagName;
  // A small mark can have a larger tap area around it, so this asks the page what a thumb just beside the middle would hit.
  const hasTapArea = element => {
    element.scrollIntoView({ block: 'center', behavior: 'instant' });
    const { left, top, width, height } = element.getBoundingClientRect();
    const reach = tapArea / 2 - 1;
    const middle = { x: left + width / 2, y: top + height / 2 };
    const isHit = (x, y) => element.contains(document.elementFromPoint(x, y));
    return (
      isHit(middle.x, middle.y - reach) &&
      isHit(middle.x, middle.y + reach) &&
      isHit(middle.x - reach, middle.y) &&
      isHit(middle.x + reach, middle.y)
    );
  };
  const buttons = [
    ...document.querySelectorAll('main button, main a.btn, main a.li, .tabbar a, header button'),
  ].filter(element => isShown(element) && !element.closest('.md'));
  const inputs = [...document.querySelectorAll('main input, main select, main textarea')].filter(
    element => isShown(element) && !['checkbox', 'file', 'hidden'].includes(element.type),
  );
  return [
    ...buttons
      .filter(element => !hasTapArea(element))
      .map(element => `small button ${nameOf(element)}`),
    ...buttons
      .filter(element => !element.textContent.trim() && !element.getAttribute('aria-label'))
      .map(element => `button without a name ${nameOf(element)}`),
    ...inputs
      .filter(element => parseFloat(getComputedStyle(element).fontSize) < inputText)
      .map(element => `small text ${nameOf(element)}`),
    ...inputs
      .filter(element => element.closest('.set'))
      .filter(element => !['decimal', 'numeric'].includes(element.inputMode))
      .map(element => `no number pad ${nameOf(element)}`),
  ];
}

async function thumbsAndPhones(page) {
  const problems = [];
  for (const hash of SCREENS) {
    await page.show(hash);
    const limits = { tapArea: SMALLEST_TAP_AREA, inputText: SMALLEST_INPUT_TEXT };
    const found = await page.evaluate(findSmallThings, limits);
    problems.push(...found.map(problem => `${hash} ${problem}`));
  }
  check('buttons are large enough, and inputs fit a phone', !problems.length, problems.join(' | '));
  await page.show('#s/c1-0-0');
  for (const section of await page.$$('.blk[data-bk]')) await openBlock(page, section);
  await page.focus('[data-f=w]:visible');
  await page.waitForTimeout(600);
  const typing = await page.evaluate(() => {
    const { top, bottom } = document.activeElement.getBoundingClientRect();
    return {
      isInView: top > 60 && bottom < innerHeight - 20,
      tabBar: getComputedStyle(document.querySelector('.tabbar')).display,
    };
  });
  check(
    'the box being typed in is in view, without the tab bar',
    typing.isInView && typing.tabBar === 'none',
  );
}

async function resetAppFiles(page) {
  await page.show('#settings');
  await page.click('#resetCache');
  await page.click('#resetCache');
  await page.waitForTimeout(SPLASH_MS);
  check(
    '"Reset app files" keeps the training data',
    await page.evaluate(() => state.runs.length > 0),
  );
}

(async () => {
  const browser = await chromium.launch();
  await firstVisit(browser);
  await savingItAsAnApp(browser);
  await workoutInAirplaneMode(browser);

  const page = await newPhone(browser, 'iPhone 13');
  await page.goto(`${APP}?app`);
  await page.evaluate(() => {
    state.settings.welcomed = true;
    state.settings.tips = false;
    state.settings.splashSeen = true;
    return flush();
  });
  for (const part of [combine, ownWorkout, holdTimer, blockTimer, thumbsAndPhones, resetAppFiles])
    await part(page);
  check('no script errors', !page.errors.length, page.errors.join('; '));
  await browser.close();
  console.log(failures ? `${failures} failed` : 'all passed');
  process.exitCode = failures ? 1 : 0;
})();
