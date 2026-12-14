// ESLint flat config: Expo rules + روزبان hard rules (offline, injected time, pure core/domain).
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const networkGlobals = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'].map((name) => ({
  name,
  message: 'روزبان is offline: no network access in app code.',
}));

const networkProperties = ['globalThis', 'global', 'window', 'self'].flatMap((object) =>
  ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'].map((property) => ({
    object,
    property,
    message: 'روزبان is offline: no network access in app code.',
  })),
);

const networkImports = {
  paths: [
    { name: 'expo-network', message: 'روزبان is offline.' },
    { name: '@react-native-community/netinfo', message: 'روزبان is offline.' },
  ],
  patterns: [
    {
      group: ['axios', 'axios/*', 'node-fetch', 'cross-fetch', 'ky', 'superagent', 'socket.io*', 'ws'],
      message: 'روزبان is offline: no network library.',
    },
    {
      group: ['firebase', 'firebase/*', '@react-native-firebase/*', '@sentry/*', 'expo-insights', 'sentry-expo'],
      message: 'روزبان has no analytics or crash reporting.',
    },
  ],
};

const pureImports = {
  ...networkImports,
  patterns: [
    ...networkImports.patterns,
    {
      group: ['react', 'react/*', 'react-native', 'react-native/*', 'react-native-*', 'expo', 'expo-*', '@expo/*'],
      message: 'src/core and src/domain are pure TypeScript.',
    },
  ],
};

const timeSyntax = [
  {
    selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
    message: 'Inject a Clock (src/core/clock.ts) instead of Date.now().',
  },
  {
    selector: "NewExpression[callee.name='Date'][arguments.length=0]",
    message: 'Inject a Clock (src/core/clock.ts) instead of new Date().',
  },
];

module.exports = defineConfig([
  expoConfig,
  { ignores: ['node_modules/**', 'docs/**', '.expo/**', 'dist/**', 'coverage/**', 'test/lint-fixtures/**'] },
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-globals': ['error', ...networkGlobals],
      'no-restricted-properties': ['error', ...networkProperties],
      'no-restricted-imports': ['error', networkImports],
    },
  },
  {
    files: ['app/**/*.{ts,tsx}', 'src/**/*.{ts,tsx}'],
    ignores: ['src/core/clock.ts', '**/*.test.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...timeSyntax] },
  },
  {
    files: ['src/core/**/*.ts', 'src/domain/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', pureImports] },
  },
]);
