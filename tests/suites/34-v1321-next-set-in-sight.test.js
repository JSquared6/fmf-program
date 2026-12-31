// 34. v1.32.1: the next set stays above the big button and the rest timer when a new block opens during a rest.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { boot, sleep } from './harness.js';

let app, by;
const $ = s => app.w.document.querySelector(s);
const main = () => {
  app.get('mainTapAt = 0');
  $('#mainAct').click();
};
const settle = () => sleep(120); // toNext waits 80 ms for the bars to be in place
const boxAt = (top, height) => ({
  top,
  bottom: top + height,
  height,
  left: 0,
  right: 320,
  width: 320,
});
// A small phone in numbers: the strip ends at 164, the big button starts at 353, and the next set sits at setTop.
function layOut(setTop) {
  const P = app.w.HTMLElement.prototype,
    was = P.getBoundingClientRect;
  P.getBoundingClientRect = function () {
    if (this.matches('.s-strip')) return boxAt(46, 118);
    if (this.matches('.complete-bar')) return boxAt(353, 83);
    if (this.matches('.now')) return boxAt(setTop, 56);
    if (this.matches('.ex') && this.querySelector('.now')) return boxAt(setTop - 220, 600);
    return was.call(this);
  };
  Object.defineProperty(P, 'offsetHeight', {
    configurable: true,
    get() {
      return this.matches('.complete-bar') ? 83 : 0;
    },
  });
}
beforeEach(async () => {
  app = await boot();
  app.get(
    "state.settings.welcomed = state.settings.guideSeen = true; state.settings.tips = false; state.settings.start = 'entry'; render()",
  );
  by = [];
  app.w.scrollBy = o => by.push(o.top);
  app.w.location.hash = '#s/c1-0-0';
  await sleep(15);
  for (let i = 0; i < 8 && !$('.now'); i++) main(); // past the warm-up, to the first block with sets
  await settle();
  by.length = 0;
});
afterEach(() => {
  expect(app.errors).toEqual([]);
  app.dom.window.close();
});

describe('a new block', () => {
  it('opened during a rest scrolls its first set above the bars', async () => {
    layOut(457);
    app.get("Rest.start(90, 'Rest')");
    main();
    await settle();
    expect(by).toEqual([457 + 56 - (353 - 12)]);
  });
  it('stays at its title when the set already shows', async () => {
    layOut(250);
    app.get("Rest.start(90, 'Rest')");
    main();
    await settle();
    expect(by).toEqual([]);
  });
  it('stays at its title with no rest running', async () => {
    layOut(457);
    main();
    await settle();
    expect(by).toEqual([]);
  });
});

describe('typing in a box', () => {
  const box = async () => {
    for (let i = 0; i < 12 && !$('.blk.open .sets[data-kind=wr]'); i++) main();
    return $('.blk.open .sets[data-kind=wr] input');
  };
  const middle = el => {
    const hits = [];
    el.closest('.set').scrollIntoView = o => hits.push(o.block);
    return hits;
  };
  it('brings its set to the middle for the number pad', async () => {
    const i = await box(),
      hits = middle(i);
    i.focus();
    await sleep(340);
    expect(hits).toEqual(['center']);
  });
  it('leaves the page alone when the box was left before that', async () => {
    const i = await box(),
      hits = middle(i);
    i.focus();
    i.blur();
    await sleep(340);
    expect(hits).toEqual([]);
  });
});
