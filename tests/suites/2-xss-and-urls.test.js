// 2. XSS payloads in text fields, and dangerous URLs, in imported backups.
import { describe, test, expect, afterEach } from 'vitest';
import { populated } from './harness.js';
import { XSS, BAD_URLS, backup, dangerous, allText, renderErrors } from './helpers.js';

let app;
afterEach(() => {
  app && app.close();
  app = null;
});

/** Put `p` into every free-text field a user can type, and into the ids/dates/reps that v1.5.0 left unescaped. */
function poisonText(s, p) {
  const r = s.routines[0];
  r.name = 'Routine ' + p;
  r.notes = 'Notes ' + p;
  r.items.forEach(i =>
    Object.assign(i, {
      name: i.name + p,
      sets: '4' + p,
      reps: '8' + p,
      rest: '90 s' + p,
      load: 'load' + p,
    }),
  );
  r.id = 'sr' + p;
  s.fuel.forEach(f => {
    f.id = 'f' + p;
    (f.x || []).forEach(e => {
      e.name = 'Food ' + p;
      e.id = 'x' + p;
    });
  });
  s.cardio.forEach(c => {
    c.id = 'k' + p;
    c.kind = 'run' + p;
  });
  s.body.forEach(b => {
    b.id = 'b' + p;
  });
  s.tests.forEach(t => {
    t.note = 'Test note ' + p;
    t.id = 't' + p;
  });
  s.extra.forEach(e => {
    e.name = 'Extra ' + p;
    e.notes = 'x' + p;
  });
  for (const k of Object.keys(s.notes)) s.notes[k] = 'Session note ' + p;
  for (const o of Object.values(s.logs))
    for (const [k, v] of Object.entries(o))
      if (Array.isArray(v))
        v.forEach(x => {
          x.r = String(x.r) + p;
        });
  s.goals = { squat: 'g' + p, hex: 'g' + p, bench: 'g' + p };
  s.settings.maint = '2800' + p;
  return s;
}

describe('XSS in imported text fields', () => {
  for (const [name, p] of Object.entries(XSS)) {
    test(`${name} payload renders as plain text on every screen`, async () => {
      app = await populated();
      await app.importText(backup(poisonText(app.snapshot(), p)));
      expect(app.state.routines.length).toBe(1); // the poisoned data really was imported
      const pages = await app.visitAll();
      expect(renderErrors(pages)).toEqual([]);
      expect(dangerous(app.w, pages)).toEqual([]); // no <script>, no <img src=x>, no on* attributes
      const text = allText(app.w, pages);
      expect(text).toContain('Routine ' + p); // shown literally, as text
      if (name === 'tmpl') expect(text).not.toContain('Routine 49'); // template syntax is never evaluated
    });
  }

  test('ids that are not plain tokens are replaced on import (and links stay inside the app)', async () => {
    app = await populated();
    await app.importText(backup(poisonText(app.snapshot(), XSS.script)));
    const ids = app.get(
      '[...state.routines, ...state.fuel, ...state.fuel.flatMap(f => f.x || []), ...state.cardio, ...state.body, ...state.tests].map(x => x.id)',
    );
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
  });
});

describe('dangerous URLs in imported data', () => {
  // The backup format has no URL fields. These tests make sure that stays true: URL-looking values placed in
  // plausible fields (and in unknown extra fields) must never become a link, image, or script source.
  for (const u of BAD_URLS) {
    test(`${u.slice(0, 24)} never becomes an href/src`, async () => {
      app = await populated();
      const s = app.snapshot();
      Object.assign(s.routines[0], { url: u, video: u, link: u, notes: u });
      s.routines[0].items[0].name = u;
      s.routines[0].items[0].video = u;
      s.fuel[s.fuel.length - 1].x[0].name = u;
      s.tests[0].note = u;
      s.settings.theme = u;
      s.settings.maint = u;
      s.links = [u]; // an unknown top-level key
      await app.importText(backup(s));
      const pages = await app.visitAll();
      expect(renderErrors(pages)).toEqual([]);
      expect(dangerous(app.w, pages)).toEqual([]);
      expect(app.state.links).toBeUndefined(); // unknown keys are dropped
      // theme goes into a data- attribute on <html>, never into a URL
      expect(app.w.document.documentElement.outerHTML).not.toMatch(
        /(href|src)="\s*(javascript|data|vbscript):/i,
      );
    });
  }
});
