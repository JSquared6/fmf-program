# 1. Native modules, without a build step or a framework

Date: 2026-12-30. Status: accepted.

## Context

Until v1.32.1 the app was 30 scripts that shared one global scope. Any file could use any name of any other file, nothing said which, and the order of the script tags mattered. The lines were long and dense, because the files are served as they are written.

The app has to stay easy to host and to pass on: GitHub Pages serves the root of this repository, phones save each file for offline use, and one person should be able to look after it.

## Decision

- Use the browser's own JavaScript modules (`import` and `export`).
- Keep the app without a build step and without a framework.
- Use npm only for tools that check the code: Prettier, ESLint, TypeScript as a checker of the JSDoc comments, TypeDoc, Vitest and Playwright.

## What else was considered

- **TypeScript with a bundler (Vite).** Better types and one small file to download. But then the code in the repository isn't the code on the phone, publishing needs a pipeline that must be kept working, and the tools need regular upgrades. The JSDoc comments give most of the type checking without that.
- **React, Svelte or Lit.** The screens redraw rarely and in large parts, so a framework would add weight and upgrades and save little.
- **Leaving the shared scripts.** No work now, but every change needs knowledge of all 30 files.

## Consequences

- What you read is what runs. A mistake on a phone points at a real line in a real file.
- About 200 small files are downloaded at the first visit instead of 30. `index.html` lists them (`modulepreload`), so the browser gets them all at once, and the service worker saves them. `npm run lists` keeps both lists right.
- The unit tests run the modules in jsdom, which can't load modules. `tests/suites/app-scripts.js` joins them into one scope first, which is why exported names must be unique.
- If the first visit ever gets too slow, a bundler can be added later without changing the code in `js/`.
