// 8. Sound effects and haptics (js/device/sound.js): synthesized only, one shared AudioContext unlocked by a tap,
// the Settings toggle silences every sound, and a phone without Web Audio or vibration never throws.
import { describe, test, expect, afterEach } from 'vitest';
import { boot, populated } from './harness.js';

let apps = [];
afterEach(() => {
  apps.forEach(a => a.close());
  apps = [];
});
const keep = a => (apps.push(a), a);

// A stand-in for Web Audio that counts what gets made.
function fakeAudio(w, state = 'running') {
  const log = { contexts: 0, oscillators: 0, sources: 0, freqs: [] };
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  class AC {
    constructor() {
      log.contexts++;
      this.state = state;
      this.currentTime = 0;
      this.sampleRate = 48000;
      this.destination = {};
    }
    resume() {
      this.state = 'running';
      return Promise.resolve();
    }
    createOscillator() {
      log.oscillators++;
      const f = param();
      f.setValueAtTime = v => log.freqs.push(v);
      return { type: '', frequency: f, connect() {}, start() {}, stop() {} };
    }
    createGain() {
      return { gain: param(), connect() {} };
    }
    createBuffer(c, n) {
      return { getChannelData: () => new Float32Array(n) };
    }
    createBufferSource() {
      log.sources++;
      return { buffer: null, connect() {}, start() {} };
    }
    createBiquadFilter() {
      return { type: '', frequency: param(), Q: param(), connect() {} };
    }
  }
  w.AudioContext = AC;
  return log;
}
const tap = app => app.w.dispatchEvent(new app.w.Event('pointerdown'));

describe('sound effects', () => {
  test('no Web Audio and no vibration (jsdom, iPhone without vibrate): every call is a safe no-op', async () => {
    const app = keep(await boot());
    tap(app);
    expect(() =>
      app.get(
        'Sfx.click(); Sfx.chime(); Sfx.triad(); Sfx.tone(880, .3, .1); beep(); pip(); Haptic.tap(); Haptic.alert(); Haptic.win();',
      ),
    ).not.toThrow();
    expect(app.errors).toEqual([]);
  });

  test('nothing is created before the first tap, then one shared context serves every sound', async () => {
    const app = keep(await boot());
    const log = fakeAudio(app.w);
    app.get('Sfx.click(); Sfx.chime(); beep();');
    expect(log.contexts).toBe(0); // no sound and no context until the user has tapped
    tap(app);
    tap(app);
    tap(app);
    expect(log.contexts).toBe(1);
    app.get('for (let i = 0; i < 50; i++) beep();'); // the old code made a new AudioContext per beep
    expect(log.contexts).toBe(1);
    expect(log.oscillators).toBe(50);
  });

  test('click, chime and triad are synthesized notes (no audio files)', async () => {
    const app = keep(await boot());
    const log = fakeAudio(app.w);
    tap(app);
    log.freqs.length = 0;
    app.get('Sfx.chime()');
    expect(log.freqs).toEqual([880, 1760, 1318.5, 2637]);
    log.freqs.length = 0;
    app.get('Sfx.triad()');
    expect(log.freqs).toEqual([261.63, 329.63, 392, 523.25]);
    const before = log.sources;
    app.get('Sfx.click()');
    expect(log.sources).toBe(before + 1); // a noise burst, plus a tiny tick
  });

  test('a suspended context (screen was locked) plays nothing late; the next tap wakes it', async () => {
    const app = keep(await boot());
    const log = fakeAudio(app.w, 'suspended');
    tap(app); // resume() runs inside the tap
    app.get('Sfx.ctx.state = "suspended"');
    const n = log.oscillators;
    app.get('Sfx.chime()');
    expect(log.oscillators).toBe(n);
    tap(app);
    app.get('Sfx.chime()');
    expect(log.oscillators).toBeGreaterThan(n);
  });

  test('Settings → Sound effects off silences every sound; on by default; saved in settings only', async () => {
    const app = keep(await boot());
    expect(app.get('state.settings.sound')).toBe(true);
    const log = fakeAudio(app.w);
    tap(app);
    app.get("location.hash = '#settings'");
    await new Promise(r => setTimeout(r, 30));
    const box = app.w.document.querySelector('#sfxOn');
    expect(box).toBeTruthy();
    expect(box.checked).toBe(true);
    box.checked = false;
    box.dispatchEvent(new app.w.Event('change', { bubbles: true }));
    expect(app.get('state.settings.sound')).toBe(false);
    const n = log.oscillators;
    app.get('Sfx.click(); Sfx.chime(); Sfx.triad(); beep(); pip();');
    expect(log.oscillators).toBe(n);
    expect(
      app.get(
        'Object.keys(state).filter(k => JSON.stringify(state[k] ?? null).includes("\\"sound\\""))',
      ),
    ).toEqual(['settings']);
  });
});

describe('haptics', () => {
  test('vibration patterns, and a browser whose vibrate() throws never breaks a tap', async () => {
    const app = keep(await populated());
    const calls = [];
    Object.defineProperty(app.w.navigator, 'vibrate', {
      configurable: true,
      value: p => (calls.push(p), true),
    });
    app.get('Haptic.tap(); Haptic.alert(); Haptic.win();');
    expect(calls).toEqual([10, [200, 100, 200], [30, 50, 30, 50, 90]]);
    Object.defineProperty(app.w.navigator, 'vibrate', {
      configurable: true,
      value: () => {
        throw new Error('blocked');
      },
    });
    expect(() => app.get('Haptic.tap(); beep();')).not.toThrow();
    expect(app.errors).toEqual([]);
  });

  test('checking off a set still logs it with sound and vibration wired in', async () => {
    const app = keep(await populated());
    const log = fakeAudio(app.w);
    tap(app);
    const calls = [];
    Object.defineProperty(app.w.navigator, 'vibrate', {
      configurable: true,
      value: p => (calls.push(p), true),
    });
    app.get("location.hash = '#s/c1-0-0'");
    await new Promise(r => setTimeout(r, 30));
    const chk = app.w.document.querySelector('.set .chk:not(.on)');
    expect(chk).toBeTruthy();
    chk.click();
    expect(chk.classList.contains('on')).toBe(true);
    expect(calls).toContain(10);
    expect(log.sources).toBeGreaterThan(1); // the unlock buffer, then the click
    expect(app.errors).toEqual([]);
  });
});
