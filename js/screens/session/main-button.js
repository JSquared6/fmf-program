import { Haptic, Sfx } from '../../device/sound.js';
import { $ } from '../../lib/dom.js';
import { save } from '../../storage/save.js';
import { state } from '../../store/state.js';
import { Rest } from '../../timers/rest-timer.js';
import { sessMark } from '../../training/workout-state.js';
import { go } from '../../ui/router.js';
import { atBlk, blockSections, blockStates, curBlk } from './block-states.js';
import { finishEarly, finishSession, nothingLogged } from './finish.js';
import { nextSet, setName } from './next-set.js';
import {
  blkHit,
  drawElapsed,
  nextAct,
  openOnly,
  refreshBlocks,
  tickBlk,
  toBlk,
} from './progress-strip.js';
import { redrawBlocks } from './redraw.js';
import { askTyped } from './typed-sets.js';

const DOUBLE_TAP_MS = 700;
let mainTapAt = 0;

/** The one big button: start the workout, go on to the next block, or finish. nextAct() decides which. */
export function mainAct(id) {
  if (Date.now() - mainTapAt < DOUBLE_TAP_MS) return; // a double tap is one tap: the button already names the next step
  mainTapAt = Date.now();
  const states = blockStates(id);
  const { act, next } = nextAct(id, states);
  const current = blockSections()[atBlk(id, states)];
  Haptic.tap();
  if (act === 'combine') go('#combine');
  // leaving a block asks about the sets typed in it, finishing asks about the whole workout
  else if (act === 'finish') askTyped(id, $('#view'), () => finishFrom(id, current));
  else if (act === 'next') {
    /** Goes to the next block that is not done. */
    const goOn = () => goToBlock(id, current, blockSections()[next]);
    if (current) askTyped(id, current, goOn);
    else goOn();
  } else openBlock(id, blockSections()[states.indexOf(false)]);
}

/** Finishes the session from the main button. The open block counts as done; with nothing logged at all, it asks first. */
function finishFrom(id, current) {
  if (nothingLogged(id)) {
    finishEarly(id);
    return;
  }
  if (current) tickBlk(id, current);
  finishSession(id);
}

/** Ticks the block they were in, and opens the next one. */
function goToBlock(id, current, next) {
  if (current) {
    tickBlk(id, current);
    if (current.querySelector('.tres')) redrawBlocks(id, current); // a result fills in numbers further down
    blkHit(current);
  }
  openBlock(id, next);
}

/** Opens a block, closes the others, and scrolls to it. */
function openBlock(id, section) {
  if (state.timer && section) {
    // a rest still running names the first set of the new block
    const next = nextSet(section);
    state.timer.label = next ? setName(next) : 'Rest';
    save();
    Rest.draw();
  }
  sessMark(id, section ? section.dataset.bk : '');
  Sfx.click();
  for (const block of blockSections()) delete block.dataset.touched;
  if (section) openOnly(section);
  refreshBlocks(id);
  drawElapsed(id);
  toBlk(section || curBlk());
}
