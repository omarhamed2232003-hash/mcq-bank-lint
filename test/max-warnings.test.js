import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// An explanation that never states its numeric answer produces a warning, not an error.
const bankWithWarning = {
  questions: [{
    id: 'q1',
    subject: 'chemistry',
    stem: 'كم عدد المولات؟',
    options: ['1', '2', '3', '4'],
    answerIndex: 1,
    explanation: 'نقسم الكتلة على الكتلة المولية.',
  }],
};

const cleanBank = {
  questions: [{
    id: 'q2',
    subject: 'chemistry',
    stem: 'كم عدد المولات؟',
    options: ['1', '2', '3', '4'],
    answerIndex: 1,
    explanation: 'الكتلة 4 والكتلة المولية 2، إذن 2 مول.',
  }],
};

const run = (bank, args) => {
  const dir = mkdtempSync(join(tmpdir(), 'lint-'));
  const path = join(dir, 'bank.json');
  writeFileSync(path, JSON.stringify(bank));
  return execFileSync(process.execPath, ['bin/mcq-bank-lint.js', path, ...args], { encoding: 'utf8', stdio: 'pipe' });
};

test('warnings do not fail the run by default', () => {
  const out = run(bankWithWarning, []);
  assert.match(out, /warnings: 1/);
});

test('--max-warnings 0 fails a run that has a warning', () => {
  assert.throws(
    () => run(bankWithWarning, ['--max-warnings', '0']),
    (error) => error.status === 1 && /warnings 1 exceed --max-warnings 0/.test(error.stderr),
  );
});

test('--max-warnings 1 allows one warning and fails on two', () => {
  assert.match(run(bankWithWarning, ['--max-warnings', '1']), /warnings: 1/);
  const twoWarnings = { questions: [bankWithWarning.questions[0], { ...bankWithWarning.questions[0], id: 'q3' }] };
  assert.throws(
    () => run(twoWarnings, ['--max-warnings', '1']),
    (error) => error.status === 1,
  );
});

test('a clean bank passes any budget', () => {
  assert.match(run(cleanBank, ['--max-warnings', '0']), /warnings: 0/);
});

test('a non-numeric budget is a usage error', () => {
  assert.throws(
    () => run(cleanBank, ['--max-warnings', 'lots']),
    (error) => error.status === 2 && /whole number/.test(error.stderr),
  );
});
