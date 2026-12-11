import nextJest from "next/jest.js";

// Loads next.config.ts and .env files, and compiles the tests with Next's SWC
const createJestConfig = nextJest({ dir: "./" });

/** @type {import("jest").Config} */
const config = {
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  // docker/: the Node.js preload of the Docker image
  testMatch: ["<rootDir>/src/**/*.test.{ts,tsx}", "<rootDir>/docker/**/*.test.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  clearMocks: true,
  // `npm run test:coverage` fails below these
  collectCoverageFrom: ["src/**/*.{ts,tsx}", "!src/**/*.test.{ts,tsx}", "!src/test/**"],
  coverageThreshold: {
    global: { lines: 80, statements: 80, branches: 80, functions: 80 },
  },
};

export default createJestConfig(config);
