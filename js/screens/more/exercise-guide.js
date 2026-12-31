import { $, $$, esc } from '../../lib/dom.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
/* #ex: every movement of the book, with a search box and filters. */

/** What the list shows. The muscle group and equipment are remembered in settings.ui, the search only for this visit. */
const filter = { q: '', mus: '', eq: '' };
let isFilterLoaded = false;

/** The filter buttons: their name for screen readers, and the choices. */
const FILTERS = {
  mus: {
    label: 'Muscle group',
    choices: [
      'Legs',
      'Chest',
      'Back',
      'Shoulders',
      'Arms',
      'Trunk',
      'Conditioning',
      'Running',
      'Mobility',
    ],
  },
  eq: {
    label: 'Equipment',
    choices: ['Barbell', 'Kettlebell', 'Dumbbell', 'Sandbag', 'Cable', 'Pull-Up Bar', 'Bodyweight'],
  },
};

const SHORTEST_GUIDE = 40; // letters: less than that is a heading, not a movement
const NOT_A_MOVEMENT = /^(how to|the rules|what|why|when|which|sets|rest|progress)/i;

/** The book's movements, each name once. */
function movements() {
  const seen = new Set();
  return TY.exercises
    .map((exercise, index) => ({ ...exercise, index }))
    .filter(({ title, md: text }) => {
      const name = title.toLowerCase();
      if (seen.has(name) || text.length < SHORTEST_GUIDE || NOT_A_MOVEMENT.test(title))
        return false;
      seen.add(name);
      return true;
    });
}

/** The buttons of one filter: the muscles or the equipment. */
const filterChips = key =>
  `<div class="chips" role="group" aria-label="${FILTERS[key].label}">${FILTERS[key].choices
    .map(
      choice =>
        `<button class="chip" data-f="${key}" data-v="${choice}" aria-pressed="${filter[key] === choice}">${choice}</button>`,
    )
    .join('')}</div>`;

/** One movement in the list. Its data attributes hold what the search and the filters look at. */
function movementRow({ index, title, mus: muscles = [], eq: equipment = [] }) {
  const searched = `${title} ${muscles.join(' ')} ${equipment.join(' ')}`.toLowerCase();
  const detail = [muscles.join(', '), equipment.join(', ')].filter(Boolean).join(' · ');
  return `<button class="li" data-ex="${index}" data-k="${esc(searched)}" data-mus="${esc(muscles.join('|'))}" data-eq="${esc(equipment.join('|'))}"><div class="t"><b>${esc(title)}</b><span>${esc(detail || 'How to do it')}</span></div><span class="chev">›</span></button>`;
}

/** #ex: every movement, with a search box. */
export function viewExercises() {
  if (!isFilterLoaded) {
    isFilterLoaded = true;
    filter.mus = state.settings.ui.mus || '';
    filter.eq = state.settings.ui.eq || '';
  }
  const items = movements();
  return `<button class="back" data-back="#more/learn">← Learn the Movements</button><div class="cyc-head"><h2>Exercise Guide</h2><p>${items.length} movements from the book. Tap one for how to do it.</p></div>
    <input type="search" class="search mt10" id="exQ" placeholder="Search exercises" value="${esc(filter.q)}" autocomplete="off">
    <div class="eyebrow m0 mt4 mb6">Muscle group</div>${filterChips('mus')}
    <div class="eyebrow m0 mt10 mb6">Equipment</div>${filterChips('eq')}
    <p class="muted fs13 m0 mt10 mb6" id="exCount"></p>
    <div class="list" id="exList">${items.map(movementRow).join('')}</div>
    <p class="empty" id="exNone" hidden>No exercise matches. Clear a filter.</p>
    <a class="li mt14" href="#info/subs"><div class="t"><b>Equipment Substitutions</b><span>Missing a hex bar, cables, kettlebells, a sandbag, or a vest?</span></div><span class="chev">›</span></a>`;
}

/** Shows only the movements that fit the search and both filters. */
function applyFilter() {
  const words = filter.q.toLowerCase().trim();
  /** True when the row has the picked tag, or when nothing is picked. */
  const hasTag = (row, key) => !filter[key] || row.dataset[key].split('|').includes(filter[key]);
  let count = 0;
  $$('#exList .li').forEach(row => {
    const isMatch = row.dataset.k.includes(words) && hasTag(row, 'mus') && hasTag(row, 'eq');
    row.hidden = !isMatch;
    if (isMatch) count++;
  });
  $('#exCount').textContent = `${count} shown`;
  $('#exNone').hidden = count > 0;
}

/** A tap on a filter turns it on, or off when it was on. */
function toggleFilter({ f: key, v: choice }) {
  filter[key] = filter[key] === choice ? '' : choice;
  state.settings.ui[key] = filter[key];
  save();
  $$(`.chip[data-f="${key}"]`).forEach(chip =>
    chip.setAttribute('aria-pressed', filter[key] === chip.dataset.v),
  );
  applyFilter();
}

/** Makes the search of #ex work. */
export function wireExercises() {
  applyFilter();
  $('#exQ').addEventListener('input', ({ target }) => {
    filter.q = target.value;
    applyFilter();
  });
  $('#view').addEventListener('click', event => {
    const chip = event.target.closest('.chip');
    if (chip) toggleFilter(chip.dataset);
  });
}
