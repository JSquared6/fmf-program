// Reads the app's scripts for the test harness. The app is made of ES modules; the tests reach inside it by name
// (w.eval('render()')), so the modules run here as plain scripts that share one scope: imports and exports are cut out, and
// files run in the order a browser would run them. A private name that two files use is renamed in the second one.
// That needs every exported name to be unique across js/, and no import to be renamed; the architecture test checks both.
import { parse } from 'acorn';
import { analyze } from 'eslint-scope';
import MagicString from 'magic-string';
import fs from 'node:fs';
import path from 'node:path';

export const parseModule = src =>
  parse(src, { ecmaVersion: 2024, sourceType: 'module', ranges: true });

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

/** The names a module declares at its top level: { exported, own } (own: private to the file). */
function topLevelNames(ast) {
  const scope = analyze(ast, { ecmaVersion: 2022, sourceType: 'module' }).scopes.find(
    s => s.type === 'module',
  );
  const declared = scope.variables.filter(v => v.defs[0] && v.defs[0].type !== 'ImportBinding');
  const exportedNames = new Set(
    ast.body
      .filter(n => n.type === 'ExportNamedDeclaration' && n.declaration)
      .flatMap(n => (n.declaration.declarations || [n.declaration]).map(d => d.id.name)),
  );
  return {
    exported: declared.filter(v => exportedNames.has(v.name)),
    own: declared.filter(v => !exportedNames.has(v.name)),
  };
}

/** Renames one variable everywhere in the code, also where an object is written as { name }. */
function rename(code, shorthand, variable, newName) {
  const places = new Map(
    [...variable.identifiers, ...variable.references.map(r => r.identifier)].map(n => [n.start, n]),
  );
  for (const { start, end } of places.values())
    code.overwrite(start, end, shorthand.has(start) ? `${variable.name}: ${newName}` : newName);
}

/** Where a module writes { name } for { name: name }: the start of each. */
function shorthandPlaces(node, found = new Set()) {
  if (!node || typeof node !== 'object') return found;
  if (node.type === 'Property' && node.shorthand) found.add(node.key.start);
  for (const child of Object.values(node))
    if (Array.isArray(child)) child.forEach(c => shorthandPlaces(c, found));
    else if (child && typeof child.type === 'string') shorthandPlaces(child, found);
  return found;
}

/** The module's code without its import and export keywords. Lines keep their numbers. */
function asScript({ file, src, ast, own }, taken) {
  const code = new MagicString(src);
  const cut = (from, to) => code.overwrite(from, to, src.slice(from, to).replace(/[^\n]/g, ' '));
  for (const n of ast.body) {
    if (n.type === 'ImportDeclaration') cut(n.start, n.end);
    else if (n.type === 'ExportNamedDeclaration' && n.declaration)
      cut(n.start, n.declaration.start);
    else if (n.type.startsWith('Export')) cut(n.start, n.end);
  }
  for (const variable of own) {
    if (taken.has(variable.name)) {
      rename(code, shorthandPlaces(ast), variable, `${variable.name}__${file.replace(/\W/g, '_')}`);
    } else taken.add(variable.name);
  }
  return code.toString();
}

/** Every module as a plain script: [file name, code]. */
export function modulesAsScripts(root, entry) {
  const modules = modulesInOrder(root, entry).map(m => ({ ...m, ...topLevelNames(m.ast) }));
  const taken = new Set(modules.flatMap(m => m.exported.map(v => v.name)));
  return modules.map(m => [m.file, asScript(m, taken)]);
}

/** [file name, code] for every script index.html loads, in order: classic scripts as they are, modules made classic. */
export function appScripts(root, html) {
  return [...html.matchAll(/<script( type="module")? src="([^"]+)"><\/script>/g)].flatMap(
    ([, isModule, file]) =>
      isModule
        ? modulesAsScripts(root, file)
        : [[file, fs.readFileSync(path.join(root, file), 'utf8')]],
  );
}
