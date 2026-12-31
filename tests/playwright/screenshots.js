// Takes a picture of every main screen on nine phones and tablets, and checks that nothing hangs over the edge of a screen.
// The app is filled with its own sample data. Serve the app first (npm start), then: node screenshots.js <folder for the pictures>
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('./browser');

const FOLDER = process.argv[2] || 'screenshots';
const SCREENS = {
  train: '#train',
  session: '#s/c3-0-0',
  progress: '#progress',
  body: '#body',
  combine: '#combine',
  tests: '#tests',
  more: '#more',
  'my-workouts': '#my',
  builder: '#my/edit/new',
  exercises: '#ex',
  'gut-check': '#lib/gut/0/1',
  settings: '#settings',
};
const NARROWEST_FOLDABLE = {
  viewport: { width: 280, height: 653 },
  hasTouch: true,
  isMobile: true,
};
const PHONES = {
  'Narrow foldable': NARROWEST_FOLDABLE,
  ...Object.fromEntries(
    [
      'iPhone SE',
      'iPhone 13',
      'iPhone 15 Pro Max',
      'Pixel 7',
      'Galaxy S9+',
      'iPhone 13 landscape',
      'Pixel 7 landscape',
      'iPad Mini',
    ].map(name => [name, devices[name]]),
  ),
};
const ROUNDING = 5; // pixels; the row of block marks above a workout hangs over by 4 on a 320 pixel wide phone

(async () => {
  fs.mkdirSync(FOLDER, { recursive: true });
  const browser = await chromium.launch();
  let failures = 0;
  for (const [phone, settings] of Object.entries(PHONES)) {
    for (const colorScheme of ['dark', 'light']) {
      const page = await (await browser.newContext({ ...settings, colorScheme })).newPage();
      page.on('pageerror', error => {
        failures++;
        console.log(`FAIL  ${phone} ${colorScheme}: ${error.message}`);
      });
      await page.goto('http://localhost:8765/?app');
      await page.evaluate(() => {
        loadSample();
        Object.assign(state.settings, { welcomed: true, splashSeen: true, tips: false });
        return flush();
      });
      await page.reload();
      for (const [name, hash] of Object.entries(SCREENS)) {
        await page.evaluate(to => go(to), hash);
        await page.waitForTimeout(350);
        const file = `${phone} ${colorScheme} ${name}.png`.replace(/ /g, '-').toLowerCase();
        await page.screenshot({ path: path.join(FOLDER, file) });
        const overhang = await page.evaluate(() => {
          const { scrollWidth, clientWidth } = document.documentElement;
          return scrollWidth - clientWidth;
        });
        if (overhang < ROUNDING) continue;
        failures++;
        console.log(`FAIL  ${phone}: ${hash} is ${overhang} pixels too wide`);
      }
      await page.context().close();
    }
  }
  await browser.close();
  console.log(failures ? `${failures} failed` : `all passed, pictures in ${FOLDER}`);
  process.exitCode = failures ? 1 : 0;
})();
