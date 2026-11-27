#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { lintBank, formatReport } from '../src/lint.js';

const usage = 'usage: mcq-bank-lint <bank.json> [--allow-intermediate id,id] [--allow-named id,id] [--allow-file allow.json] [--format text|json] [--max-warnings N]';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
if (process.argv.includes('--version') || process.argv.includes('-v')) {
  console.log(pkg.version);
  process.exit(0);
}

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(usage);
  process.exit(0);
}

const [, , file, ...flags] = process.argv;
if (!file) {
  console.error(usage);
  process.exit(2);
}

const option = (name) => {
  const index = flags.indexOf(name);
  if (index === -1) return [];
  return (flags[index + 1] ?? '').split(',').map((value) => value.trim()).filter(Boolean);
};

const value = (name) => {
  const index = flags.indexOf(name);
  return index === -1 ? undefined : flags[index + 1];
};

const format = value('--format') ?? 'text';
const maxWarningsRaw = value('--max-warnings');
if (maxWarningsRaw !== undefined && !/^\d+$/.test(maxWarningsRaw)) {
  console.error(`--max-warnings must be a whole number, got ${maxWarningsRaw}`);
  process.exit(2);
}
const maxWarnings = maxWarningsRaw === undefined ? null : Number(maxWarningsRaw);
if (format !== 'text' && format !== 'json') {
  console.error(`unknown --format ${format}; use text or json`);
  process.exit(2);
}

const readJson = (path, what) => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    console.error(`could not read ${what} ${path}: ${error.message}`);
    process.exit(2);
  }
};

const bank = readJson(file, 'bank');

let allow = [];
const allowFile = value('--allow-file');
if (allowFile) {
  const parsed = readJson(allowFile, 'allowance file');
  allow = Array.isArray(parsed) ? parsed : (parsed?.allow ?? []);
  if (!Array.isArray(allow)) {
    console.error(`allowance file ${allowFile} must be a list or an object with an "allow" list`);
    process.exit(2);
  }
}

const result = lintBank(bank, {
  allowIntermediateFinal: option('--allow-intermediate'),
  allowNamedConstantAnswer: option('--allow-named'),
  allow,
});

if (format === 'json') {
  console.log(JSON.stringify({
    errors: result.errors,
    warnings: result.warnings,
    suppressed: result.suppressed ?? 0,
    stats: result.stats,
  }, null, 2));
} else {
  console.log(formatReport(result));
}
if (result.errors.length > 0) process.exit(1);
if (maxWarnings !== null && result.warnings.length > maxWarnings) {
  console.error(`warnings ${result.warnings.length} exceed --max-warnings ${maxWarnings}`);
  process.exit(1);
}
process.exit(0);
