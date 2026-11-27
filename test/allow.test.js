import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lintBank } from '../src/lint.js';

const cli = fileURLToPath(new URL('../bin/mcq-bank-lint.js', import.meta.url));

// The answer is 7 and the explanation ends on 3, because it solves for y after
// x. The key is right; the "last number wins" heuristic is what is wrong, so
// this is exactly the case a documented suppression exists for.
const intermediate = {
  id: 'math-alg-005',
  stem: 'إذا كان س + ص = 10 و س - ص = 4، فما قيمة س؟',
  options: ['3', '6', '7', '14'],
  answerIndex: 2,
  explanation: 'بجمع المعادلتين: 2س = 14، إذن س = 7، ومنها ص = 3.',
};

const bank = { questions: [intermediate] };

test('a documented suppression drops the finding and counts it', () => {
  const plain = lintBank(bank);
  assert.ok(plain.errors.some((item) => item.check === 'key-mismatch'));

  const result = lintBank(bank, {
    allow: [{ id: 'math-alg-005', check: 'key-mismatch', reason: 'the explanation states y = 3 after solving x = 7' }],
  });
  assert.deepEqual(result.errors, []);
  assert.equal(result.suppressed, 1);
});

test('a wildcard check covers every check for that id', () => {
  const result = lintBank(bank, {
    allow: [{ id: 'math-alg-005', check: '*', reason: 'hand-checked' }],
  });
  assert.deepEqual(result.errors, []);
});

test('a suppression only covers the check it names', () => {
  const result = lintBank(bank, {
    allow: [{ id: 'math-alg-005', check: 'arithmetic', reason: 'unrelated' }],
  });
  assert.ok(result.errors.some((item) => item.check === 'key-mismatch'));
  assert.ok(result.warnings.some((item) => item.check === 'unused-allowance'));
});

test('a suppression with no reason is itself an error', () => {
  const result = lintBank(bank, {
    allow: [{ id: 'math-alg-005', check: 'key-mismatch', reason: '  ' }],
  });
  assert.ok(result.errors.some((item) => item.check === 'allow-file'));
});

test('a suppression that matches nothing is reported as unused', () => {
  const clean = { questions: [{ ...intermediate, answerIndex: 2, explanation: 'س = 7.' }] };
  const result = lintBank(clean, {
    allow: [{ id: 'math-alg-005', check: 'key-mismatch', reason: 'stale entry' }],
  });
  assert.ok(result.warnings.some((item) => item.check === 'unused-allowance'));
});

const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });

test('the CLI reads an allowance file and exits 0 when it covers the only error', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mcq-allow-'));
  const bankFile = join(dir, 'bank.json');
  const allowFile = join(dir, 'allow.json');
  writeFileSync(bankFile, JSON.stringify(bank));
  writeFileSync(allowFile, JSON.stringify({
    allow: [{ id: 'math-alg-005', check: 'key-mismatch', reason: 'explanation ends on y = 3' }],
  }));

  assert.equal(run(bankFile).status, 1);
  const suppressed = run(bankFile, '--allow-file', allowFile);
  assert.equal(suppressed.status, 0, suppressed.stdout + suppressed.stderr);
  assert.match(suppressed.stdout, /suppressed: 1/);
});

test('the CLI emits JSON when asked', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mcq-json-'));
  const bankFile = join(dir, 'bank.json');
  writeFileSync(bankFile, JSON.stringify(bank));

  const result = run(bankFile, '--format', 'json');
  assert.equal(result.status, 1);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.errors[0].check, 'key-mismatch');
  assert.equal(parsed.stats.questions, 1);
  assert.equal(parsed.suppressed, 0);
});

test('the CLI rejects an unknown format and an unreadable allowance file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mcq-bad-'));
  const bankFile = join(dir, 'bank.json');
  writeFileSync(bankFile, JSON.stringify(bank));

  assert.equal(run(bankFile, '--format', 'yaml').status, 2);
  assert.equal(run(bankFile, '--allow-file', join(dir, 'missing.json')).status, 2);
});
