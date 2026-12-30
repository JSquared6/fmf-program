import { Haptic, Sfx } from '../../device/sound.js';
import { $ } from '../../lib/dom.js';

// A new record: a banner over the top bar for 4 seconds. It never waits for an answer, and a tap puts it away.
export const Record = {
  t: null,
  show(name, big, sub) {
    const el = $('#record');
    if (!el) return;
    el.replaceChildren(
      ...[
        ['span', 'New record', 'pr-tag'],
        ['b', big],
        ['span', name],
        ['small', sub],
      ].map(([tag, text, cls]) => {
        const x = document.createElement(tag);
        x.textContent = text;
        if (cls) x.className = cls;
        return x;
      }),
    );
    $('#toast').classList.remove('on');
    el.classList.add('on');
    Sfx.triad();
    Haptic.win();
    clearTimeout(Record.t);
    Record.t = setTimeout(Record.hide, 4000);
  },
  hide() {
    clearTimeout(Record.t);
    const el = $('#record');
    if (el) el.classList.remove('on');
  },
};

$('#record').addEventListener('click', Record.hide);
