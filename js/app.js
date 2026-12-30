/* The app's entry point: index.html loads this file, and it loads the rest.
   Most files are loaded by the ones that use them. The files listed here listen for taps and phone events that can come from
   any screen, so nothing else would load them. js/app/start.js comes last: it reads the saved data and shows the first screen. */
import './storage/save.js';
import './device/sound.js';
import './timers/rest-timer.js';
import './timers/timer-sheet.js';
import './screens/more/book.js';
import './screens/shared/record-banner.js';
import './ui/sheet.js';
import './screens/shared/how-to.js';
import './ui/number-entry.js';
import './screens/session/test-boxes.js';
import './screens/combine/combine-clock.js';
import './screens/more/manuals.js';
import './screens/my-workouts/exercise-picker.js';
import './screens/shared/install.js';
import './app/updates.js';
import './app/save-warning.js';
import './screens/welcome/tour.js';
import './screens/quick-log.js';
import './ui/router.js';
import './app/crash-card.js';
import './app/other-tabs.js';
import './app/start.js';
