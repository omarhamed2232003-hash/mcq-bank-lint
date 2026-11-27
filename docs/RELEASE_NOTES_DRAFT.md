# Release notes — draft for Omar to read

**Status: DRAFT. Not published. Nothing is tagged.**

## What this is

A zero-dependency linter for multiple-choice question banks. It checks shape (ids, options, index range, duplicate options) and audits the answer key against the question's own explanation: the arithmetic shown must recompute, and the value the explanation finishes on must be the marked option. It runs as a CLI, as a library, and as a composite GitHub Action.

## What is in it

- **Shape checks** — unique ids, four or more distinct options, an in-range key, multi-answer keys as a set.
- **Answer-key audit** — the last value an explanation states must be the marked option; the final arithmetic step is recomputed; a numeric answer that is never stated gets a warning.
- **Documented suppressions** — `--allow-file` takes `{ id, check, reason }` entries. A reason is required, an entry that suppresses nothing is reported as `unused-allowance`, and the report counts what was hidden.
- **Machine-readable output** — `--format json` for another tool, plus exit codes (0 clean, 1 a wrong key, 2 bad usage).
- **A GitHub Action** — one step in any repository that keeps a bank.

## What it does not do

- **It does not judge whether an answer is scientifically correct.** It proves the key agrees with the explanation. A wrong explanation with a matching key passes, and someone still has to read it.
- It reads the numbers an explanation shows. An explanation that paraphrases its answer in words cannot be checked mechanically.
- Arithmetic is evaluated only for plain number chains joined by `+ - × ÷ /`. Parentheses, powers and variables are skipped rather than guessed at.
- No duplicate detection across banks and no curriculum checks.

## Use

```bash
npm install --save-dev mcq-bank-lint
npx mcq-bank-lint data/questions.json
```

MIT licensed. Node 20 or newer, no dependencies, no network access.

## For the published body

The tool is only credible if it states what it cannot catch. Keep that section.
