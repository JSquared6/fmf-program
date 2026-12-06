# App Tests

Playwright scripts for the FMF Program app. Serve the app first: `cd pwa && python3 -m http.server 8765`.

- `qa.js`: first run, offline boot, full offline workout, refresh mid-workout, Combine refresh, edge cases, number pads, tap targets
- `qa2.js`: My Workouts builder: create, reorder, run, refresh, finish, history, delete
- `qa3.js`: v1 → v2 data migration, no-IndexedDB mode, kg units, PR math edge cases, bad links, iOS install tip, input font sizes, keyboard behavior, update banner, cache reset
- `qa4.js`: Fuel with optional fields (calories only, fat only, weight only, waist only)
- `t2.js <outdir> all`: screenshots plus an overflow sweep on 9 screen sizes
- `tour.js <outdir>`: the screenshot tour with sample data

Run: `node qa.js` and so on. Each prints PASS or FAIL per check.
- `monte-carlo.js <sessions> <actions> <parallel> <out.json> <seed>`: random user sessions with invariant checks after every action
- `math-fuzz.js [cases]`: randomized property tests on the app's math and data handling
- `year-sim.js`: 1- and 2-year heavy-user data, speed and storage
