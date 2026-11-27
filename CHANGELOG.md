# Changelog

## 0.3.1

- Refresh the real-bank example in the README: the bank is now 227 questions
  (144 with a numeric answer), still 0 errors and 0 warnings.
## 0.3.0

- Support multi-answer questions (`type: "multi"` with `answerIndices`): shape
  checks, the key/explanation comparison and the "answer is never stated"
  warning all work per correct option.
- Found by running the linter against thanaweya-mcq-kit after that bank added
  multi-answer questions: it reported four false errors.
## 0.2.0

- Add `action.yml`, a composite GitHub Action so any repository can lint its
  question bank in CI with one step.
- Add CLI tests: exit 0 clean, 1 on a wrong key, 2 on bad usage.
## 0.1.0

- First release: shape checks and the answer-key audit, a CLI and a library entry
  point, and an example bank fixture.
