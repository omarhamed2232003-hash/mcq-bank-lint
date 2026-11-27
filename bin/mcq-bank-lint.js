#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { lintBank, formatReport } from '../src/lint.js';

const [, , file, ...flags] = process.argv;
if (!file) {
  console.error('usage: mcq-bank-lint <bank.json> [--allow-intermediate id,id] [--allow-named id,id]');
  process.exit(2);
}

const option = (name) => {
  const index = flags.indexOf(name);
  if (index === -1) return [];
  return (flags[index + 1] ?? '').split(',').map((value) => value.trim()).filter(Boolean);
};

let bank;
try {
  bank = JSON.parse(readFileSync(file, 'utf8'));
} catch (error) {
  console.error(`could not read ${file}: ${error.message}`);
  process.exit(2);
}

const result = lintBank(bank, {
  allowIntermediateFinal: option('--allow-intermediate'),
  allowNamedConstantAnswer: option('--allow-named'),
});

console.log(formatReport(result));
process.exit(result.errors.length > 0 ? 1 : 0);
