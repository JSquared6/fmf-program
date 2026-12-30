// Required by the older test scripts: hides the first-open "save as an app" tip so it doesn't block their taps.
const pw = require('playwright');
const launch = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (...a) => {
  const b = await launch(...a);
  const nc = b.newContext.bind(b);
  b.newContext = async (...o) => {
    const c = await nc(...o);
    await c.addInitScript(() => {
      try {
        localStorage.setItem('fmf-notip', '1');
      } catch (e) {}
    });
    return c;
  };
  const np = b.newPage.bind(b);
  b.newPage = async (...o) => {
    const c = await b.newContext(...o);
    return c.newPage();
  };
  return b;
};
