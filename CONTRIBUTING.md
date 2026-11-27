# Contributing

The linter catches a key that disagrees with its own explanation. It does not judge whether the explanation is right, and a change that makes it pretend otherwise will be refused.

## Running things

```bash
npm test
node bin/mcq-bank-lint.js your-bank.json
```

## Adding a check

1. Put it in `src/lint.js`, push to `errors` or `warnings` with a `check` name that says what it looked at.
2. Add tests with a fixture that fails and one that passes. A check that only has a failing fixture tends to be over-eager.
3. If the check can be wrong on a legitimate question, it needs a documented suppression path (`--allow-file` with a reason), not a silent exemption.
4. Update the README's "what it checks" and "known limits" sections in the same commit.

## Reporting a false positive

Open an issue with the question id, the bank, and the check name. A false positive that cannot be fixed belongs in the documented-suppressions section of the README, with the reason written down.

## Rules

- No dependencies, no network access.
- No question content from another project; fixtures are invented and small.
