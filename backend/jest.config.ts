import type { Config } from 'jest';

const base = {
  moduleFileExtensions: ['ts', 'js', 'json'],
  transform: { '^.+[.]ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }] },
  testEnvironment: 'node',
  rootDir: '.',
};

const config: Config = {
  testTimeout: 60000,
  projects: [
    {
      ...base,
      displayName: 'unit',
      testMatch: ['<rootDir>/tests/unit/**/*.spec.ts'],
    },
    {
      ...base,
      displayName: 'integration',
      testMatch: ['<rootDir>/tests/integration/**/*.{e2e-spec,spec}.ts'],
      setupFiles: ['<rootDir>/tests/soporte-entorno.ts'],
    },
    {
      ...base,
      displayName: 'concurrency',
      testMatch: ['<rootDir>/tests/concurrency/**/*.spec.ts'],
      setupFiles: ['<rootDir>/tests/soporte-entorno.ts'],
    },
  ],
};

export default config;
