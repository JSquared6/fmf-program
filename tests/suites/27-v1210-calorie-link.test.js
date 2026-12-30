// 27. v1.21.0: the More tab has a button that opens the FMF Calorie Counter app.
import { it, expect } from 'vitest';
import { boot, sleep } from './harness.js';

it('More opens the FMF Calorie Counter in a new window and stays where it is', async () => {
  const app = await boot();
  app.get('state.settings.welcomed = state.settings.guideSeen = true; render()');
  app.w.location.hash = '#more';
  await sleep(15);
  const a = app.w.document.querySelector('#mCalories');
  expect(a.getAttribute('href')).toBe('https://jsquared6.github.io/calorie-counter/');
  expect(a.target).toBe('_blank');
  expect(a.rel).toBe('noopener');
  expect(a.textContent).toMatch(/Get the FMF Calorie Counter/);
  const ev = new app.w.MouseEvent('click', { bubbles: true, cancelable: true });
  a.addEventListener('click', e => {
    expect(e.defaultPrevented).toBe(false);
  });
  app.w.addEventListener('click', e => {
    expect(e.defaultPrevented).toBe(false);
    e.preventDefault();
  });
  a.dispatchEvent(ev);
  expect(app.w.location.hash).toBe('#more');
  expect(app.errors).toEqual([]);
  app.dom.window.close();
});
