// The browser every script here uses: Playwright's, with two changes to each page it opens.
//   1. The "save it as an app" tip stays away (fmf-notip), so it doesn't cover what a script wants to tap. everyday-use.js tests that tip,
//      and asks for a browser without this: launch({ showTips: true }).
//   2. The app's modules keep their names to themselves. The scripts look inside with p.evaluate(() => state.settings), so every
//      exported name becomes a property of `window`. Nothing in the app changes: the modules are the ones the page already runs.
const fs = require('fs');
const path = require('path');
const { chromium, devices } = require('playwright-core');

const root = path.resolve(__dirname, '../..');
const serviceWorker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const MODULES = [...serviceWorker.matchAll(/^ {2}'(js\/.+\.js)',$/gm)]
  .map(([, file]) => file)
  .filter(file => file !== 'js/gate.js');

/** Runs in the page before anything else. */
function exposeApp(modules) {
  const define = (name, module, setState) =>
    Object.defineProperty(window, name, {
      configurable: true,
      get: () => module[name],
      set(value) {
        if (name === 'state') setState(value);
      },
    });
  window.appIsOpen = false;
  addEventListener('DOMContentLoaded', async () => {
    window.appIsOpen = !document.querySelector('script[src="js/app.js"]'); // nothing to wait for on the welcome page
    if (window.appIsOpen) return;
    const loaded = await Promise.all(
      modules.map(file => import(new URL(file, document.baseURI).href)),
    );
    const { setState } = loaded.find(module => module.setState);
    for (const module of loaded)
      for (const name of Object.keys(module)) define(name, module, setState);
    window.appIsOpen = true;
  });
}

const hideTips = () => {
  try {
    localStorage.setItem('fmf-notip', '1');
  } catch {
    // storage is blocked: the script tests just that
  }
};

/** Makes goto() and reload() wait until the app's names are there. */
function waitForApp(page) {
  for (const method of ['goto', 'reload']) {
    const open = page[method].bind(page);
    page[method] = async (...args) => {
      const response = await open(...args);
      await page
        .waitForFunction(() => window.appIsOpen !== false, null, { timeout: 10_000 })
        .catch(() => {});
      return response;
    };
  }
}

/** Like chromium.launch(), for the app. CHROME=/path/to/chrome uses that browser in place of Playwright's own. */
async function launch({ showTips = false, ...options } = {}) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, ...options });
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async contextOptions => {
    const context = await newContext(contextOptions);
    await context.addInitScript(exposeApp, MODULES);
    if (!showTips) await context.addInitScript(hideTips);
    context.on('page', waitForApp);
    return context;
  };
  browser.newPage = async contextOptions => (await browser.newContext(contextOptions)).newPage();
  return browser;
}

module.exports = { chromium: { launch }, devices };
