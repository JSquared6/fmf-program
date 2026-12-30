// 7. Content Security Policy stays strict: no inline styles or scripts anywhere in the app's own files.
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { APP } from './harness.js';

const files = [
  'index.html',
  ...fs
    .readdirSync(path.join(APP, 'js'), { recursive: true })
    .filter(f => f.endsWith('.js'))
    .map(f => `js/${f}`),
];
const read = f => fs.readFileSync(path.join(APP, f), 'utf8');

test('CSP: style-src and script-src are self only', () => {
  const csp = read('index.html').match(/Content-Security-Policy" content="([^"]+)"/)[1];
  expect(csp).toMatch(/style-src 'self';/);
  expect(csp).toMatch(/script-src 'self';/);
  expect(csp).not.toMatch(/unsafe-inline|unsafe-eval/);
});

test.each(files)('%s has no inline style attributes, <style> blocks, or inline handlers', f => {
  const s = read(f);
  expect(s.match(/\sstyle\s*=\s*["'`$]/g)).toBeNull();
  expect(s.match(/setAttribute\(\s*['"]style['"]/g)).toBeNull();
  expect(s.match(/<style[\s>]/g)).toBeNull();
  expect(s.match(/\son(click|load|error|input|change|submit)\s*=\s*["']/gi)).toBeNull();
});
