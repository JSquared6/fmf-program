import { crashCard } from './crash-card.js';
import { Awake } from '../device/wake-lock.js';
import { own } from '../lib/objects.js';
import { SESS, trackOf } from '../program/sessions.js';
import { TESTS } from '../program/standards.js';
import { stopClockTicks } from '../screens/combine/combine-clock.js';
import { viewCombine, wireCombine } from '../screens/combine/combine.js';
import { viewExercises, wireExercises } from '../screens/more/exercise-guide.js';
import { MORE_SECTIONS, viewMore, wireMore } from '../screens/more/more.js';
import {
  viewFlows,
  viewGlossary,
  viewInfo,
  wireFlows,
  wireGlossary,
  wireInfo,
} from '../screens/more/reference.js';
import { LIBS, viewLib, wireLibrary } from '../screens/more/workout-library.js';
import { viewMy, wireMyWorkouts } from '../screens/my-workouts/my-workouts.js';
import { viewBody, wireBody } from '../screens/progress/body.js';
import { viewTests, wireProgress } from '../screens/progress/progress.js';
import { stopElapsedClock, viewSession, wireSession } from '../screens/session/session.js';
import { viewSettings, wireSettingsScreens } from '../screens/settings/settings.js';
import { firstTip, setTipDue, tipDue } from '../screens/shared/install.js';
import { viewMap, wireMap } from '../screens/train/program-map.js';
import { viewTrain, wireTrain } from '../screens/train/train.js';
import { maybeTour } from '../screens/welcome/tour.js';
import { viewGuide, viewWelcome, wireGuide, wireWelcome } from '../screens/welcome/welcome.js';
import { DASH_IDS } from '../store/defaults.js';
import { METRIC } from '../training/progress-data.js';
import { routineById } from '../training/routines.js';
import { afterScreen, beforeScreen, registerScreens } from '../ui/router.js';

/* Every screen in the app. To add one: write its view (and wire) function in js/screens/, then add a line here.
   name      what the ← button and the page title call it
   tab       which tab lights up
   view      returns the screen's HTML, from the parts of the address after its name (#lib/gut/0/2 → view('gut', '0', '2'))
   wire      adds the event listeners once that HTML is on the page
   isValid   says no to an address that leads nowhere; Train opens instead. Left out: any address is fine
   nameFor   a more exact name for the ← button, or nothing for `name` */
const isPlain = args => !args[0];

const isIndex = text => /^\d+$/.test(text);

/** #lib/<library>, #lib/<library>/<group> or #lib/<library>/<group>/<workout> */
function isLibraryPage([library, groupIndex, itemIndex]) {
  if (!own(LIBS, library)) return false;
  if (groupIndex == null) return true;
  const group = isIndex(groupIndex) && LIBS[library].data().groups[+groupIndex];
  return !!group && (itemIndex == null || (isIndex(itemIndex) && !!group.items[+itemIndex]));
}

const PROGRESS_PAGES = {
  edit: 'Edit Progress',
  insights: 'Insights',
  tests: 'Tests',
  prs: 'Lift PRs',
  runs: 'Runs and Rucks',
};

/** #progress, #progress/chart/<metric>, #progress/test/<test> or one of PROGRESS_PAGES */
function isProgressPage(args) {
  const [page, id] = args;
  if (!page) return true;
  if (page === 'chart') return DASH_IDS.includes(id) && args.length === 2;
  if (page === 'test') return own(TESTS, id) && args.length === 2;
  return own(PROGRESS_PAGES, page) && args.length === 1;
}

function progressPageName([page, id]) {
  if (page === 'chart' && own(METRIC, id)) return METRIC[id].label;
  if (page === 'test' && own(TESTS, id)) return TESTS[id].label;
  return own(PROGRESS_PAGES, page) && PROGRESS_PAGES[page];
}

/** #my, #my/edit/new, #my/edit/<id> or #my/run/<id> */
function isMyWorkoutsPage([page, id]) {
  if (!page) return true;
  if (page === 'edit') return id === 'new' || !!routineById(id);
  return page === 'run' && !!routineById(id);
}

const INFO_PAGES = {
  tests: 'Tests',
  nutrition: 'Nutrition',
  subs: 'Equipment Substitutions',
  new: "What's New",
};

const progressScreen = {
  name: 'Progress',
  tab: 'progress',
  view: viewTests,
  wire: wireProgress,
  isValid: isProgressPage,
  nameFor: progressPageName,
};

/** @type {Record<string, Screen>} */
const SCREENS = {
  train: {
    name: 'Train',
    tab: 'train',
    view: viewTrain,
    wire: wireTrain,
    isValid: ([track]) => !track || !!trackOf(track),
  },
  map: {
    name: 'Program map',
    tab: 'train',
    view: viewMap,
    wire: wireMap,
    isValid: ([track]) => !track || !!trackOf(track),
  },
  s: {
    name: 'Session',
    tab: 'train',
    view: viewSession,
    wire: wireSession,
    isValid: ([id]) => own(SESS, id),
    nameFor: ([id]) => own(SESS, id) && SESS[id].day.session,
  },
  welcome: {
    name: 'Welcome',
    tab: 'train',
    view: viewWelcome,
    wire: wireWelcome,
    isValid: ([page]) => !page || /^[01]$/.test(page),
  },
  progress: progressScreen,
  tests: progressScreen, // the screen's address before v1.8.0
  body: { name: 'Body', tab: 'progress', view: viewBody, wire: wireBody, isValid: isPlain },
  combine: { name: 'Phantoms Combine', tab: 'progress', view: viewCombine, wire: wireCombine },
  more: {
    name: 'More',
    tab: 'more',
    view: viewMore,
    wire: wireMore,
    isValid: ([section]) => !section || own(MORE_SECTIONS, section),
    nameFor: ([section]) => own(MORE_SECTIONS, section) && MORE_SECTIONS[section].title,
  },
  lib: {
    name: 'Library',
    tab: 'more',
    view: viewLib,
    wire: wireLibrary,
    isValid: isLibraryPage,
    nameFor: ([library]) => own(LIBS, library) && LIBS[library].name,
  },
  my: {
    name: 'My Workouts',
    tab: 'more',
    view: viewMy,
    wire: wireMyWorkouts,
    isValid: isMyWorkoutsPage,
  },
  settings: {
    name: 'Settings',
    tab: 'more',
    view: viewSettings,
    wire: wireSettingsScreens,
    isValid: ([page]) => !page || page === 'profile',
    nameFor: ([page]) => page === 'profile' && 'Your Profile',
  },
  guide: {
    name: 'How the program works',
    tab: 'more',
    view: viewGuide,
    wire: wireGuide,
    isValid: ([page]) => !page || /^[0-4]$/.test(page),
  },
  ex: { name: 'Exercise Guide', tab: 'more', view: viewExercises, wire: wireExercises },
  flows: { name: 'Mobility Flows', tab: 'more', view: viewFlows, wire: wireFlows },
  glossary: { name: 'Glossary', tab: 'more', view: viewGlossary, wire: wireGlossary },
  info: {
    name: 'Reference',
    tab: 'more',
    view: viewInfo,
    wire: wireInfo,
    isValid: ([page]) => page === undefined || own(INFO_PAGES, page),
    nameFor: ([page]) => (own(INFO_PAGES, page) ? INFO_PAGES[page] : INFO_PAGES.tests),
  },
};

const TIP_DELAY_MS = 60; // after the screen has settled

/** Hands the router its screens, and stops what one screen leaves running when the next one opens. */
export function setUpScreens() {
  registerScreens(SCREENS, crashCard);
  beforeScreen(({ name, args }) => {
    if (name !== 's' && !(name === 'my' && args[0] === 'run')) Awake.off('page');
    if (name !== 'combine') {
      Awake.off('combine');
      stopClockTicks();
    }
    stopElapsedClock();
  });
  afterScreen(({ name }) => {
    if (tipDue && name !== 'welcome') {
      setTipDue(false);
      setTimeout(firstTip, TIP_DELAY_MS);
    }
    try {
      maybeTour();
    } catch (e) {} // tips are extra: the screen works without them
  });
}
