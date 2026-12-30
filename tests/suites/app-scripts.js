// Reads the app's scripts for the test harness. The app is made of ES modules; the tests reach inside it by name
// (w.eval('render()')), so the modules run here as plain scripts that share one scope: imports and exports are cut out, and
// files run in the order a browser would run them. That needs every top-level name to be unique across js/, and no import to be
// renamed; tests/suites/33-architecture.test.js checks both.
import { parse } from 'acorn';
import fs from 'node:fs';
import path from 'node:path';

export const parseModule = src => parse(src, { ecmaVersion: 2024, sourceType: 'module' });

/** The files a module imports, as paths from the app's folder. */
export function importsOf(file, ast) {
  return ast.body
    .filter(
      n => n.type === 'ImportDeclaration' || (n.type === 'ExportNamedDeclaration' && n.source),
    )
    .map(n => path.posix.join(path.posix.dirname(file), n.source.value));
}

/** Every module reachable from `entry`, each after the ones it imports: the order a browser runs them. */
export function modulesInOrder(root, entry) {
  const done = new Map();
  const visit = file => {
    if (done.has(file)) return;
    done.set(file, null);
    const src = fs.readFileSync(path.join(root, file), 'utf8'),
      ast = parseModule(src);
    importsOf(file, ast).forEach(visit);
    done.delete(file);
    done.set(file, { src, ast });
  };
  visit(entry);
  return [...done].map(([file, m]) => ({ file, ...m }));
}

/** The module's code without its import and export keywords. Lines keep their numbers. */
export function asScript({ src, ast }) {
  const blank = (s, from, to) =>
    s.slice(0, from) + s.slice(from, to).replace(/[^\n]/g, ' ') + s.slice(to);
  let out = src;
  for (const n of ast.body) {
    if (n.type === 'ImportDeclaration') out = blank(out, n.start, n.end);
    else if (n.type === 'ExportNamedDeclaration' && n.declaration)
      out = blank(out, n.start, n.declaration.start);
    else if (n.type.startsWith('Export')) out = blank(out, n.start, n.end);
  }
  return out;
}

/** [file name, code] for every script index.html loads, in order: classic scripts as they are, modules made classic. */
export function appScripts(root, html) {
  return [...html.matchAll(/<script( type="module")? src="([^"]+)"><\/script>/g)].flatMap(
    ([, isModule, file]) =>
      isModule
        ? modulesInOrder(root, file).map(m => [m.file, asScript(m)])
        : [[file, fs.readFileSync(path.join(root, file), 'utf8')]],
  );
}
