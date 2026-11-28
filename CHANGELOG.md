# Changelog

## 0.5.9

- README completed for a reviewer who has never seen the repository: a link to
  CONTRIBUTING.md with the one rule that matters for that project, and, in the
  kit, an explicit "what it does not do" section (it does not prove the content
  is right, it ships no server-side key, it does not fix mixed-direction text, and
  a subject teacher's signature is a separate step nobody has done yet).

## 0.5.8

- STATUS.md: three claims corrected after checking them against the tests rather
  than against memory — the review rounds are described without a count that
  reads wrong, the coverage table is marked as hand-written and not test-checked
  (only the timeline is), and the linter's README check is described as what it
  is: an undocumented export fails the suite.

## 0.5.7

- `STATUS.md`: a short page saying where the repository actually stands — what
  was verified and how, who has reviewed it, what is not verified, and what is
  waiting on a decision. It exists so the README review is a two-minute read
  instead of a reconstruction from the changelog and the findings files. Linked
  from the top of the README.
- `test/docs-truth.test.js` now also fails if the version on that page and the
  version in `package.json` disagree.

## 0.5.6

- `test/docs-truth.test.js`: the suite now fails if any document outside the
  changelog and the review findings states a test count. A count written into
  prose goes stale the next time a test is added, and a stale number in a release
  checklist is a claim nobody rechecks.
- RELEASE_CHECKLIST.md: the test-count line no longer carries a number; it says
  `npm test` passes and that the CI log is the authority.

## 0.5.5

- README: a short "Part of a set" section naming the three sibling tools.
## 0.5.4

- README gains an "As a library" section documenting `lintBank`,
  `applyAllowance`, `formatReport` and `normalise`; `numbersIn` is internal now
  instead of accidentally exported.
- `test/readme-covers-api.test.js` keeps the README and the exports in step.
## 0.5.3

- `test/docs-links.test.js`: every relative link in the documentation must point
  at a file that exists. Tests 46/46.
## 0.5.2

- Fixed: an allowance file whose object had no `allow` list was silently treated
  as an empty allowance instead of being refused. It is a usage error now.
- Tests 45/45: every shape check against a broken question, the CLI error paths
  (missing bank, unreadable bank, bad allowance file) and the warning path.
## 0.5.1

- `--version` and `--help` on the CLI, with one usage string used everywhere.
- `CONTRIBUTING.md`: how to add a check so it does not become over-eager, and
  what to do with a false positive.
- CI matrix now runs Node 20, 22 and 24. Tests 26/26.
## 0.5.0

- `--max-warnings N`: warnings are still warnings by default, but a build can
  now fail on more than a budget of them. A non-numeric budget is a usage
  error. Exit codes are documented in the README: 0 within budget, 1 an error
  or too many warnings, 2 bad usage.
- Tests 24/24, including a bank that warns and one that does not.
## 0.4.2

- `RELEASE_CHECKLIST.md`: what has to happen before the first tag, split into
  before, at, and after, with the repository-specific gates underneath.
- `docs/RELEASE_NOTES_DRAFT.md`: draft first-release notes for Omar to read
  next to the README, including a plain "what it does not do" section. Draft
  only: nothing is tagged or published.
- README real-bank example refreshed: the bank is now 241 questions (155 with a
  numeric answer) and runs with no allowances, because the three cases that
  needed one were fixed at the source.
## 0.4.1

- README consistency: the trailing "MIT licensed" line became a License
  section, with the scope stated plainly (no question content, no network
  access). No code change.
## 0.4.0

- Documented suppressions: `--allow-file` (or the `allow-file` action input) takes
  a JSON list of `{ id, check, reason }` entries. The reason is required, an
  entry that suppresses nothing is reported as `unused-allowance`, and the
  report counts what was hidden.
- `--format json` (or the `format` action input) emits errors, warnings,
  suppressed count and stats as JSON, so another tool can read the result
  instead of parsing text.
- Library: `applyAllowance` is exported, and `lintBank` accepts `allow`.
- Driven by a real case: running the linter against thanaweya-mcq-kit flagged
  `math-alg-005`, where the explanation solves for x = 7 and then states y = 3.
  The key is correct; the last-number heuristic is not, and it now has a place
  to say so with a reason attached.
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
