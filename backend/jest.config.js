/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  // Runs before any test module is imported, so required env vars (secrets,
  // encryption keys) exist by the time modules that validate them are loaded.
  setupFiles: ["<rootDir>/tests/jest.setup.ts"],
  testMatch: ["**/*.test.ts"],
  clearMocks: true,
};
