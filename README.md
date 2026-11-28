# mcq-bank-lint

**Where this stands:** [STATUS.md](STATUS.md) — what is verified, who reviewed it, and what is not verified yet.

A zero-dependency linter for multiple-choice question banks. It checks the shape of a bank and, more importantly, audits each marked answer against the question's own explanation.

The second part is the reason this exists. When a key points one option off, the explanation still reads correctly and a student has no way to notice. That bug is invisible to review by reading; it shows up the moment you compare the key with the numbers the explanation computes.

## Install

```bash
npm install -g mcq-bank-lint
# or run it straight from a checkout
node bin/mcq-bank-lint.js path/to/bank.json
```

## Use

```bash
mcq-bank-lint bank.json
mcq-bank-lint bank.json --allow-intermediate math-alg-005,math-log-001 --allow-named chem-mole-005
mcq-bank-lint bank.json --allow-file mcq-lint-allow.json
mcq-bank-lint bank.json --format json
```

Exit code is `0` when there are no errors, `1` when there are, `2` when the file cannot be read or the arguments are wrong. Warnings never fail the run.

## As a library

```js
import { lintBank, applyAllowance, formatReport, normalise } from 'mcq-bank-lint';

const result = lintBank(bank, { allow: [{ id: 'math-alg-005', check: 'answer-not-stated', reason: 'states the value of the second variable' }] });
console.log(formatReport(result));   // the same text the CLI prints
```

| Export | What it does |
|---|---|
| `lintBank(bank, options)` | Runs every check; returns `{ errors, warnings, suppressed, stats }`. |
| `applyAllowance(findings, allow)` | Drops the findings a documented suppression covers and counts what it hid. Exported so another tool can reuse the suppression format. |
| `formatReport(result)` | The text report, identical to the CLI output. |
| `normalise(text)` | The number and separator folding the audit uses. Exported so a test can pin its behaviour; not part of the stable surface. |

## Warnings as a gate

An unstated numeric answer is a warning, not an error, so by default it does not fail a build. `--max-warnings N` changes that:

```bash
mcq-bank-lint bank.json --max-warnings 0
```

Exit codes: `0` clean or within the budget, `1` an error or more warnings than allowed, `2` bad usage.

## Documented suppressions

Some findings are the linter being wrong, not the bank. The common case is an explanation that solves for one variable and then states a second one, so the last number is not the answer: the key is right and the heuristic is not. Instead of a flag that hides the id everywhere, put the exception in a file with a reason:

```json
{
  "allow": [
    {
      "id": "math-alg-005",
      "check": "key-mismatch",
      "reason": "the explanation solves for x (7) and then states y = 3, so 3 is the last number"
    }
  ]
}
```

- `check` names one check (`key-mismatch`, `arithmetic`, `answer-not-stated`, `explanation`, `shape`, `duplicate-option`) or `*` for every check on that id.
- `reason` is required. An entry without one is reported as an error, so a suppression always carries its justification into review.
- An entry that suppresses nothing is reported as `unused-allowance`, so stale exceptions get cleaned up instead of quietly accumulating.
- Suppressed findings are counted in the report (`suppressed: N`) and in the JSON output, so the run says what it hid.

As a library:

```js
import { lintBank, formatReport } from 'mcq-bank-lint';

const result = lintBank(bank, { allowIntermediateFinal: ['math-alg-005'] });
console.log(formatReport(result));
// result: { errors, warnings, suppressed, stats }
```

## What it checks

Shape:

- `bank.questions` is an array, every question has a unique string `id`;
- stem and options are non-empty strings, at least two options;
- `answerIndex` is an integer inside the options range (single-answer), or
  `answerIndices` lists two or more distinct correct options with at least one
  wrong option left over (multi-answer);
- no two options are the same answer.

Answer-key audit:

- **key-mismatch**: when the explanation finishes on a value and exactly one option carries that value, that option must be the marked answer;
- **arithmetic**: the final arithmetic step an explanation shows must recompute (`15 ÷ 5 = 3` fails if it says 4);
- **answer-not-stated** (warning): a numeric answer that never appears in its own explanation;
- **explanation** (warning): a question with no explanation at all.

## In CI

```yaml
- uses: omarhamed2232003-hash/mcq-bank-lint@main
  with:
    bank: data/questions.json
    allow-file: mcq-lint-allow.json
    format: text
```

The job fails on errors only, so warnings (an unstated numeric answer, an unused allowance) do not block a build.

The action runs the same checks as the CLI and fails the job on any error. Pin it to a commit or tag once you rely on it; the repository is not tagged yet.

## Used on a real bank

Run against the 241-question bank in `thanaweya-mcq-kit` (physics, chemistry, biology, maths, all original), with no allowances:

```bash
mcq-bank-lint sample-questions.json
# questions: 241 (155 with a numeric answer)
# errors: 0, warnings: 0
```

Earlier runs needed three allowances there. Each one has since been fixed at the source rather than suppressed: two explanations that finished on an intermediate step were rewritten to state the asked value, and one answer that was only named (`عدد أفوجادرو`) now states the number. That is the outcome to aim for — the allowance list is for the cases you cannot fix, not the cases you have not looked at.

## Known limits

- The audit reads the numbers an explanation shows. An explanation that only paraphrases its answer in words cannot be checked mechanically; the question gets a warning if its answer is numeric and absent, and nothing otherwise.
- A question whose last `=` is an intermediate step (`2س = 14، إذن س = 7، ومنها ص = 3`) needs `--allow-intermediate <id>`. List each id with a reason in your own repo; the tool will not guess which variable the question asks about.
- An answer that is a named constant (`عدد أفوجادرو`) needs `--allow-named <id>`.
- Arithmetic is evaluated only for chains of plain numbers joined by `+ - × ÷ /`. Expressions with parentheses, powers or variables are skipped rather than guessed at.
- It does not judge whether an answer is scientifically correct. It checks that the key agrees with the explanation; someone still has to read the explanations.

## Tests

```bash
npm test          # node --test, no dependencies
npm run lint:example
```

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md). A new rule needs a failing fixture that shows the mistake it catches and a test that pins the message, because the message is what a reader sees in CI.

## Part of a set

Four small tools that share one question-bank format:

- [thanaweya-mcq-kit](https://github.com/omarhamed2232003-hash/thanaweya-mcq-kit) — the engine and the 241-question sample bank this linter is tested against.
- [mcq-bank-diff](https://github.com/omarhamed2232003-hash/mcq-bank-diff) — what changed between two versions of a bank.
- [mcq-exam-paper](https://github.com/omarhamed2232003-hash/mcq-exam-paper) — a printable paper and key from the same bank.

`docs/PIPELINE.md` in the engine repository shows how they compose.

## License

MIT. No dependencies, no build step, no network access. The code was written for this repository; it ships no question content.
