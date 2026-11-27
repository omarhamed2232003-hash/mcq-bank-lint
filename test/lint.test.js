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

const multi = {
  id: 'phy-multi-1',
  type: 'multi',
  stem: 'أي من التالي وحدة أساسية؟',
  options: ['المتر', 'الكيلوجرام', 'النيوتن', 'الثانية'],
  answerIndices: [0, 1, 3],
  explanation: 'المتر والكيلوجرام والثانية وحدات أساسية، والنيوتن وحدة مشتقة.',
};

test('multi-answer questions are linted on their own shape', () => {
  assert.deepEqual(lintBank(bank([multi])).errors, []);
  assert.ok(lintBank(bank([{ ...multi, answerIndex: 0 }])).errors.some((item) => item.message.includes('answerIndices')));
  assert.ok(lintBank(bank([{ ...multi, answerIndices: [0] }])).errors.some((item) => item.message.includes('at least two')));
  assert.ok(lintBank(bank([{ ...multi, answerIndices: [0, 0, 1] }])).errors.some((item) => item.message.includes('repeats')));
  assert.ok(lintBank(bank([{ ...multi, answerIndices: [0, 1, 9] }])).errors.some((item) => item.message.includes('outside')));
  assert.ok(lintBank(bank([{ ...multi, answerIndices: [0, 1, 2, 3] }])).errors.some((item) => item.message.includes('wrong option')));
});

test('a multi question whose explanation ends on a wrong option is caught', () => {
  const broken = {
    id: 'math-multi-1',
    type: 'multi',
    stem: 'أي من الأعداد أولي؟',
    options: ['2', '4', '7', '9'],
    answerIndices: [0, 2],
    explanation: '2 و7 عددان أوليان، والنتيجة = 4.',
  };
  const result = lintBank(bank([broken]));
  assert.ok(result.errors.some((item) => item.check === 'key-mismatch'));
});
