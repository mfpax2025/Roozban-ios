/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/src', '<rootDir>/app', '<rootDir>/test'],
  testPathIgnorePatterns: ['/node_modules/', '/test/lint-fixtures/'],
};
