/**
 * Lint a multiple-choice question bank.
 *
 * Two families of checks:
 *  - shape: ids, options, index range, empty text;
 *  - answer-key audit: the marked answer must agree with the question's own
 *    explanation. A key that points one option off is invisible to a reader
 *    when the explanation is right, so it is checked mechanically.
 *
 * The audit is deliberately conservative: it reports a problem only when the
 * evidence is unambiguous, and it never guesses.
 */

const SUPERSCRIPTS = { '⁰': '^0', '¹': '^1', '²': '^2', '³': '^3', '⁴': '^4', '⁵': '^5', '⁶': '^6', '⁷': '^7', '⁸': '^8', '⁹': '^9' };

export const normalise = (text) => String(text ?? '')
  .replace(/[٬,]/g, '')
  .replace(/٫/g, '.')
  .replace(/½/g, '0.5')
  .replace(/¼/g, '0.25')
  .replace(/¾/g, '0.75')
  .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (digit) => SUPERSCRIPTS[digit]);

export const numbersIn = (text) => (normalise(text).match(/\d+(?:\.\d+)?/g) ?? []).map(Number);

const evaluate = (expression) => {
  const clean = expression.replace(/÷/g, '/').replace(/×/g, '*').replace(/[^0-9+*/. -]/g, '');
  return Function(`"use strict"; return (${clean});`)();
};

const problem = (severity, id, check, message) => ({ severity, id, check, message });

/**
 * @param {object} bank parsed bank JSON: { questions: [...] }
 * @param {object} [options]
 * @param {string[]} [options.allowIntermediateFinal] ids where the last "=" in the
 *   explanation is an intermediate step, not the answer (documented per question).
 * @param {string[]} [options.allowNamedConstantAnswer] ids whose answer is a named
 *   constant stated in words rather than as a numeral.
 * @param {object[]} [options.allow] documented suppressions, each
 *   { id, check, reason }. `check` may be "*" to cover every check for that id.
 *   A suppression with no reason is an error, and one that suppresses nothing
 *   is reported as an unused allowance.
 * @returns {{errors: object[], warnings: object[], stats: object}}
 */
export function lintBank(bank, options = {}) {
  const allowIntermediate = new Set(options.allowIntermediateFinal ?? []);
  const allowNamed = new Set(options.allowNamedConstantAnswer ?? []);
  const errors = [];
  const warnings = [];

  if (!Array.isArray(bank?.questions)) {
    errors.push(problem('error', null, 'shape', 'bank.questions must be an array'));
    return { errors, warnings, stats: { questions: 0, withNumericAnswer: 0 } };
  }

  const questions = bank.questions;
  const seenIds = new Set();
  let withNumericAnswer = 0;

  questions.forEach((question, position) => {
    const id = question?.id ?? `#${position}`;

    if (!question?.id || typeof question.id !== 'string') {
      errors.push(problem('error', id, 'shape', 'question has no string id'));
    } else if (seenIds.has(question.id)) {
      errors.push(problem('error', id, 'shape', 'duplicate question id'));
    } else {
      seenIds.add(question.id);
    }

    if (typeof question?.stem !== 'string' || question.stem.trim() === '') {
      errors.push(problem('error', id, 'shape', 'empty stem'));
    }
    if (!Array.isArray(question?.options) || question.options.length < 2) {
      errors.push(problem('error', id, 'shape', 'fewer than two options'));
      return;
    }
    question.options.forEach((option, index) => {
      if (typeof option !== 'string' || option.trim() === '') {
        errors.push(problem('error', id, 'shape', `option ${index} is empty`));
      }
    });

    const optionKeys = new Map();
    question.options.forEach((option, index) => {
      const key = normalise(option).replace(/\s+/g, ' ').trim();
      if (optionKeys.has(key)) {
        errors.push(problem('error', id, 'duplicate-option', `options ${optionKeys.get(key)} and ${index} are identical`));
      } else {
        optionKeys.set(key, index);
      }
    });

    const type = question.type ?? 'single';
    if (type !== 'single' && type !== 'multi') {
      errors.push(problem('error', id, 'shape', 'type must be "single" or "multi"'));
      return;
    }

    let correctIndices;
    if (type === 'multi') {
      if (question.answerIndex !== undefined) {
        errors.push(problem('error', id, 'shape', 'a multi question must use answerIndices, not answerIndex'));
      }
      const indices = question.answerIndices;
      if (!Array.isArray(indices) || indices.length < 2) {
        errors.push(problem('error', id, 'shape', 'answerIndices must list at least two correct options'));
        return;
      }
      if (indices.some((value) => !Number.isInteger(value) || value < 0 || value >= question.options.length)) {
        errors.push(problem('error', id, 'shape', 'answerIndices contains an index outside the options list'));
        return;
      }
      if (new Set(indices).size !== indices.length) {
        errors.push(problem('error', id, 'shape', 'answerIndices repeats an option'));
        return;
      }
      if (question.options.length <= indices.length) {
        errors.push(problem('error', id, 'shape', 'a multi question needs at least one wrong option'));
        return;
      }
      correctIndices = [...indices].sort((left, right) => left - right);
    } else {
      if (!Number.isInteger(question.answerIndex) || question.answerIndex < 0 || question.answerIndex >= question.options.length) {
        errors.push(problem('error', id, 'shape', 'answerIndex is missing or out of range'));
        return;
      }
      correctIndices = [question.answerIndex];
    }

    const marked = correctIndices.map((index) => question.options[index]).join(' / ');
    const explanation = typeof question.explanation === 'string' ? question.explanation : '';

    if (explanation.trim() === '') {
      warnings.push(problem('warning', id, 'explanation', 'no explanation, so the key cannot be audited'));
      return;
    }

    const normalisedExplanation = normalise(explanation);
    const computed = [...normalisedExplanation.matchAll(/=\s*(\d+(?:\.\d+)?)/g)].map((match) => Number(match[1]));
    const explanationNumbers = numbersIn(normalisedExplanation);

    if (computed.length > 0 && explanationNumbers.length > 0 && !allowIntermediate.has(question.id)) {
      const finalNumber = explanationNumbers[explanationNumbers.length - 1];
      if (computed[computed.length - 1] === finalNumber) {
        const matching = question.options
          .map((option, index) => (numbersIn(option).includes(finalNumber) ? index : -1))
          .filter((index) => index >= 0);
        if (matching.length === 1 && !correctIndices.includes(matching[0])) {
          errors.push(problem('error', id, 'key-mismatch',
            `explanation finishes at ${finalNumber} (option ${matching[0]}) but the key is ${correctIndices.join(', ')}`));
        }
      }
    }

    const steps = [...normalisedExplanation.matchAll(/(\d+(?:\.\d+)?(?:\s*[×*+÷/-]\s*\d+(?:\.\d+)?)+)\s*=\s*(\d+(?:\.\d+)?(?:\/\d+)?)/g)];
    for (const step of steps.slice(-1)) {
      const [, expression, stated] = step;
      const trailing = explanationNumbers[explanationNumbers.length - 1];
      if (evaluate(stated) !== trailing) continue;
      const value = evaluate(expression);
      if (Math.abs(value - evaluate(stated)) > 0.01) {
        errors.push(problem('error', id, 'arithmetic', `"${expression}" is stated as ${stated}, but it equals ${value}`));
      }
    }

    correctIndices.forEach((index) => {
      const option = question.options[index];
      const markedNumbers = numbersIn(option);
      if (markedNumbers.length === 0) return;
      withNumericAnswer += 1;
      if (!allowNamed.has(question.id) && !markedNumbers.some((value) => explanationNumbers.includes(value))) {
        warnings.push(problem('warning', id, 'answer-not-stated',
          `marked answer "${option}" is never stated in the explanation`));
      }
    });
  });

  return {
    ...applyAllowance({ errors, warnings }, options.allow ?? []),
    stats: { questions: questions.length, withNumericAnswer },
  };
}

/**
 * Drop the findings covered by documented suppressions.
 *
 * @param {{errors: object[], warnings: object[]}} findings
 * @param {object[]} allow entries of { id, check, reason }
 */
export function applyAllowance(findings, allow) {
  const errors = [...findings.errors];
  const warnings = [...findings.warnings];
  const entries = [];
  const used = new Set();

  allow.forEach((entry, position) => {
    const id = typeof entry?.id === 'string' ? entry.id.trim() : '';
    const check = typeof entry?.check === 'string' ? entry.check.trim() : '';
    const reason = typeof entry?.reason === 'string' ? entry.reason.trim() : '';
    if (id === '' || check === '' || reason === '') {
      errors.push(problem('error', null, 'allow-file',
        `allowance entry ${position} needs an id, a check and a non-empty reason`));
      return;
    }
    entries.push({ id, check, reason });
  });

  const keep = (item) => {
    const index = entries.findIndex((entry) => entry.id === item.id && (entry.check === item.check || entry.check === '*'));
    if (index === -1) return true;
    used.add(index);
    return false;
  };

  const keptErrors = errors.filter(keep);
  const keptWarnings = warnings.filter(keep);
  const suppressed = errors.length + warnings.length - keptErrors.length - keptWarnings.length;

  entries.forEach((entry, index) => {
    if (used.has(index)) return;
    keptWarnings.push(problem('warning', entry.id, 'unused-allowance',
      `allowance for "${entry.check}" suppressed nothing; remove it`));
  });

  return { errors: keptErrors, warnings: keptWarnings, suppressed };
}

export function formatReport({ errors, warnings, stats, suppressed = 0 }) {
  const lines = [`questions: ${stats.questions} (${stats.withNumericAnswer} with a numeric answer)`];
  for (const item of errors) lines.push(`ERROR ${item.id ?? '-'} [${item.check}] ${item.message}`);
  for (const item of warnings) lines.push(`WARN  ${item.id ?? '-'} [${item.check}] ${item.message}`);
  const tail = `errors: ${errors.length}, warnings: ${warnings.length}`;
  lines.push(suppressed > 0 ? `${tail}, suppressed: ${suppressed}` : tail);
  return lines.join('\n');
}
