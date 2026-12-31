import js from '@eslint/js';
import jsdoc from 'eslint-plugin-jsdoc';
import globals from 'globals';

/* What `npm run lint` checks. The limits are what the code keeps to today: raise one only when a function really reads better long. */

/** The folders of js/ from the bottom up. A file may import from its own folder and from the ones before it. */
const LAYERS = [
  'config.js',
  'lib',
  'store',
  'program',
  'storage',
  'training',
  'device',
  'ui',
  'timers',
  'screens',
  'app',
];

/** For each folder, a rule against importing from the ones above it. */
const layerRules = LAYERS.map((layer, i) => ({
  files: [layer.endsWith('.js') ? `js/${layer}` : `js/${layer}/**/*.js`],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: LAYERS.slice(i + 1).map(above => ({
          regex: `^(\\.\\./)+${above}/`,
          message: `js/${layer} is below js/${above}: see docs/ARCHITECTURE.md.`,
        })),
      },
    ],
  },
})).filter(({ rules }) => rules['no-restricted-imports'][1].patterns.length);

/** Not in the older iPhones the app supports (iOS 14 and 15). */
const TOO_NEW = [
  ['findLast', 'filter(...).pop()'],
  ['findLastIndex', 'lastIndexOf()'],
  ['at', 'list[list.length - 1]'],
  ['toSorted', '[...list].sort()'],
  ['toReversed', '[...list].reverse()'],
].map(([method, instead]) => ({
  selector: `CallExpression > MemberExpression.callee > Identifier.property[name="${method}"]`,
  message: `Older iPhones don't have .${method}(). Use ${instead}.`,
}));

/** A number inside a function that isn't 0, 1, 2, 10 or 100, and has no name. Tables (lists and objects) are fine. */
const UNNAMED_NUMBER = {
  selector:
    ':function :matches(BinaryExpression, CallExpression, ConditionalExpression, LogicalExpression, AssignmentExpression, ReturnStatement, UnaryExpression) > Literal[raw=/^(?!(?:0|1|2|10|100)$)[.\\d]/]',
  message: 'Say what this number is: give it a name at the top of the file.',
};

/** Every function that has a name has a doc comment. One passed straight to another function, as in list.map(…), doesn't. */
const EVERY_FUNCTION_DOCUMENTED = [
  'error',
  {
    require: { FunctionDeclaration: true, MethodDefinition: true, ClassDeclaration: true },
    contexts: ['VariableDeclarator', 'Property', 'AssignmentExpression'].map(
      parent => `${parent} > :matches(ArrowFunctionExpression, FunctionExpression)`,
    ),
    checkGetters: true,
    checkSetters: true,
  },
];

export default [
  {
    ignores: [
      'node_modules/',
      'data.js',
      'vendor/',
      'docs/api/',
      'book/',
      'manuals/',
      'welcome/js/drawings.js',
      'welcome/js/program-copy.js',
    ],
  },
  js.configs.recommended,
  {
    rules: {
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', caughtErrors: 'none', ignoreRestSiblings: true },
      ],
      'no-var': 'error',
      'prefer-const': 'error',
    },
  },
  {
    files: ['js/**/*.js', 'welcome/js/**/*.js', 'sw.js'],
    plugins: { jsdoc },
    languageOptions: {
      globals: { ...globals.browser, TY: 'readonly', Gate: 'readonly', qrcode: 'readonly' },
    },
    rules: {
      complexity: ['error', 17],
      'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 50, skipBlankLines: true, skipComments: true }],
      'max-depth': ['error', 3],
      'max-params': ['error', 6],
      'id-length': [
        'error',
        { min: 2, properties: 'never', exceptions: ['$', '_', 'i', 'j', 'k', 'x', 'y', 'a', 'b'] },
      ],
      'no-restricted-properties': [
        'error',
        {
          object: 'Object',
          property: 'hasOwn',
          message: "Older iPhones don't have it. Use own().",
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'structuredClone', message: "Older iPhones don't have it." },
      ],
      'no-restricted-syntax': [
        'error',
        ...TOO_NEW,
        UNNAMED_NUMBER,
        {
          selector: 'Literal[regex.pattern=/\\(\\?<[=!]/]',
          message: "Older iPhones can't read a regular expression with a lookbehind.",
        },
      ],
      'jsdoc/require-jsdoc': EVERY_FUNCTION_DOCUMENTED,
      'jsdoc/check-param-names': 'error',
      'jsdoc/check-tag-names': 'error',
      'jsdoc/check-types': 'error',
    },
  },
  {
    // Tables of workouts and drawings, where a number is a rep, a weight or a place
    files: ['js/program/**/*.js'],
    rules: { 'no-restricted-syntax': ['error', ...TOO_NEW] },
  },
  {
    // Made-up numbers for the sample
    files: ['js/screens/settings/sample-data.js'],
    rules: { 'no-restricted-syntax': ['error', ...TOO_NEW] },
  },
  ...layerRules,
  {
    files: ['js/gate.js'],
    languageOptions: { sourceType: 'script', globals: { Gate: 'off' } },
  },
  { files: ['sw.js'], languageOptions: { sourceType: 'script', globals: globals.serviceworker } },
  {
    files: ['tools/**'],
    plugins: { jsdoc },
    rules: { 'jsdoc/require-jsdoc': EVERY_FUNCTION_DOCUMENTED },
  },
  {
    files: ['tests/**', 'tools/**', '*.config.js'],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    rules: {
      'no-loss-of-precision': 'off', // the fuzz tests type numbers no one can store
      'no-useless-assignment': 'off',
      'preserve-caught-error': 'off', // a failed fuzz run prints its own way to repeat it
    },
  },
  {
    // Scripts that drive the app in a browser: they use names of the app inside page.evaluate()
    files: ['**/*.cjs', 'tests/playwright/*.js'],
    languageOptions: { sourceType: 'commonjs' },
    rules: { 'no-undef': 'off', 'no-empty': 'off', 'no-unused-vars': 'off' },
  },
];
