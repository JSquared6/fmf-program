# FMF Program: Backup Import/Export Tests

These tests load the real, unchanged app from the repo root (`..`) into jsdom, with a fake IndexedDB, and drive the Settings import and export the way a user does. The app never loads anything from this folder, and the service worker doesn't cache it. GitHub Pages does serve these files, but they hold no secrets.

```
cd tests
npm install
npm test            # unit suites in suites/
npm run fuzz        # property and stateful fuzzing in suites/fuzz/
node suites/e2e-offline/offline.cjs
node suites/e2e-offline/harden.cjs
node suites/e2e-chaos/chaos.cjs
```

The scripts in `playwright/` expect the app served at http://localhost:8765/ (run `python3 -m http.server 8765` from the repo root).

| File | Covers |
| --- | --- |
| `1-prototype-pollution.test.js` | `__proto__` and `constructor.prototype` payloads at the top level, in the wrapper, in settings, in arrays, in records and in sets |
| `2-xss-and-urls.test.js` | XSS and `${}` payloads in every text field, id and rep count on every screen; `javascript:`, `data:`, `vbscript:`, `http:` and malformed URLs |
| `3-malformed-and-boundaries.test.js` | Empty, truncated, binary and other non-object files; wrong field types; NaN and Infinity; long strings; bad dates; files over 20 MB; the BOM |
| `4-atomic-and-preservation.test.js` | Failed imports leave data untouched, including after a reload; `QuotaExceededError`; an IndexedDB transaction aborting mid-write; newer-version backups |
| `5-roundtrip-and-migrations.test.js` | Export via download and via the share sheet, `revokeObjectURL`, UTF-8, export then import gives identical data, v1 migration, future schema |

## Expected Failures Against v1.5.1 (all fixed in v1.5.2)

11 tests fail on purpose until the matching item in `../AUDIT-2-backup-import-export-v1.5.1.md` is fixed:

| Test | Audit 2 item |
| --- | --- |
| a backup from a newer app version is refused | #3 |
| a backup from an unsupported future schema is rejected gracefully | #3 |
| replacing data keeps a recoverable copy | #2 |
| "Backup restored" is only shown once the data is safely saved | #4 |
| unknown bracket/theme settings are reset | #5 |
| test results must have a real test type | #6 |
| negative, NaN and Infinity food/body numbers are dropped | #7 |
| logged sets with Infinity / 1e308 do not become records | #7 |
| invalid and far-future dates are rejected | #8 |
| after refusing a big file, the picker is cleared | #10 |
| very long strings are capped on import | #13 |
