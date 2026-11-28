# Where this stands

As of 28 November 2026. Version 0.5.7. **No tag, no release, no visibility change.**

## Verified, and how

- The suite passes locally and in CI on Node 20, 22 and 24 (CI run 46084597029 on commit dede1dd0). The CI log carries the count.
- The audit runs against a real bank, not a fixture, and the example in the README is executed by a test so the documented command cannot rot.
- Exit codes are tested, because this tool is meant to sit in CI and a wrong exit code silently passes a bad bank.
- Documented suppressions are tested both ways: an unused suppression is reported, and a suppression without a reason is rejected.

## Reviewed by a person

- Written and checked by the author. The rules it enforces were shaped by real errors found in the question bank, and those cases are in the tests.

## Not verified

- **It audits the key against the explanation, not the physics, chemistry, biology or mathematics.** A question where both the key and the explanation are wrong in the same way passes. That is exactly what a subject teacher is for.
- It does not check curriculum alignment, difficulty labels against real difficulty, or wording quality.

## Cross-repo truth

The register row in the Central KB carries the same version, commit and CI run as this page. If they disagree, the repository is right.

## Pending decisions

- **Tag and release are gated on Omar's review of the README and the release notes.** Nothing is tagged; no GitHub Release exists; visibility is unchanged.
- No npm publish unless Omar asks for it. A tag is not a publish.

## What this page is not

It is not a release announcement and it is not a quality claim. It is the shortest honest answer to "where does this actually stand", written so the reviewer does not have to reconstruct it from the changelog and the findings files.
