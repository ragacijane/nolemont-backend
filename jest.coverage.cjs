const packageJson = require('./package.json');

module.exports = {
  ...packageJson.jest,
  collectCoverage: true,
  coverageReporters: ['text', 'lcov', 'html', 'json-summary'],
};
