import { esc } from '../../lib/dom.js';
import { flowIndex } from '../../program/flows/flow-list.js';
import { exIndex, pickCatalog } from '../../training/exercises.js';
/* Turns the names of exercises and mobility flows into links to their how-to. js/screens/shared/how-to.js opens them. */

/** An exercise's name, as a button to its how-to when the book has one. */
export function exLink(name) {
  const index = exIndex(name);
  return index == null
    ? `<span class="n">${esc(name)}</span>`
    : `<button class="ex-link" data-ex="${index}">${esc(name)}</button>`;
}

const FLOW_NAME = '(?:Quick )?(?:Hip|Upper|Run|Deep) [Ff]low(?: \\d)?|Weekend Mobility Routine';
const IS_FLOW_NAME = new RegExp(`^(?:${FLOW_NAME})$`);
const FLOW_PARTS = /^(Quick )?(\w+) [Ff]low(?: (\d))?$/;

/**
 * The attribute that opens a flow by its name, or ''. "Hip Flow 2" opens that flow, "Quick Hip Flow 2" one round of it, and
 * "Hip Flow" on its own the list to pick from.
 */
export function flowAttr(name) {
  if (!IS_FLOW_NAME.test(name)) return '';
  const [, isQuick, kind, number] = FLOW_PARTS.exec(name) ?? [];
  if (isQuick) return `data-qflow="${kind}${number ? ` ${number}` : ''}"`;
  const index = kind
    ? flowIndex(kind, number)
    : TY.flows.findIndex(flow => flow.title.startsWith('The Weekend Routine'));
  return index < 0 ? '' : `data-flow="${index}"`;
}

/** A block's title, as a button when it names a flow. */
export function flowLink(title) {
  const name = title.match(new RegExp(FLOW_NAME))?.[0];
  const attribute = name && flowAttr(name);
  return attribute ? `<button class="ex-link" ${attribute}>${esc(title)}</button>` : esc(title);
}

const COMMON_WORDS = ['Dip', 'Stride', 'Deadlift']; // exercises, but too common as plain words to link

/** Makes a text safe to use inside a regular expression. */
const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** @type {{ indexOf: Map<string, number>, pattern: RegExp }|null} made once, from the book */
let knownNames = null;

/** Every name to look for, with the index of its exercise, and one pattern that finds them all. The longest name goes first. */
function nameIndex() {
  if (knownNames) return knownNames;
  const indexOf = new Map(Object.entries(TY.exmap).map(([name, index]) => [esc(name), index]));
  for (const { i: index, label } of pickCatalog().flatMap(part => part.items))
    if (index != null && !indexOf.has(esc(label))) indexOf.set(esc(label), index);
  COMMON_WORDS.forEach(word => indexOf.delete(word));
  const names = [...indexOf.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp);
  // (before)(name)(plural): no lookbehind, because older iPhones lack it
  const pattern = new RegExp(
    `(^|[^\\w-])(${FLOW_NAME}|${names.join('|')})((?:e?s)?)(?![\\w-])`,
    'g',
  );
  knownNames = { indexOf, pattern };
  return knownNames;
}

/** Links the names in a piece of text without tags. */
function linkText(text) {
  const { indexOf, pattern } = nameIndex();
  return text.replace(pattern, (match, before, name, plural) => {
    const isFlow = IS_FLOW_NAME.test(name);
    if (isFlow && plural) return match;
    const attribute = isFlow ? flowAttr(name) : `data-ex="${indexOf.get(name)}"`;
    if (!attribute) return match;
    // a span, not a button: a button can't wrap with the text around it
    return `${before}<span class="ex-link" role="button" tabindex="0" ${attribute}>${name}${plural}</span>`;
  });
}

const OPENS_LINK = /^<button\b|^<span class="ex-link"/i;
const CLOSES_LINK = /^<\/(?:button|span)>/i;

/**
 * Links every exercise and flow named in rendered text, written as the book does (Title Case, maybe a plural): "Then the
 * Dumbbell Complex, 3 rounds", "100 Strict Pull-Ups". Text already inside a button or link is left alone.
 */
export function linkNames(html) {
  let depth = 0; // how many buttons and links we're inside of
  /** Links the movements in a piece of text. Tags, and text inside a link or a button, stay as they are. */
  const linkPart = part => {
    if (part[0] !== '<') return depth ? part : linkText(part);
    if (OPENS_LINK.test(part)) depth++;
    else if (CLOSES_LINK.test(part)) depth = Math.max(0, depth - 1);
    return part;
  };
  return String(html)
    .split(/(<[^>]*>)/)
    .map(linkPart)
    .join('');
}
