// 36. The structure of the code and the documents about it: what docs/ARCHITECTURE.md promises, and that every file a document
// names is there. (That a layer never imports from the ones above it is an ESLint rule.)
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import { importsOf, modulesInOrder } from './app-scripts.js';

const root = path.resolve(import.meta.dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const modules = modulesInOrder(root, 'js/app.js');

describe('the modules', () => {
  const statements = modules.flatMap(({ file, ast }) => ast.body.map(node => ({ file, node })));

  test('every file in js/ is used', () => {
    const files = fs
      .readdirSync(path.join(root, 'js'), { recursive: true })
      .filter(file => file.endsWith('.js'))
      .map(file => `js/${file}`);
    const used = [...modules.map(({ file }) => file), 'js/gate.js'];
    expect(files.sort()).toEqual(used.sort());
  });

  test('an exported name exists once in the whole app', () => {
    const files = {};
    for (const { file, node } of statements) {
      if (node.type !== 'ExportNamedDeclaration' || !node.declaration) continue;
      for (const { id } of node.declaration.declarations ?? [node.declaration])
        (files[id.name] ??= []).push(file);
    }
    expect(Object.entries(files).filter(([, places]) => places.length > 1)).toEqual([]);
  });

  test('imports keep the name, and exports have one', () => {
    const wrong = statements.filter(({ node }) => {
      if (node.type === 'ImportDeclaration')
        return node.specifiers.some(
          ({ type, imported, local }) => type !== 'ImportSpecifier' || imported.name !== local.name,
        );
      return ['ExportDefaultDeclaration', 'ExportAllDeclaration'].includes(node.type);
    });
    expect(wrong.map(({ file, node }) => `${file}: ${node.type}`)).toEqual([]);
  });

  test('no two files import each other, directly or in a circle', () => {
    const done = new Set();
    for (const { file, ast } of modules) {
      const early = importsOf(file, ast).filter(imported => !done.has(imported));
      expect(early, `${file} is part of a circle`).toEqual([]);
      done.add(file);
    }
  });
});

test('the app and its offline copy have the same version', () => {
  const [, app] = read('js/config.js').match(/APP_VERSION = '([\d.]+)'/);
  const [, offline] = read('sw.js').match(/VERSION = 'fmf-v([\d.]+)'/);
  expect(offline).toBe(app);
  expect(read('js/screens/more/release-notes.js')).toContain(`version: '${app}'`);
  expect(read('CHANGELOG.md')).toContain(`## v${app} `);
});

describe('the documents name files that exist', () => {
  const DOCUMENTS = [
    'README.md',
    'CONTRIBUTING.md',
    'DESIGN.md',
    'tests/README.md',
    'plans/hypertrophy-cycle/HANDOFF.md',
    'docs/ARCHITECTURE.md',
    'docs/CODEBASE-MAP.md',
    'docs/decisions/0001-native-modules-without-a-build.md',
  ];
  const IN_THIS_REPOSITORY = /^(js|tests|tools|docs|welcome|plans|vendor|book|manuals|icons)\//;
  const MADE_BY_A_COMMAND = /^docs\/api\//;

  test.each(DOCUMENTS)('%s', document => {
    const text = read(document);
    const named = [...text.matchAll(/`([\w./-]+)(?::\d+)?`|\[(\w[\w./-]*):\d+\]/g)]
      .map(([, inCode, inBrackets]) => inCode ?? inBrackets)
      .filter(file => IN_THIS_REPOSITORY.test(file) && !MADE_BY_A_COMMAND.test(file));
    const linked = [...text.matchAll(/\]\((?!https?:|#)([^)#]+)/g)].map(([, link]) =>
      path.posix.join(path.posix.dirname(document), link),
    );
    const missing = [...named, ...linked].filter(file => !fs.existsSync(path.join(root, file)));
    expect(missing).toEqual([]);
  });

  test('the line numbers in the codebase map are inside the file', () => {
    for (const [, file, line] of read('docs/CODEBASE-MAP.md').matchAll(/([\w./-]+\.js):(\d+)/g))
      expect(+line, file).toBeLessThanOrEqual(read(file).split('\n').length);
  });
});
