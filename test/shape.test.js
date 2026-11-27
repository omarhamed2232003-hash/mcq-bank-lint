import test from 'node:test';
import assert from 'node:assert/strict';
import { lintBank } from '../src/lint.js';

const question = (overrides = {}) => ({
  id: 'q1',
  subject: 'physics',
  stem: 'سؤال؟',
  options: ['1', '2', '3', '4'],
  answerIndex: 1,
  explanation: 'الإجابة 2 لأن 1 + 1 = 2.',
  ...overrides,
});

const lint = (questions) => lintBank({ questions });
const messages = (questions) => lint(questions).errors.map((error) => error.message);
const warnings = (questions) => lint(questions).warnings.map((warning) => warning.message);

test('a bank without a questions array is refused', () => {
  const result = lintBank({});
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0].message, /must be an array/);
  assert.deepEqual(result.stats, { questions: 0, withNumericAnswer: 0 });
});

test('a question without an id, or with a repeated one, is reported', () => {
  assert.ok(messages([question({ id: undefined })]).includes('question has no string id'));
  assert.ok(messages([question({ id: 7 })]).includes('question has no string id'));
  assert.ok(messages([question(), question()]).includes('duplicate question id'));
});

test('an empty stem is reported', () => {
  assert.ok(messages([question({ stem: '  ' })]).includes('empty stem'));
  assert.ok(messages([question({ stem: 12 })]).includes('empty stem'));
});

test('too few options stops the rest of the checks for that question', () => {
  const found = messages([question({ options: ['1'], answerIndex: 5 })]);
  assert.deepEqual(found, ['fewer than two options']);
});

test('an empty option is reported by position', () => {
  assert.ok(messages([question({ options: ['1', ' ', '3', '4'] })]).some((m) => m.includes('option 1 is empty')));
});

test('two options that read the same are reported once', () => {
  const found = messages([question({ options: ['1', '1', '3', '4'] })]);
  assert.ok(found.some((m) => m.includes('options 0 and 1 are identical')));
});

test('an unsupported type is reported', () => {
  assert.ok(messages([question({ type: 'essay' })]).includes('type must be "single" or "multi"'));
});

test('a multi question that carries answerIndex is reported', () => {
  const found = messages([question({ type: 'multi', answerIndices: [0, 1], answerIndex: 0 })]);
  assert.ok(found.includes('a multi question must use answerIndices, not answerIndex'));
});

test('a multi question with too few correct options is reported', () => {
  assert.ok(messages([question({ type: 'multi', answerIndices: [0], answerIndex: undefined })])
    .includes('answerIndices must list at least two correct options'));
  assert.ok(messages([question({ type: 'multi', answerIndices: [], answerIndex: undefined })])
    .includes('answerIndices must list at least two correct options'));
});

test('an out-of-range or repeated multi index is reported', () => {
  assert.ok(messages([question({ type: 'multi', answerIndices: [0, 9], answerIndex: undefined })])
    .includes('answerIndices contains an index outside the options list'));
  assert.ok(messages([question({ type: 'multi', answerIndices: [1, 1], answerIndex: undefined })])
    .includes('answerIndices repeats an option'));
});

test('a multi question where every option is correct is refused', () => {
  assert.ok(messages([question({ type: 'multi', answerIndices: [0, 1, 2, 3], answerIndex: undefined })])
    .includes('a multi question needs at least one wrong option'));
});

test('a single question with a missing or out-of-range key is reported', () => {
  assert.ok(messages([question({ answerIndex: undefined })]).includes('answerIndex is missing or out of range'));
  assert.ok(messages([question({ answerIndex: 4 })]).includes('answerIndex is missing or out of range'));
  assert.ok(messages([question({ answerIndex: -1 })]).includes('answerIndex is missing or out of range'));
});

test('a question with no explanation gets a warning, not an error', () => {
  const result = lint([question({ explanation: '' })]);
  assert.deepEqual(result.errors, []);
  assert.ok(result.warnings.some((warning) => warning.check === 'explanation'));
});

test('the stats count the questions and the numeric answers', () => {
  const result = lint([question(), question({ id: 'q2', options: ['أ', 'ب', 'ج', 'د'], answerIndex: 0, explanation: 'الإجابة أ.' })]);
  assert.equal(result.stats.questions, 2);
  assert.equal(result.stats.withNumericAnswer, 1);
});
