/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/src', '<rootDir>/app', '<rootDir>/test'],
  moduleNameMapper: {
    '^react-native-pager-view$': '<rootDir>/test/helpers/pagerViewMock.tsx',
    '^react-native-(gesture-handler|reanimated)$': '<rootDir>/test/helpers/gestureStubs.tsx',
  },
  setupFiles: ['<rootDir>/test/helpers/nativeMocks.ts'],
  // Screen tests can exceed 5 s on a cold transform cache (Windows); a slow run is not a failure.
  testTimeout: 20000,
  testPathIgnorePatterns: ['/node_modules/', '/test/lint-fixtures/'],
};
