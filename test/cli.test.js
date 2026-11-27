import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/mcq-bank-lint.js', import.meta.url));
const fixture = fileURLToPath(new URL('./fixtures/bank.json', import.meta.url));

const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });

test('the CLI exits 0 on a clean bank', () => {
  const result = run(fixture);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /errors: 0, warnings: 0/);
});

test('the CLI exits 1 when a key is wrong', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mcq-lint-'));
  const bank = JSON.parse(readFileSync(fixture, 'utf8'));
  bank.questions[0].answerIndex = 1;
  const file = join(dir, 'bank.json');
  writeFileSync(file, JSON.stringify(bank));
  const result = run(file);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /key-mismatch/);
});

test('the CLI exits 2 on bad usage or unreadable input', () => {
  assert.equal(run().status, 2);
  assert.equal(run('/nonexistent/bank.json').status, 2);
});
