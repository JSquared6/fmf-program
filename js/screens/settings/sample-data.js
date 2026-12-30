import { today } from '../../lib/dates.js';
import { toast } from '../../lib/feedback.js';
import { hydrate } from '../../storage/hydrate.js';
import { save } from '../../storage/save.js';
import { setTrainTrack } from '../../store/cycle-tab.js';
import { BLANK } from '../../store/defaults.js';
import { state, setState } from '../../store/state.js';
import { go } from '../../ui/router.js';

/* ---------- first-run guide: js/onboard.js ---------- */
export function loadSample() {
  setState(hydrate(buildSample()));
  save();
  setTrainTrack(null);
  toast('Sample loaded. Remove it in Settings when you start for real.');
  go('#train');
}

function buildSample() {
  const keep = { ...state.settings };
  const d = BLANK();
  d.settings = { ...keep, welcomed: true, sample: true };
  const t = today(),
    back = n => {
      const x = new Date();
      x.setDate(x.getDate() - n);
      return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    };
  d.tests = [
    ['squat', 315],
    ['bench', 245],
    ['dead', 385],
    ['hex', 405],
    ['two', 870],
    ['pushups', 62],
    ['situps', 70],
    ['plank', 140],
    ['pullups', 14],
    ['broad', 94],
    ['snatch', 118],
  ].map(([type, value], i) => ({ id: 's' + i, ts: i, type, date: back(30), value }));
  d.combine = [
    {
      id: 'sc',
      date: back(30),
      br: keep.bracket,
      fields: {
        date: back(30),
        r1: '3:20',
        r2: '3:35',
        dl: '22',
        carry: '2:20',
        pp: '18',
        gu: '21',
        pu: '14',
      },
      tot: 21,
    },
  ];
  d.body = [
    { id: 'sb1', date: back(14), bw: 186.4, waist: 34.3 },
    { id: 'sb2', date: back(7), bw: 185, waist: 34 },
  ];
  d.cardio = [
    { id: 'sk2', date: back(6), kind: 'ruck', mi: 4, sec: 3300, pack: 45 },
    { id: 'sk1', date: back(3), kind: 'run', mi: 3.1, sec: 1590 },
  ];
  d.profile = { ...d.profile, height: '70' };
  d.goals = { squat: '335', dead: '405', bench: '260' };
  [
    'entry-0-0',
    'entry-0-1',
    'entry-0-2',
    'entry-0-3',
    'entry-0-4',
    'c1-0-0',
    'c1-0-1',
    'c1-0-2',
  ].forEach((id, i) => (d.done[id] = back(20 - i)));
  [
    [56, 205, 5],
    [49, 210, 5],
    [42, 215, 5],
    [35, 215, 6],
    [28, 225, 5],
    [21, 230, 5],
    [14, 235, 4],
    [7, 235, 5],
  ].forEach(([n, w, r], i) => {
    d.logs['sample-' + i] = {
      _date: back(n),
      _names: { B: 'Bench Press' },
      B: [
        { w: String(w), r: String(r), ok: true },
        { w: String(w), r: String(r), ok: true },
        { w: String(w - 10), r: String(r + 2), ok: true },
      ],
    };
  });
  d.routines = [
    {
      id: 'sr',
      name: 'Upper Pump (sample)',
      notes: 'Upper Flow first.',
      items: [
        { name: 'Bench Press', sets: '4', reps: '8', rest: '90 s', load: '75% of 1RM' },
        { name: 'Strict Pull-Up', sets: '4', reps: '8', rest: '60 s', load: '' },
        { name: 'Hammer Curl', sets: '3', reps: '12', rest: '45 s', load: '' },
      ],
    },
  ];
  return d;
}

export function clearSample() {
  const keep = { ...state.settings, sample: false, welcomed: false, maint: '' };
  setState(BLANK());
  Object.assign(state.settings, keep);
  save();
  setTrainTrack(null);
  toast('Sample removed');
  go('#train');
}
