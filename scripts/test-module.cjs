#!/usr/bin/env node

const { spawnSync } = require('node:child_process');

const modulePattern = process.argv[2];

if (!modulePattern) {
  console.error('Usage: npm run test:module -- <module-name-or-pattern>');
  process.exit(1);
}

const jestBin = require.resolve('jest/bin/jest');
const result = spawnSync(
  process.execPath,
  [jestBin, '--runInBand', '--testPathPattern', modulePattern],
  {
    stdio: 'inherit',
  }
);

process.exit(result.status ?? 1);
