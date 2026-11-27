import test from 'node:test';
import assert from 'node:assert/strict';
import { lintBank, normalise } from '../src/lint.js';

const bank = (questions) => ({ questions });

const good = {
  id: 'phy-1',
  stem: 'مقاومة 5 أوم وجهد 15 فولت. ما التيار؟',
  options: ['3 أمبير', '0.33 أمبير', '20 أمبير', '75 أمبير'],
  answerIndex: 0,
  explanation: 'التيار = الجهد ÷ المقاومة = 15 ÷ 5 = 3 أمبير.',
};

test('a clean bank reports nothing', () => {
  const result = lintBank(bank([good]));
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
  assert.equal(result.stats.questions, 1);
});

test('a key shifted by one option is caught', () => {
  const result = lintBank(bank([{ ...good, answerIndex: 2 }]));
  assert.ok(result.errors.some((item) => item.check === 'key-mismatch'));
});

test('wrong arithmetic in the explanation is caught', () => {
  const result = lintBank(bank([{ ...good, explanation: 'التيار = 15 ÷ 5 = 4 أمبير.' }]));
  assert.ok(result.errors.some((item) => item.check === 'arithmetic'));
});

test('duplicate options and out-of-range keys are caught', () => {
  const result = lintBank(bank([{ ...good, options: ['3 أمبير', '3 أمبير', '20 أمبير', '75 أمبير'], answerIndex: 9 }]));
  assert.ok(result.errors.some((item) => item.check === 'duplicate-option'));
  assert.ok(result.errors.some((item) => item.message.includes('answerIndex')));
});

test('intermediate answers can be allowlisted by id', () => {
  const intermediate = {
    id: 'math-1',
    stem: 'ما قيمة س؟',
    options: ['3', '6', '7', '14'],
    answerIndex: 2,
    explanation: 'بجمع المعادلتين: 2س = 14، إذن س = 7، ومنها ص = 3.',
  };
  assert.ok(lintBank(bank([intermediate])).errors.some((item) => item.check === 'key-mismatch'));
  assert.deepEqual(lintBank(bank([intermediate]), { allowIntermediateFinal: ['math-1'] }).errors, []);
});

test('normalise folds Arabic separators, fractions and superscripts', () => {
  assert.equal(normalise('1٬250٫5'), '1250.5');
  assert.equal(normalise('½'), '0.5');
  assert.equal(normalise('10²³'), '10^2^3');
});
