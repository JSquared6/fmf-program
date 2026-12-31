import { esc } from '../../lib/dom.js';
import { blockExName } from '../../program/sessions.js';
import { cfgSummary } from '../../program/timer-config.js';
import { timerBtn } from '../../timers/clock.js';
import { blockTests, isCombineBlk } from '../../training/block-tests.js';
import { effort, effortKind, noRpe, plainMax } from '../../training/effort.js';
import { annotate, liftOf } from '../../training/loads.js';
import { lineEx } from '../../training/logging-kinds.js';
import { HARD_RUN } from '../../training/readiness.js';
import { bodyweight } from '../../training/results.js';
import { blockTimer } from '../../training/timer-text.js';
import { flowLink, linkNames } from '../shared/links.js';
import { askForm } from './ask-numbers.js';
import { blockKey, blockSummary, restText } from './block-names.js';
import { exItem, lineItem, lineRounds } from './exercise-item.js';
import { testBox, testLine } from './test-boxes.js';

/** True when the block's exercises are done in turns. */
const isPaired = block => block.type === 'superset' || block.type === 'circuit';

/** A written line with the user's numbers in it and its exercises as links. */
const richText = (text, ctx) => linkNames(annotate(text, ctx));

/** The block's note, if it has one. */
const noteLine = (block, ctx) =>
  block.note ? `<div class="ex-sub">${richText(block.note, ctx)}</div>` : '';

/** The block's name. A flow, or a block that is one exercise, is a link as a whole; other titles have links inside. */
function titleHTML(block) {
  const title = plainMax(noRpe(block.title));
  const isOneLink = block.type === 'exercise' || /Flow|Routine/.test(block.title);
  return isOneLink ? flowLink(title) : linkNames(esc(title));
}

/** The part of a block that always shows: its ✓, name and summary. A tap on it opens or folds the rest. */
function blockHead(block, key, index) {
  const { id = '', type, exercises } = block;
  const summary = blockSummary(block);
  // supersets are named for the muscles they hit, so two can share a name: the folded row names the exercises too
  const names =
    type !== 'exercise' && exercises ? exercises.map(({ name }) => name).join(' + ') : '';
  return `<div class="blk-h" data-open="${index}"><button class="blk-tick" data-bd="${key}" aria-label="Block ${esc(id || key)} done" aria-pressed="false">✓</button><span class="blk-id">${esc(id)}</span><div class="blk-t"><h3>${titleHTML(block)}</h3>${summary ? `<span class="blk-pr muted">${esc(summary)}</span>` : ''}${names ? `<span class="blk-ex muted">${esc(names)}</span>` : ''}</div></div>`;
}

/** The button for the block's own timer. The Combine has its own clock, and tests count down one by one. */
function timerLine(block) {
  const timer = blockTimer(block);
  const hasTests = (block.exercises || []).some(exercise => exercise.test);
  if (!timer || isCombineBlk(block) || hasTests) return '';
  return `<div class="blk-timer">${timerBtn(timer, noRpe(block.title))}<span class="muted">${esc(cfgSummary(timer))}</span></div>`;
}

/** Which words describe a block's effort, see effort(). */
function effortStyle(block) {
  const { type, title, reps, load } = block;
  if (type === 'run') return 'pace';
  if (type === 'exercise') return effortKind({ name: blockExName(block), reps, load });
  if (/^(?:Builder|Superset)|\(Ramp\)/.test(title)) return 'reps';
  return effortKind({ name: title });
}

/** The small labels at the top of an open block: rounds, sets, rest, effort. */
function labelsLine(block) {
  const { type, rounds, sets, rest, cut, rpe } = block;
  const labels = [];
  if (isPaired(block))
    labels.push(`${type === 'superset' ? 'Superset' : 'Circuit'} · ${rounds} rounds`);
  if (sets) labels.push(`${sets} sets`);
  if (rest) labels.push(restText(rest));
  if (cut) labels.push(cut);
  if (rpe && type !== 'superset') labels.push(effort(rpe, effortStyle(block)));
  if (!labels.length) return '';
  return `<div class="meta">${labels.map(label => `<span class="pill">${esc(label)}</span>`).join('')}</div>`;
}

/** A block that is one exercise. */
function oneExercise(sid, block, ctx) {
  ctx.lift = liftOf(block.title);
  const exercise = { name: blockExName(block), reps: block.reps, rpe: '', load: block.load };
  return exItem(sid, block.id || '', exercise, block.sets, ctx, block.rest) + noteLine(block, ctx);
}

/** A superset or a circuit. The rest comes after its last exercise; tests have one set and their own rest. */
function pairedExercises(sid, block, ctx) {
  const items = block.exercises.map((exercise, i) => {
    const isLast = i === block.exercises.length - 1;
    const rest = exercise.test ? exercise.rest : isLast && block.rest;
    const rounds = exercise.test ? 1 : block.rounds;
    return exItem(sid, `${block.id || ''}:${i}`, exercise, rounds, ctx, rest);
  });
  return items.join('') + noteLine(block, ctx);
}

/** A run: what is written about it, as a list. */
function runDetails(block, ctx) {
  const rows = [
    ['Distance / time', block.distance_or_time],
    ['Pace', block.pace],
    ['Zone', block.zone],
    ['Indoors', block.indoors],
    ['Note', block.note],
  ].filter(([, text]) => text);
  const items = rows.map(([name, text]) => `<li><b>${name}:</b> ${richText(text, ctx)}</li>`);
  return `<ul class="lines">${items.join('')}</ul>`;
}

/** Asks for the bodyweight when a sentence needs it ("25% of bodyweight for curls"), since no exercise below does. */
function bodyweightQuestion(block, ctx) {
  const isNeeded = block.lines.some(
    line => !lineEx(line) && /\d% (?:of )?(?:your )?(?:BW|bodyweight)\b/.test(line),
  );
  if (!isNeeded || bodyweight() || ctx.asked.has('bw')) return '';
  ctx.asked.add('bw');
  ctx.askedAny.add('bw');
  return askForm('bw');
}

/** The written lines of a block: the ones that are an exercise get sets, below the ones that are text. */
function writtenLines(sid, block, ctx) {
  const hasTestBox = blockTests(block).length > 0;
  const rounds = lineRounds(block);
  let texts = '';
  let items = '';
  block.lines.forEach((written, i) => {
    const line = hasTestBox ? testLine(written) : written;
    if (hasTestBox && !line) return;
    const item = lineItem(sid, `${block.id || ''}:L${i}`, line, ctx, rounds);
    if (item) items += item;
    else texts += `<li>${richText(line, ctx)}</li>`;
  });
  if (!texts) return items;
  return `<ul class="lines">${texts}</ul>${bodyweightQuestion(block, ctx)}${items}`;
}

/** What a block holds, by its type in the program. */
function blockContent(sid, block, ctx) {
  if (block.type === 'exercise') return oneExercise(sid, block, ctx);
  if (block.exercises) return pairedExercises(sid, block, ctx);
  return block.type === 'run' ? runDetails(block, ctx) : '';
}

/**
 * One block of a workout, folded: progress-strip.js opens the current one.
 * @param {string} sid the session
 * @param {object} block as the program has it
 * @param {import('../../training/loads.js').LoadContext} ctx see sessCtx()
 * @param {number} index its place in the session
 */
export function blockHTML(sid, block, ctx, index) {
  const key = blockKey(block, index);
  ctx.asked = new Set();
  // sets that go round and round between exercises: next-set.js follows the rounds, not the exercises
  const isRoundRobin = isPaired(block) || /^Circuit\b/.test(block.title || '');
  const isSkippedSick = ctx.sick && HARD_RUN.test(block.title) && block.type !== 'warm_up';
  const head = `<section class="blk fold-blk" data-bi="${index}" data-bk="${key}"${isRoundRobin ? ' data-rr="1"' : ''}>${blockHead(block, key, index)}`;
  const parts = [
    timerLine(block),
    isSkippedSick ? '<p class="hint m0">Sick today: skip this one.</p>' : '',
    labelsLine(block),
    blockContent(sid, block, ctx),
    block.lines?.length ? writtenLines(sid, block, ctx) : '',
    ...blockTests(block).map(test => testBox(sid, test)),
  ];
  return `${head}<div class="blk-body">${parts.join('')}</div></section>`;
}
