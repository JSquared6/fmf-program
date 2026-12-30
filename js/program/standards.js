// Target Standards (v1.8.0): three tiers per test, Ready / Proven / Force Multiplier, as in the book's Chapter 6.
// tiers holds the line for each tier by gender. Lifts are a multiple of bodyweight (bwx), the broad jump a multiple of height (htx).
// Times are seconds; lower is better where lower: true. txt keeps the book's wording for each tier.
export const TIER_NAMES = ['Ready', 'Proven', 'Force Multiplier'];

export const TESTS = {
  squat: {
    label: 'Back Squat 1RM',
    unit: 'lb',
    kind: 'lift',
    bwx: true,
    tiers: { M: [1.25, 1.75, 2.0], F: [0.85, 1.15, 1.35] },
  },
  bench: {
    label: 'Bench Press 1RM',
    unit: 'lb',
    kind: 'lift',
    bwx: true,
    tiers: { M: [1.0, 1.35, 1.6], F: [0.6, 0.75, 0.9] },
  },
  dead: { label: 'Deadlift 1RM', unit: 'lb', kind: 'lift' }, // conventional (v1.16.0). The book has no tiers for it yet
  hex: {
    label: 'Hex Bar Deadlift 1RM',
    unit: 'lb',
    kind: 'lift',
    bwx: true,
    tiers: { M: [1.5, 2.25, 2.5], F: [1.05, 1.6, 1.8] },
  },
  ohp: { label: 'Overhead Press 1RM', unit: 'lb', kind: 'lift' },
  two: {
    label: '2-Mile Run',
    unit: 'time',
    lower: true,
    tiers: { M: [1185, 805, 725], F: [1523, 930, 840] },
  },
  pushups: {
    label: '2-Min Push-Ups',
    unit: 'reps',
    tiers: { M: [40, 80, 120], F: [40, 80, 120] },
    txt: ['40–50', '80–100', '120'],
  },
  situps: {
    label: '2-Min Sit-Ups',
    unit: 'reps',
    tiers: { M: [50, 80, 120], F: [50, 80, 120] },
    txt: ['50', '80–100', '120'],
  },
  plank: {
    label: 'Plank (Max Hold)',
    unit: 'time',
    tiers: { M: [90, 150, 220], F: [90, 150, 220] },
  },
  pullups: {
    label: 'Strict Pull-Ups',
    unit: 'reps',
    tiers: { M: [6, 15, 24], F: [6, 15, 24] },
    txt: ['6–10', '15–20', '24'],
  },
  run400: {
    label: '400m Run',
    unit: 'time',
    lower: true,
    tiers: { M: [72, 61, 55], F: [80, 68, 61] },
  },
  broad: {
    label: 'Broad Jump',
    unit: 'in',
    htx: true,
    tiers: { M: [1.25, 1.4, 1.5], F: [1.05, 1.2, 1.3] },
  },
  snatch: {
    label: '10-Min Snatch Test',
    unit: 'reps',
    tiers: { M: [100, 125, 150], F: [100, 125, 150] },
  },
  ruck: {
    label: '4-Mile Ruck Test',
    unit: 'time',
    lower: true,
    tiers: { M: [3600, 3120, 2640], F: [3600, 3120, 2640] },
    under: true,
    txt: ['60:00', '52:00', 'under 44:00'],
  },
};

// A test result inside the same limits as the Log a Test form, rounded the same way; null when it can't be one.
const TEST_LIMITS = { lb: [1, 2000], time: [1, 4 * 3600], in: [12, 180], reps: [0, 2000] };

export function testValue(unit, v) {
  if (v === '' || v == null || typeof v === 'object' || typeof v === 'boolean') return null;
  let n = +v;
  if (!isFinite(n)) return null;
  n = unit === 'reps' || unit === 'time' ? Math.round(n) : Math.round(n * 100) / 100;
  const lim = TEST_LIMITS[unit] || [0, 2000];
  return n >= lim[0] && n <= lim[1] && (n > 0 || unit === 'reps') ? n : null;
}
