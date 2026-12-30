// Airplane-mode audit (v1.6.0): install online, go offline, then load and reload every screen and odd subpaths.
// Pass = every row shows the app (or the "book not saved yet" page) with 0 errors and 0 network requests.  Run: node tests/e2e-offline/offline.cjs
// Airplane-mode audit: install online, go offline, then load + reload every view and some odd subpaths.
const path = require('path'),
  fs = require('fs'),
  http = require('http');
const { chromium } = require('playwright-core');
const APP = process.env.APP || path.resolve(__dirname, '../../..');
const T = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.pdf': 'application/pdf',
  '.epub': 'application/epub+zip',
};
let hits = 0;
const srv = http
  .createServer((q, r) => {
    // like GitHub Pages: 404 for anything that isn't a file
    hits++;
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (!u.startsWith('/fmf-program/')) {
      r.writeHead(404);
      return r.end('404');
    }
    let f = path.join(APP, u.slice(13) || 'index.html');
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) {
      const nf = path.join(APP, '404.html');
      r.writeHead(404, { 'content-type': 'text/html' });
      return r.end(fs.existsSync(nf) ? fs.readFileSync(nf) : '<h1>404 File not found</h1>');
    }
    r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(r);
  })
  .listen(0, '127.0.0.1', async () => {
    const base = `http://127.0.0.1:${srv.address().port}/fmf-program/`;
    const b = await chromium.launch({
      executablePath: process.env.CHROME || '/usr/bin/google-chrome',
      headless: true,
    });
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    let errs = [];
    p.on('pageerror', e => errs.push('pageerror: ' + e.message));
    p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text().slice(0, 140)));
    p.on('requestfailed', r =>
      errs.push(
        'requestfailed: ' + r.url().replace(base, '') + ' ' + (r.failure() || {}).errorText,
      ),
    );
    await p.addInitScript(() => localStorage.setItem('fmf-notip', '1'));
    await p.goto(base);
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p
      .waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 })
      .catch(() => {});
    await p.reload();
    await p.waitForFunction(() => !!navigator.serviceWorker.controller);
    await p.evaluate(() => {
      state.settings.welcomed = true;
      loadSample();
    });
    await p.waitForTimeout(400);
    const caches = await p.evaluate(async () => (await caches.keys()).join(','));
    await ctx.setOffline(true);
    errs = [];
    const before = hits;
    const routes = [
      '',
      'index.html',
      '?source=homescreen',
      'index.html?x=1#combine',
      '#train',
      '#body',
      '#combine',
      '#tests',
      '#progress',
      '#more',
      '#more/workouts',
      '#more/learn',
      '#more/info',
      '#more/manuals',
      '#settings',
      '#settings/profile',
      '#my',
      '#my/edit/new',
      '#ex',
      '#flows',
      '#glossary',
      '#info/tests',
      '#info/nutrition',
      '#info/subs',
      '#lib/gut',
      '#lib/hotel',
      '#lib/wod',
      '#lib/gut/1',
      '#guide',
      '#guide/3',
      '#s/entry-0-0',
      '#s/c1-0-0',
      '#s/c4-2-3',
      '#food/body',
      '#nope',
      'nope',
      'nope/deeper/path',
      'js/',
      'book/FMF-Program.pdf',
      'manuals/FMF-Manual-1-Hypertrophy.pdf',
    ];
    const rows = [];
    for (const r of routes) {
      errs = [];
      let st = '';
      try {
        const resp = await p.goto(base + r, { waitUntil: 'load', timeout: 10000 });
        st = resp ? resp.status() + (resp.fromServiceWorker() ? ' sw' : ' net') : 'none';
        await p.waitForTimeout(250);
        await p.reload({ waitUntil: 'load', timeout: 10000 });
        await p.waitForTimeout(350);
      } catch (e) {
        st = 'FAIL ' + e.message.split('\n')[0].slice(0, 60);
      }
      const view = await p
        .evaluate(() => {
          const v = document.querySelector('#view');
          return v
            ? (document.querySelector('.crash')
                ? 'CRASH CARD'
                : (v.innerText.trim().split('\n')[0] || '(empty)').slice(0, 34)) +
                ' @ ' +
                location.pathname.replace('/fmf-program/', '/')
            : 'page: ' + document.title.slice(0, 44);
        })
        .catch(e => 'eval failed');
      rows.push({
        url: r || '(root)',
        status: st,
        shows: view,
        errors: errs.length ? errs.slice(0, 2).join(' | ').slice(0, 120) : '',
      });
    }
    console.log('caches:', caches);
    console.table(rows.filter(r => r.errors || !/@/.test(r.shows)));
    const failed = rows.filter(r => /^FAIL/.test(r.status)).length;
    if (failed) process.exitCode = 1;
    console.log(
      'rows:',
      rows.length,
      '| failed to load:',
      failed,
      '| rows with errors:',
      rows.filter(r => r.errors).length,
      '| crash cards:',
      rows.filter(r => /CRASH/.test(r.shows)).length,
    );
    console.log('requests that reached the server while offline:', hits - before);
    await b.close();
    srv.close();
  });
