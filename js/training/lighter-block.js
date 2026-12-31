// Makes one block of a workout about a third shorter, by changing the numbers in its sets, rounds, minutes and lines.

const SHARE_KEPT = 2 / 3;
const SHORTEST_TIMED_MIN = 5;
const MINUTE_STEP = 5;

/** Two thirds of a count, at least 2: 8 → 5, 6 → 4, 5 → 3, 4 → 3, 3 → 2. */
const twoThirds = count => (count > 2 ? Math.max(2, Math.round(count * SHARE_KEPT)) : count);

/** Two thirds of a distance in miles, to the half mile, at least half a mile. */
const twoThirdsMiles = miles => Math.max(1, Math.round(miles * SHARE_KEPT * 2) / 2);

/** Two thirds of a time in minutes, to 5 minutes. */
const twoThirdsMinutes = minutes =>
  Math.max(SHORTEST_TIMED_MIN, Math.round((minutes * SHARE_KEPT) / MINUTE_STEP) * MINUTE_STEP);

/** True for sets that climb to a top set: they stay whole. */
const isRamp = part =>
  /\d\s*\/\s*\d/.test(String(part.reps || '')) ||
  /^\d+(?:\.\d+)?\s*\/\s*\d[^M]*%/.test(String(part.load || '')) ||
  /build to|heavier each/i.test(String(part.load || ''));

const KEPT_TYPES = ['warm_up', 'mobility_flow', 'cool_down', 'test'];
const KEPT_TITLES = /warm-?up|cool-?down|flow|mobility|walk\b|strides|\(ramp\)/i;

/** True for a block that stays as it is on a lighter day: warm-ups, tests and ramps. */
const staysWhole = block =>
  KEPT_TYPES.includes(block.type) ||
  KEPT_TITLES.test(String(block.title || '')) ||
  isRamp(block) ||
  (block.exercises || []).some(isRamp);

/**
 * Cuts the number in the middle group of `pattern` to two thirds.
 * @param {string} text
 * @param {RegExp} pattern three groups: before the number, the number, after it
 * @param {(count: string) => string} sayWas what it was, for the label; '' when the line is only one of several
 * @returns {{ text: string, was: string }} was: the label, or '' when nothing changed
 */
function cutNumber(text, pattern, sayWas) {
  let was = '';
  const shorter = text.replace(pattern, (all, before, count, after) => {
    const fewer = twoThirds(+count);
    if (fewer === +count) return all;
    was = sayWas(count) ? `Was ${sayWas(count)}` : 'Fewer sets';
    return before + fewer + after;
  });
  return { text: shorter, was };
}

const WHOLE_NUMBER = /^()(\d+)($)/;

/** A function that puts a unit after a number. */
const counted = unit => count => `${count} ${unit}`;

/** For a number that has no unit of its own. */
const unnamed = () => '';

/** Fewer sets. */
const cutSets = sets => cutNumber(sets, WHOLE_NUMBER, counted('sets'));

/** "5", "AMRAP, for 5 rounds", "12 min" or "as many as you can in 12 min". A time cap stays. */
function cutRounds(rounds) {
  if (/^\d+$/.test(rounds)) return cutNumber(rounds, WHOLE_NUMBER, counted('rounds'));
  if (/for (\d+) rounds/.test(rounds))
    return cutNumber(rounds, /(for )(\d+)( rounds)/, counted('rounds'));
  if (/\bcap\b/.test(rounds)) return { text: rounds, was: '' };
  return cutNumber(rounds, /^(|.*\b(?:in|for) )(\d+)( min\b)/, counted('min'));
}

/** "6 × 400m", "3 miles" or "30 min". */
function cutDistance(distance) {
  if (/×/.test(distance)) return cutNumber(distance, /^()(\d+)( × )/, () => distance);
  if (!/mile/.test(distance)) return cutNumber(distance, /^()(\d+)( min)/, counted('min'));
  let was = '';
  const text = distance.replace(/^(\d+(?:\.\d+)?)( miles?)/, (all, miles, unit) => {
    const fewer = twoThirdsMiles(+miles);
    if (fewer >= +miles) return all;
    was = `Was ${miles}${unit}`;
    return fewer + (fewer === 1 ? ' mile' : ' miles');
  });
  return { text, was };
}

/** The Long Arm Superset: "30 s on, 30 s off × 30. … 3 times through" its stations. Null when it can't get shorter. @param {string} title @param {string[]} lines @param {string[]} match */
function cutStations(title, lines, [, minutes, times]) {
  const fewerTimes = twoThirds(+times);
  if (fewerTimes >= +times) return null;
  const fewerMinutes = (+minutes / +times) * fewerTimes;
  const [first, ...rest] = lines;
  return {
    title: title.replace(`(${minutes} min)`, `(${fewerMinutes} min)`),
    lines: [
      first
        .replace(`× ${minutes}.`, `× ${fewerMinutes}.`)
        .replace(`${times} times`, `${fewerTimes} times`),
      ...rest,
    ],
    was: `Was ${minutes} min`,
  };
}

/** Work against the clock: "30 s on, 30 s off × 45. …", "As many rounds as possible in 20 min. …". Null when too short. @param {string} title @param {string[]} lines @param {string[]} match */
function cutClock(title, lines, [matched, wording, minutes]) {
  const fewer = twoThirdsMinutes(+minutes);
  if (fewer >= +minutes) return null;
  const [first, ...rest] = lines;
  return {
    title: title.replace(`(${minutes} min)`, `(${fewer} min)`),
    lines: [first.replace(matched, wording + fewer), ...rest],
    was: `Was ${minutes} min`,
  };
}

/** A written line. On-Ramp writes its rounds, minutes and sets into the lines, the rounds in the first one. */
function cutLine(line, isFirst) {
  if (isFirst && /^\d+ rounds?\b/.test(line))
    return cutNumber(line, /^()(\d+)( rounds?)/, counted('rounds'));
  if (isFirst && /^\d+ min\b/.test(line)) return cutNumber(line, /^()(\d+)( min)/, counted('min'));
  if (isFirst && /^\d+ × \d+m\b/.test(line))
    return cutNumber(line, /^()(\d+)( × )/, counted('reps'));
  if (/warm-up|heavier each/i.test(line)) return { text: line, was: '' };
  const reps = cutNumber(line, /( · )(\d+)( × )/, unnamed);
  const sets = cutNumber(reps.text, /( · )(\d+)( sets\b)/, unnamed);
  return { text: sets.text, was: reps.was || sets.was };
}

/** The written lines of a block, and its title, which can hold the minutes too. Null when nothing changes. */
function cutLines(title, lines) {
  if (!lines || !lines.length || lines.some(line => /ramp to|adding weight/i.test(line)))
    return null;
  const stations = /× (\d+)\. .* (\d+) times through/.exec(lines[0]);
  if (stations) return cutStations(title, lines, stations);
  const clock = /^(30 s on, 30 s off × |As many (?:rounds|reps) as possible in )(\d+)\b/.exec(
    lines[0],
  );
  if (clock) return cutClock(title, lines, clock);
  const cut = lines.map((line, i) => cutLine(line, i === 0));
  return { title, lines: cut.map(line => line.text), was: cut.find(line => line.was)?.was || '' };
}

/**
 * One block, about a third shorter, with `cut` as its label ("Was 6 rounds"). The same block when there is nothing to take
 * out: warm-ups, flows, tests, and sets that climb to a top set.
 */
export function lighterBlock(block) {
  if (staysWhole(block)) return block;
  const labels = [];
  const shorter = { ...block };
  /** Replaces one field with its shorter wording. */
  const change = (field, cut) => {
    shorter[field] = cut.text;
    labels.push(cut.was);
  };
  if (/^\d+$/.test(block.sets || '')) change('sets', cutSets(block.sets));
  if (block.rounds) change('rounds', cutRounds(String(block.rounds)));
  if (block.distance_or_time)
    change('distance_or_time', cutDistance(String(block.distance_or_time)));
  const written = cutLines(String(block.title || ''), block.lines);
  if (written) {
    shorter.title = written.title;
    shorter.lines = written.lines;
    labels.push(written.was);
  }
  const label = labels.find(Boolean);
  return label ? { ...shorter, cut: label } : block;
}
