# Architecture

How the app is put together, and the rules that keep it that way. For a tour of what is where, read [CODEBASE-MAP.md](CODEBASE-MAP.md). For how to make a change, read [CONTRIBUTING.md](../CONTRIBUTING.md).

## In one minute

- The app is a website that installs on a phone and then works without a signal. Everything a user logs stays on the phone. There is no server.
- It is plain HTML, CSS and JavaScript modules. **There is no build step**: the files in this repository are the files the phone runs. Node and npm are only for checking the code ([why](decisions/0001-native-modules-without-a-build.md)).
- `data.js` holds the whole training program, made from the book by a script outside this repository. `js/program/` changes it at start-up for what the app does differently.
- One object, `state`, holds everything the user did. Screens read it, change it, call `save()`, and draw themselves again.
- Each screen is a function that returns HTML, and a function that adds the listeners.

## The layers

`js/` has one folder per layer. **A file may import from its own layer and from the ones below it, never from above.** `npm run lint` checks this, so the lowest layers can be read and tested without knowing the rest.

```mermaid
flowchart TD
  app["app: start-up, the list of screens, updates"] --> screens
  screens["screens: what the user sees, one folder per area"] --> timers
  timers["timers: the rest timer and the workout timer"] --> ui
  ui["ui: router, sheet, number boxes, text to HTML"] --> device
  device["device: sound, vibration, keep the screen on"] --> training
  training["training: rules. Loads, records, calories, standards"] --> storage
  storage["storage: load, check, merge and save"] --> program
  program["program: the training program, ready to use"] --> store
  store["store: the state, its defaults, units"] --> lib
  lib["lib: dates, numbers, small HTML helpers"] --> config["config.js: versions and addresses"]
```

When two layers need each other, the upper one hands the lower one a function. Example: `js/ui/router.js` knows no screens. `js/app/screens.js` gives it the list with `registerScreens()`, and says what to stop between screens with `beforeScreen()`.

Two parts stand outside the layers because they run on their own:

- `js/gate.js` runs before everything else and decides whether a visitor sees the welcome page first.
- `sw.js` is the service worker. It saves the app's files on the phone.

`welcome/` is a separate page with its own code. It loads nothing from `js/`, so it opens fast. What it shows from the program is copied into `welcome/js/program-copy.js`, and a test compares the copy with the app.

## From a tap to storage

```mermaid
sequenceDiagram
  participant User
  participant Screen as screens/session
  participant State as store/state
  participant Save as storage/save
  participant DB as IndexedDB + localStorage
  User->>Screen: taps ✓ on a set
  Screen->>State: changes state.logs (storeSet)
  Screen->>Save: save()
  Note over Save: waits a moment, so ten taps make one save
  Save->>Save: stamp() marks what changed, and when
  Save->>DB: writes meta and the months that changed (flush)
  Screen->>Screen: updates the block and the big button
```

1. `state` in `js/store/state.js` is the only copy the app works with. `js/store/defaults.js` lists every part of it, with what each means.
2. After any change, call `save()` from `js/storage/save.js`. It waits a moment and then calls `flush()`. Finishing a workout, hiding the app and closing it call `flush()` right away.
3. `flush()` does nothing until the saved data has been read. **Never remove that check**: without it, a slow start could write an empty state over years of training.
4. The state is stored as one `meta` record plus one record per month (`js/storage/months.js`), so a save stays quick. The database keeps everything. `localStorage` keeps a spare copy of `meta` and the last two months.

## From storage to the screen

At start-up `js/app/start.js` prepares the program, reads the saved data and draws the first screen. Everything that comes from outside goes through `hydrate()` in `js/storage/hydrate.js`: the phone's storage, a backup file, another tab. It brings old layouts up to date (`js/storage/migrations.js`) and replaces anything damaged with its default. The rest of the code can therefore trust `state`.

## From the book to today's workout

`prepareProgram()` in `js/program/prepare.js` turns `data.js` into the program. The steps run in a fixed order, and each one is a file that can be read as a table:

1. `js/program/book.js` corrects words.
2. `js/program/flows/` adds the mobility flows.
3. `js/program/hypertrophy/` and `js/program/deadlift.js` replace training days. A replaced day keeps its old version as `was`, so a workout logged last year still shows what was done.
4. `js/program/movement-pages.js` adds how-to pages the book doesn't have yet.
5. `js/program/sessions.js` builds the list of sessions, `SESS`, with ids like `c1-0-2` (Cycle 1, first week, third day). **Ids are saved in people's logs, so they never change.**

The program's rules are text, such as "80% of 1RM". `js/training/loads.js` finds those rules and works out the user's own number. `js/training/logging-kinds.js` decides which boxes a set gets. `js/training/timer-text.js` finds the timer in a block's words.

## Rules worth knowing before you change something

| Rule | Why |
|---|---|
| Weights are stored in pounds and lengths in inches. Convert only with `js/store/units.js` | A converted number that is saved again drifts |
| The names of saved fields never change (`w`, `r`, `t`, `ok`, `_date`, …). A new layout needs a higher `SCHEMA_VERSION` and a step in `js/storage/migrations.js` | Old backups must still open |
| Go to a screen only with `go()` or a plain `#link` | Back always returns to the screen before |
| Text the user typed goes through `esc()` before it is put in HTML | Someone else's backup file must not be able to run code |
| No inline styles or scripts, in HTML or in template strings | The Content-Security-Policy blocks them, see [DESIGN.md](../DESIGN.md) |
| An exported name exists once in all of `js/`, and imports keep it | You can search for a name and find it. The test harness relies on it too |
| Functions newer than iOS 14 are off limits, such as `.at()` and `.findLast()` | Older iPhones run the app |
| Only caches and storage keys that start with `fmf-` are ours | Another app is served from the same address |

`npm run check` tests most of these.
