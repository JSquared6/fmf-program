// Checks that the app still does exactly what an earlier version did. Run it after a change that should not be visible:
//
//   npm run compare              compares the working copy with the main branch
//   npm run compare -- v1.34.0   compares it with any commit, branch or tag from v1.33.0 on
//
// It runs record-behavior.mjs on both versions (about two minutes) and shows the first steps that differ. A difference is
// either a mistake or something you meant to change: look at the step, and run record-behavior.mjs with DUMP=<step> to see it.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const JOBS = ['empty', 'full', 'kgWomen', 'tap1', 'tap2', 'tap3', 'tap4'];
const DIFFERENCES_SHOWN = 5;
const root = path.resolve(import.meta.dirname, '../..');
const other = process.argv[2] || 'main';
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'fmf-compare-'));

/** Runs one recording and gives its lines. */
function record(app, job, name) {
  const out = path.join(work, `${name}-${job}.txt`);
  const env = { ...process.env, FMF_APP: app, ONLY: job };
  return new Promise((resolve, reject) => {
    const run = spawn('node', [path.join(import.meta.dirname, 'record-behavior.mjs'), out], {
      env,
    });
    let problem = '';
    run.stderr.on('data', text => (problem += text));
    run.on('close', code =>
      code ? reject(new Error(problem)) : resolve(fs.readFileSync(out, 'utf8').split('\n')),
    );
  });
}

/** Does the jobs with as many at once as the computer has processors. */
async function inParallel(jobs, doJob) {
  const queue = [...jobs];
  const worker = async () => {
    while (queue.length) await doJob(queue.shift());
  };
  await Promise.all(Array.from({ length: os.availableParallelism() }, worker));
}

const before = path.join(work, 'app');
fs.mkdirSync(before);
execFileSync('sh', ['-c', `git -C "${root}" archive "${other}" | tar -x -C "${before}"`]);

const results = {};
await inParallel(
  JOBS.flatMap(job => [
    [job, 'before', before],
    [job, 'now', root],
  ]),
  async ([job, name, app]) => {
    (results[job] ??= {})[name] = await record(app, job, name);
  },
);

let different = 0;
for (const job of JOBS) {
  const { before: old, now } = results[job];
  const changed = now.filter((line, i) => line !== old[i]);
  different += changed.length;
  console.log(changed.length ? `${job}: ${changed.length} steps differ` : `${job}: the same`);
  changed.slice(0, DIFFERENCES_SHOWN).forEach(line => console.log('  ' + line));
}
fs.rmSync(work, { recursive: true });
process.exitCode = different ? 1 : 0;
