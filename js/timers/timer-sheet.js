import { Haptic } from '../device/sound.js';
import { $, $$ } from '../lib/dom.js';
import { confirmTap, toast } from '../lib/feedback.js';
import { mmss, parseTime } from '../lib/time.js';
import { cleanCfg } from '../program/timer-config.js';
import { state } from '../store/state.js';
import { Clock } from './clock.js';
import { closeSheet } from '../ui/sheet.js';

function readEditor() {
  const box = $('#btEdit');
  const mode = (box.querySelector('[aria-pressed="true"]') || {}).dataset?.m || 'up';
  const time = parseTime(box.querySelector('[data-e=time]').value, true) || 0,
    rest = parseTime(box.querySelector('[data-e=rest]').value, true) || 0;
  const rounds = Math.max(
    1,
    Math.min(99, parseInt(box.querySelector('[data-e=rounds]').value) || 1),
  );
  if (mode === 'down')
    return time > 0 ? { mode, secs: time, label: `${mmss(time)} countdown` } : null;
  if (mode === 'every')
    return time > 0
      ? { mode, every: time, rounds, label: `Every ${mmss(time)} × ${rounds}` }
      : null;
  if (mode === 'int')
    return time > 0
      ? {
          mode,
          work: time,
          rest,
          rounds,
          label: `${rounds} × ${mmss(time)}${rest ? ' / ' + mmss(rest) : ''}`,
        }
      : null;
  return { mode: 'up', cap: time > 0 ? time : null, label: 'Stopwatch' };
}

$('#sheet').addEventListener('click', e => {
  if (!state.bt || !$('#btBig')) return;
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'btPlay' || b.id === 'btLap') Haptic.tap();
  if (b.id === 'btPlay') Clock.play();
  else if (b.id === 'btLap') Clock.lap();
  else if (b.id === 'btSkip') Clock.skip();
  else if (b.id === 'btReset') confirmTap(b, 'Tap again to reset', Clock.reset);
  else if (b.id === 'btEnd')
    confirmTap(b, 'Tap again to close', () => {
      Clock.close();
      closeSheet();
    });
  else if (b.dataset.m) {
    $$('#btEdit [data-m]').forEach(x => x.setAttribute('aria-pressed', x === b));
  } else if (b.id === 'btApply') {
    const c = readEditor();
    if (!c) return toast('Enter a time');
    Clock.start(c, state.bt.label);
  }
});

$('#btOpen').addEventListener('click', () => {
  if (state.bt) Clock.open();
});

$('#btBarPlay').addEventListener('click', () => {
  if (state.bt) {
    Haptic.tap();
    Clock.play();
  }
});

// Stop closes the timer. Once time has run, it takes a second tap within 3 seconds, so a bumped button can't lose a workout's time.
$('#btBarStop').addEventListener('click', e => {
  const b = e.currentTarget;
  if (!state.bt) return;
  const started = state.bt.startedAt && !state.bt.done;
  if (started && !b.dataset.armed) {
    b.dataset.armed = '1';
    b.setAttribute('aria-label', 'Tap again to stop and close the timer');
    toast('Tap ■ again to stop the timer');
    setTimeout(() => {
      delete b.dataset.armed;
      b.setAttribute('aria-label', 'Stop the timer');
    }, 3000);
    return;
  }
  delete b.dataset.armed;
  b.setAttribute('aria-label', 'Stop the timer');
  if (started) toast(`${state.bt.label}: stopped at ${mmss(Clock.total())}`);
  Clock.close();
  if ($('#btBig')) closeSheet();
});

document.addEventListener('click', e => {
  const b = e.target.closest('[data-timer]');
  if (!b) return;
  let d;
  try {
    d = JSON.parse(b.dataset.timer);
  } catch (x) {
    return;
  }
  if (state.bt && !state.bt.done && state.bt.startedAt) {
    if (
      state.bt.label === (d.label || d.cfg.label) &&
      JSON.stringify(state.bt.cfg) === JSON.stringify(cleanCfg(d.cfg))
    )
      return Clock.open();
    if (!b.dataset.armed) {
      b.dataset.armed = '1';
      toast('A timer is running. Tap again to replace it.');
      setTimeout(() => delete b.dataset.armed, 3000);
      return;
    }
  }
  Clock.start(d.cfg, d.label || d.cfg.label, d.hold);
});
