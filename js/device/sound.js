import { state } from '../store/state.js';

/* The app's sounds and vibration. Every sound is made on the spot with the Web Audio API: there are no sound files.
   Frequencies are in hertz, times in seconds, and volume goes from 0 to 1. */

const SILENT = 0.0001; // a fade can't start or end at exactly 0
const ATTACK_SECONDS = 0.008;
const RELEASE_SECONDS = 0.03; // so the end of a note doesn't click
const UNLOCK_RATE_HZ = 22050;

/** The noise burst and the high tick of click(). */
/* Seconds, and volumes from 0 to 1 */
const CHIME = {
  tone: { seconds: 0.55, volume: 0.16 },
  octave: { seconds: 0.25, volume: 0.03 },
  secondAfter: 0.18,
};
const CHORD = { strum: 0.05, seconds: 1.3, volume: 0.085 }; // strum: from one string to the next

const CLICK = {
  noiseSeconds: 0.03,
  fade: 4, // how fast the noise dies out: the power of a falling line
  pitch: 3200,
  sharpness: 1.2,
  volume: 0.3,
  tick: { pitch: 1800, seconds: 0.025, volume: 0.035 },
};

const NOTE = { C4: 261.63, E4: 329.63, G4: 392, C5: 523.25, A5: 880, E6: 1318.5 };
const BEEP = { pitch: NOTE.A5, seconds: 0.35, volume: 0.15 };
const PIP = { pitch: 660, seconds: 0.12, volume: 0.1, buzzMs: 60 };

/** Runs something about sound that some phones refuse. The app works the same without it. */
function quietly(action) {
  try {
    action();
  } catch {
    // no sound on this phone
  }
}

/** A short burst of noise that dies out, made once. */
function clickNoise(audio) {
  const length = Math.round(audio.sampleRate * CLICK.noiseSeconds);
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < length; i++)
    samples[i] = (Math.random() * 2 - 1) * (1 - i / length) ** CLICK.fade;
  return buffer;
}

export const Sfx = {
  /** The shared audio context, made at the first tap. @type {AudioContext|null} */
  ctx: null,
  /** The noise of click(). @type {AudioBuffer|null} */
  noise: null,

  /** False when Settings has sound effects off. That silences every sound; vibration is separate and still works. */
  on: () => state?.settings?.sound !== false,

  /**
   * Makes the context at the first tap, and wakes it after the phone suspended it (screen lock, a call, switching apps).
   * Browsers allow this only inside a tap. A one-sample silent sound completes the unlock on older iPhones.
   */
  unlock() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    quietly(() => {
      if (!Sfx.ctx) {
        // iPhone (iOS 17+): mix with the user's own music instead of pausing it, and follow the silent switch
        quietly(() => {
          if (navigator.audioSession) navigator.audioSession.type = 'ambient';
        });
        Sfx.ctx = new AudioContext();
      }
      if (Sfx.ctx.state !== 'running') Sfx.ctx.resume().catch(() => {});
      const silence = Sfx.ctx.createBufferSource();
      silence.buffer = Sfx.ctx.createBuffer(1, 1, UNLOCK_RATE_HZ);
      silence.connect(Sfx.ctx.destination);
      silence.start(0);
    });
  },

  /** True when a sound would play now. A suspended context would keep the sound and play it late. */
  ready: () => Sfx.on() && Sfx.ctx?.state === 'running',

  /**
   * One note: a fast attack and a fading end.
   * @param {number} pitch in hertz
   * @param {number} delay seconds from now
   * @param {number} seconds
   * @param {number} volume 0 to 1
   * @param {OscillatorType} [shape]
   */
  note(pitch, delay, seconds, volume, shape = 'sine') {
    const audio = Sfx.ctx;
    const start = audio.currentTime + delay;
    const end = start + seconds;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(pitch, start);
    gain.gain.setValueAtTime(SILENT, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + ATTACK_SECONDS);
    gain.gain.exponentialRampToValueAtTime(SILENT, end);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(end + RELEASE_SECONDS);
  },

  /** A plain tone, for the timers. */
  tone(pitch, seconds, volume) {
    if (Sfx.ready()) quietly(() => Sfx.note(pitch, 0, seconds, volume));
  },

  /** A crisp, quiet click: a check mark, or a button that changes a number. */
  click() {
    if (!Sfx.ready()) return;
    quietly(() => {
      const audio = Sfx.ctx;
      Sfx.noise = Sfx.noise || clickNoise(audio);
      const source = audio.createBufferSource();
      const filter = audio.createBiquadFilter();
      const gain = audio.createGain();
      source.buffer = Sfx.noise;
      filter.type = 'bandpass';
      filter.frequency.value = CLICK.pitch;
      filter.Q.value = CLICK.sharpness;
      gain.gain.value = CLICK.volume;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(audio.destination);
      source.start();
      Sfx.note(CLICK.tick.pitch, 0, CLICK.tick.seconds, CLICK.tick.volume, 'triangle');
    });
  },

  /** Two clean tones, each with a soft one an octave higher: the rest is over. */
  chime() {
    if (!Sfx.ready()) return;
    /** One bell stroke: the note, and a softer one an octave above it. */
    const strike = (pitch, delay) => {
      Sfx.note(pitch, delay, CHIME.tone.seconds, CHIME.tone.volume);
      Sfx.note(pitch * 2, delay, CHIME.octave.seconds, CHIME.octave.volume);
    };
    quietly(() => {
      strike(NOTE.A5, 0);
      strike(NOTE.E6, CHIME.secondAfter);
    });
  },

  /** A warm chord, strummed: a finished workout or a new record. */
  triad() {
    if (!Sfx.ready()) return;
    quietly(() =>
      [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5].forEach((pitch, i) =>
        Sfx.note(pitch, i * CHORD.strum, CHORD.seconds, CHORD.volume, 'triangle'),
      ),
    );
  },
};

/* Any tap, key or touch unlocks or wakes the sound. It does nothing when sound is already running. */
for (const type of ['pointerdown', 'touchend', 'keydown'])
  addEventListener(
    type,
    () => {
      if (Sfx.ctx?.state !== 'running') Sfx.unlock();
    },
    { capture: true, passive: true },
  );

const TAP_MS = 10;
const ALERT_PATTERN_MS = [200, 100, 200]; // on, off, on
const WIN_PATTERN_MS = [30, 50, 30, 50, 90];

export const Haptic = {
  /**
   * Vibrates, where the phone can: iPhones and most computers do nothing. Browsers ignore (and warn about) vibration before
   * the first tap, so it waits for one.
   * @param {number|number[]} pattern milliseconds on, off, on, …
   */
  buzz(pattern) {
    quietly(() => {
      if (typeof navigator.vibrate !== 'function') return;
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      navigator.vibrate(pattern);
    });
  },
  /** A set checked, a button that changes a number, start and reset. */
  tap: () => Haptic.buzz(TAP_MS),
  /** The rest is over. */
  alert: () => Haptic.buzz(ALERT_PATTERN_MS),
  /** A workout done, a new record. */
  win: () => Haptic.buzz(WIN_PATTERN_MS),
};

/** The beep between the stretches of a timer and the events of the Combine. */
export function beep() {
  Sfx.tone(BEEP.pitch, BEEP.seconds, BEEP.volume);
  Haptic.alert();
}

/** The small beep in the last three seconds of a stretch. */
export function pip() {
  Sfx.tone(PIP.pitch, PIP.seconds, PIP.volume);
  Haptic.buzz(PIP.buzzMs);
}
