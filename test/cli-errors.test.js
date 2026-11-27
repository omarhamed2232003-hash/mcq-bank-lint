import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'lint-cli-'));
const run = (...args) => execFileSync(process.execPath, ['bin/mcq-bank-lint.js', ...args], { encoding: 'utf8', stdio: 'pipe' });

const goodBank = join(dir, 'good.json');
writeFileSync(goodBank, JSON.stringify({
  questions: [{ id: 'q1', subject: 'physics', stem: 'س؟', options: ['1', '2'], answerIndex: 1, explanation: 'الإجابة 2.' }],
}));

test('no bank argument prints the usage and exits 2', () => {
  assert.throws(() => run(), (error) => error.status === 2 && /usage: mcq-bank-lint/.test(error.stderr));
});

test('an unreadable bank exits 2 with the path in the message', () => {
  assert.throws(() => run(join(dir, 'missing.json')), (error) => error.status === 2 && /missing\.json/.test(error.stderr));
});

test('a bank that is not JSON exits 2', () => {
  const bad = join(dir, 'bad.json');
  writeFileSync(bad, '{not json');
  assert.throws(() => run(bad), (error) => error.status === 2 && /could not read bank/.test(error.stderr));
});

test('an allowance file that is not a list exits 2', () => {
  const allow = join(dir, 'allow.json');
  writeFileSync(allow, JSON.stringify({ nope: true }));
  assert.throws(() => run(goodBank, '--allow-file', allow),
    (error) => error.status === 2 && /must be a list or an object with an "allow" list/.test(error.stderr));
});

test('an allowance file that is a list is accepted', () => {
  const allow = join(dir, 'allow-list.json');
  writeFileSync(allow, JSON.stringify([]));
  assert.match(run(goodBank, '--allow-file', allow), /errors: 0/);
});
