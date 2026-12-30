import { mmss } from '../lib/time.js';

/* ---------- reading the workout's wording ---------- */
const WORDNUM = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
};

// "2 min 30 s", "90 s", "2:30", "3 min", "1 min 15 s" → seconds
function secsIn(t) {
  t = String(t || '').toLowerCase();
  let m;
  if ((m = t.match(/(\d+)\s*min(?:utes?)?\s*(\d+)\s*s/))) return +m[1] * 60 + +m[2];
  if ((m = t.match(/(\d+):(\d{2})/))) return +m[1] * 60 + +m[2];
  if ((m = t.match(/(\d+(?:\.\d+)?)\s*min/))) return Math.round(+m[1] * 60);
  if ((m = t.match(/(\d+)\s*(?:s|sec|seconds?)\b/))) return +m[1];
  return null;
}

// Returns a timer setup for a block of workout text, or null when nothing in it is timed.
export function detectTimer(text, opts = {}) {
  const t = String(text || '').replace(/\s+/g, ' ');
  const lo = t.toLowerCase();
  let m;
  // Tabatas: "8 rounds of 20 s work and 10 s rest", optional count of Tabatas and rest between
  if ((m = lo.match(/(\d+) rounds? of (\d+) s(?:ec)? work and (\d+) s(?:ec)? rest/))) {
    const sets = (lo.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten) tabatas/) ||
      [])[1];
    const n = sets ? WORDNUM[sets] || +sets : 1,
      between = (lo.match(/rest (\d+) min between/) || [])[1];
    return {
      mode: 'int',
      work: +m[2],
      rest: +m[3],
      rounds: +m[1],
      sets: n,
      between: between ? +between * 60 : 60,
      label: n > 1 ? `${n} Tabatas` : 'Tabata',
    };
  }
  // "30 s on, 30 s off × 4" / "30 s on, 30 s off, 4 rounds"
  if ((m = lo.match(/(\d+) s(?:ec)? on[, /]+(\d+) s(?:ec)? off\D{0,12}(\d+)/)))
    return {
      mode: 'int',
      work: +m[1],
      rest: +m[2],
      rounds: +m[3],
      label: `${m[1]} on / ${m[2]} off`,
    };
  // EMOM
  if (
    (m = lo.match(/every minute on the minute for (\d+) min/)) ||
    (m = lo.match(/\bemom\s*(\d+)/))
  )
    return { mode: 'every', every: 60, rounds: +m[1], label: `EMOM ${m[1]}` };
  // "start a round every 2 min 30 s" / "start one every 30 s, for 10 min" / "every 3 min, for 6 rounds"
  if (
    (m = lo.match(
      /every ((?:\d+\s*min(?:utes?)?\s*\d+\s*s)|(?:\d+:\d{2})|(?:\d+\s*(?:min(?:utes?)?|s(?:ec)?)))/,
    ))
  ) {
    const every = secsIn(m[1]);
    let rounds = null,
      mm;
    if ((mm = lo.match(/for (\d+) rounds/))) rounds = +mm[1];
    else if ((mm = lo.match(/for (\d+) min/))) rounds = Math.round((+mm[1] * 60) / every);
    else if (opts.rounds) rounds = opts.rounds;
    if (every && rounds)
      return { mode: 'every', every, rounds, label: `Every ${mmss(every)} × ${rounds}` };
  }
  // runs and tempo work: "6 × 400m" with a rest → laps; "3 × 5 min" with a rest → work/rest
  if ((m = lo.match(/(\d+) × (\d+(?:\.\d+)?) ?min\b/)) && opts.rest)
    return {
      mode: 'int',
      work: Math.round(+m[2] * 60),
      rest: secsIn(opts.rest) || 120,
      rounds: +m[1],
      label: `${m[1]} × ${m[2]} min`,
    };
  if (
    (m = lo.match(/(\d+) × (\d+ ?(?:m|yd)\b|\d+(?:\.\d+)? mile)/)) &&
    (opts.rest || /interval|repeat|sprints?\b/.test(lo))
  )
    return { mode: 'laps', reps: +m[1], rest: secsIn(opts.rest) || 0, label: `${m[1]} × ${m[2]}` };
  if ((m = lo.match(/(\d+)[- ]min(?:ute)?s? (?:time )?cap/)))
    return { mode: 'up', cap: +m[1] * 60, label: `For time · ${m[1]} min cap` };
  // fixed windows: AMRAP, max reps in N minutes, N-minute tests, grinds
  if (
    (m = lo.match(
      /(\d+)[- ]min(?:ute)?s? amrap|amrap (?:in )?(\d+)|as many (?:rounds|reps) as possible in (\d+) min|max (?:reps|snatches|rounds)[^.]*? in (\d+) min|(\d+)-minute|^(\d+) min, steady/,
    ))
  ) {
    const n = +(m[1] || m[2] || m[3] || m[4] || m[5] || m[6]);
    return { mode: 'down', secs: n * 60, label: `${n}:00 countdown` };
  }
  // "for time" with a cap
  if ((m = lo.match(/(\d+) min cap/)))
    return { mode: 'up', cap: +m[1] * 60, label: `For time · ${m[1]} min cap` };
  if (
    /for time|record your (total )?time|all out|exactly as written in the gut check library/.test(
      lo,
    )
  )
    return { mode: 'up', label: 'Stopwatch' };
  // steady time: "22 min", "60 min", "Walk (20–30 min)"
  if (opts.timeOnly && (m = lo.match(/^(\d+)(?:[–-]\d+)? ?min\b/)))
    return { mode: 'down', secs: +m[1] * 60, label: `${m[1]}:00 countdown` };
  if (opts.distance && /\d+(\.\d+)? ?(mile|miles|m\b|km)/.test(lo))
    return { mode: 'up', label: 'Stopwatch' };
  return null;
}

// What a whole session block should time. Normal strength sets return null (the rest timer covers them).
export function blockTimer(b) {
  const parts = [
    b.title,
    b.rounds && String(b.rounds),
    b.rest && String(b.rest),
    b.note,
    ...(b.lines || []),
  ]
    .filter(Boolean)
    .join(' · ');
  if (b.type === 'run') {
    const d = String(b.distance_or_time || '');
    return (
      detectTimer(d, { rest: b.rest, timeOnly: true, distance: true }) || {
        mode: 'up',
        label: 'Stopwatch',
      }
    );
  }
  if (
    b.type === 'superset' ||
    (b.type === 'exercise' && !/clock sets|every|for time|suicide|shuttle/i.test(parts))
  ) {
    // only clocked supersets and circuits get a block timer
    if (!/every|emom|amrap|cap|min, steady|on the minute/i.test(parts)) return null;
  }
  if (['warm_up', 'cool_down', 'mobility_flow'].includes(b.type) || /flow\b/i.test(b.title))
    return null;
  if (/strength check|sets of 3|set of 3|1RM/i.test(b.title)) return null;
  if (b.type === 'test') {
    if (/combine/i.test(b.title)) return null; // the Combine tab has its own 45-minute clock
    if (/1RM|broad jump|pull-ups \(max\)/i.test(b.title)) return null;
    return detectTimer(parts) || { mode: 'up', label: 'Stopwatch' };
  }
  const rounds = parseInt(b.sets || b.rounds) || null;
  return detectTimer(parts, {
    rounds,
    rest: b.rest,
    timeOnly: /walk|ruck|run/i.test(b.title),
    distance: true,
  });
}
