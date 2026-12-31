// Keeps two lists of the app's scripts in step with js/:
//   sw.js       ASSETS: every file a phone saves for offline use
//   index.html  modulepreload links: lets the browser fetch all modules at once instead of finding them one by one
//
//   npm run lists         writes both lists
//   node tools/file-lists.mjs --check   only says whether they are right (npm run check does this)
import fs from 'node:fs';
import path from 'node:path';
import { modulesInOrder } from '../tests/suites/app-scripts.js';

const root = path.resolve(import.meta.dirname, '..');
const ENTRY = 'js/app.js';
const modules = modulesInOrder(root, ENTRY)
  .map(m => m.file)
  .sort();

/** Replaces the text between two marker lines. */
function fill(file, start, end, lines) {
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  const from = text.indexOf(start) + start.length,
    to = text.indexOf(end);
  if (from < start.length || to < from) throw new Error(`${file}: the marker lines are missing`);
  return { file, text, filled: `${text.slice(0, from)}\n${lines.join('\n')}\n${text.slice(to)}` };
}

const lists = [
  fill(
    'sw.js',
    '  // app modules (npm run lists)',
    '  // end of app modules',
    modules.map(m => `  '${m}',`),
  ),
  fill(
    'index.html',
    '<!-- app modules (npm run lists) -->',
    '<!-- end of app modules -->',
    modules.map(m => `<link rel="modulepreload" href="${m}">`),
  ),
];
const wrong = lists.filter(l => l.text !== l.filled);
if (process.argv.includes('--check')) {
  if (wrong.length) {
    console.error(`Out of date: ${wrong.map(l => l.file).join(', ')}. Run: npm run lists`);
    process.exit(1);
  }
} else wrong.forEach(l => fs.writeFileSync(path.join(root, l.file), l.filled));
