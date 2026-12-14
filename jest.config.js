/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/src', '<rootDir>/app', '<rootDir>/test'],
  moduleNameMapper: {
    '^react-native-pager-view$': '<rootDir>/test/helpers/pagerViewMock.tsx',
    '^react-native-(gesture-handler|reanimated)$': '<rootDir>/test/helpers/gestureStubs.tsx',
  },
  testPathIgnorePatterns: ['/node_modules/', '/test/lint-fixtures/'],
};
