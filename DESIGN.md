# FMF Program: Design Rules

For anyone changing how the app looks or reads.

## 1. Size shows importance

| Tier | What | Size |
|---|---|---|
| 1. Mid-workout | Set boxes, check-offs, rest timer, stopwatch bar, Open session, Next | At least **48 px** tall, **8 px** between neighbours. Never shrink these. |
| 2. Helpful | Nudges, Train shortcuts, Log buttons, chips, toggles | Compact (36–44 px look); **48 px tap area** via the invisible `::after` hit box in `styles.css`. |
| 3. Rarely used | Book downloads, Kindle help, backup reminder, sample data, share links, "Turn off tips" | Small buttons or text links, placed low on the page; same 48 px tap area. |

## 2. Colour

Tokens live at the top of `styles.css` (dark default, plus light). Carbon and gunmetal in the dark, bone and white in the light. About 90% of any screen is black, white and grey.

| Token | Use it for | Never for |
|---|---|---|
| `--accent` (cyan / cobalt) | The main button, the next set or session, running timers, today's progress bars, chart lines | The whole-program bar on Train (grey), links, headings, icons, borders of ordinary cards, chosen filters |
| `--warn` (amber / ochre) | A new record, a warning | Decoration |
| `--ok` (olive) | A standard met | "Done": a finished set or session is grey with a tick |
| `--bad` (crimson) | Behind target, an error | Delete buttons at rest |

- Text must pass WCAG AA (4.5:1) on `--bg`, `--surface` and `--raised` in both themes. Suite 28 checks it. That is why olive, ochre and crimson are darker in the light theme.
- Colours are written only as tokens; no hex codes further down the stylesheet or in the scripts.
- Never show "done" or "PR" with colour alone. Add a tick, a label or a shape.
- 1 px `--line` borders, no shadows or gradients. Corners come from four tokens: `--r-s` 8 px (tags, icon tiles), `--r-m` 12 px (buttons, boxes, rows), `--r-l` 16 px (cards, rest timer), `--r-xl` 22 px (pop-ups). Thin progress bars keep their own small radius. Full circles are kept for block ticks and dots.
- See-through is only for what floats over a scrolling screen: header, workout strip, tab bar, rest timer, stopwatch bar (62% solid) and the pop-up sheet (90% solid), all with a 22 px blur. Cards, rows and tour tips stay solid; tips already sit on a dimmed screen. Text on a see-through bar is `--fg`, never `--muted`. It turns solid when the browser can't blur or the phone asks for less transparency or more contrast. Suite 28 checks the text against the brightest and darkest things that can sit behind it.
- A chosen filter or tab is ink on paper (`--fg` behind `--bg`), not the accent.

### Moments

Small answers to something the person just did. Too many get annoying, so the list is short:

- A set checked or a block finished: one flash on that tick (`flash()`), never on a redraw.
- A record: the amber banner (`Record`), 4 seconds, once per lift or test per workout. Later sets only get the "PR" mark on the row.
- A finished workout: this week's marks on the summary, and the day just done fills in.
- Nothing waits for a tap, and all of it is still with reduced motion on.

## 3. Type

- The phone's built-in fonts only (`system-ui`). No font files, and nothing from the internet.
- Headings and labels: condensed, bold, all caps (`--f-d`). Body: `--f-b`.
- Inputs and selects are at least **16 px**, so iPhones don't zoom in.
- Nothing in a workout is under **13 px**. On the open block, weight and reps are **28 px** and the rest timer **40 px**, so they read from the bench.
- Short messages (toasts) sit at the top, so they never cover the big button or the rest timer.
- A percentage never stands alone in a workout: show the number, or a button that asks for what is missing.
- One thing is marked as next: `.now` frames the next set and the strip says "Now: …" in words. A test is logged in its own block, never on another screen.
- Exercise pictures come from `js/program/figures/`: the figure in the text color, weights, cables and bands in the accent, benches and frames muted, a word under each pose. A new exercise needs a picture; the tests check it.
- All numbers use tabular figures (a global rule), so timers and weights don't jiggle.

## 4. Screen sizes

| Width | Layout |
|---|---|
| under 700 px | Phone: bottom tab bar, sheets slide up from the bottom |
| 700 px and up | Sessions and lists use two columns; sheets open centred; text is limited to about 75 characters per line |
| 1024 px and up | The tab bar becomes a left side menu; content centres beside it |
| 1600 / 2200 / 3000 px and up | The whole app scales up 1.15× / 1.5× / 2× for big displays and TVs, with bolder focus rings |

- Fixed bars use `env(safe-area-inset-*)`. Use `100dvh`, never `100vh`.
- Any JS that measures positions while the page is scaled must divide by `cssScale()` (`js/lib/dom.js`).

## 5. No inline styles

The Content-Security-Policy is `style-src 'self'`, so browsers ignore inline `style="…"` attributes and `<style>` blocks.

- Use a class. Small utilities (`.m0`, `.mt10`, `.fs13`, …) sit at the end of `styles.css`.
- For values computed in JS, use `data-pct` (a bar width) or `data-cols` (grid columns). `paint()` applies them safely, on render and whenever HTML is inserted.
- Setting `element.style.x = …` from JS is allowed.
- `tests/suites/7-csp-static.test.js` fails if an inline style comes back.

## 6. Words

- Plain language for someone who hasn't read the book: say what, when, how and why.
- Buttons say exactly what happens ("Save weigh-in", not "Submit").
- Errors say what went wrong and what to do.

## 7. Releases

- UI work never changes the IndexedDB version (`open('fmf-program', 1)`) or `SCHEMA_VERSION`.
- A release bumps `APP_VERSION` (`js/config.js`) and `VERSION` (`sw.js`) together, once.
- A new or renamed file goes into the `ASSETS` list in `sw.js`: `npm run lists` does that. [CONTRIBUTING.md](CONTRIBUTING.md#release-a-version) has every step of a release.
