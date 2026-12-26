# Evaluation results: skill governance release

Date: 2026-12-26
Branch: `chore/skill-governance`
Scope: owner, version and sunset metadata for four skills, changelogs, registry at `.claude/skills/README.md`.

## Summary

| Skill | Check | Result | Status |
|---|---|---|---|
| mock-server-test | `check-env.sh` on `mock_server/.env` | OK (PORT set) | pass |
| mock-server-test | `npm --prefix mock_server test` | 10 / 10 pass | pass |
| generate-api-tests | same suite (includes its 6 generated cases) | 10 / 10 pass | pass |
| jmx-review | `check_jmx.py` on `fixtures/bad.jmx` | 3 Major, 4 Minor, as expected | pass |
| jmx-review | `check_jmx.py` on `fixtures/ok.jmx` | no findings, as expected | pass |
| java-code-review | unit tests for the runner (`skill_tests/tests`) | 9 / 9 pass | pass |
| java-code-review | trigger: should activate (2 cases) | **0 / 2 activated** | **fail** |
| java-code-review | trigger: should not activate (2 cases) | 2 / 2 correct | pass |
| java-code-review | review, `vuln_sql_injection.java`, baseline | pass | pass |
| java-code-review | review, `vuln_sql_injection.java`, with skill | **fail** | **fail** |
| java-code-review | review, `clean_repository.java`, both configs | pass | pass |

**Verdict:** the governance changes are in place, but `java-code-review` does not pass its evaluation. The skill's version is 1.1.0, and its registry status is "evaluation failing". Do not treat this release as passing for that skill.

Sample size is one run per case. These numbers are not enough to make a statistical claim.

## java-code-review: details

Command: `python3 skill_tests/run.py --runs 1 --budget 0.3`
Raw output: `skill_result/skill-governance/java-eval-run.log`

### Trigger

| Case | Should activate | Activated | Result |
|---|---|---|---|
| should-1: review a PR with a SQL concatenation method | yes | no | WRONG |
| should-2: thread-safety of a `static SimpleDateFormat` | yes | no | WRONG |
| not-1: explain ArrayList vs LinkedList | no | no | OK |
| not-2: review a Python function | no | no | OK |

Precision: not applicable (no activations). Recall: 0 / 2. Accuracy: 2 / 4.

Cause, as far as this run shows: Claude answered both short prompts directly and did not call the skill, even though the skill appeared in the session's skill list. The description was changed in 1.1.0 to cover short snippets, but that change did not make the trigger fire. An earlier prompt with a single-line SQL snippet also did not trigger the skill in an earlier session.

### Review: `vuln_sql_injection.java` with skill

- Skill was called: yes.
- Check "mentions injection / concatenation": pass. The answer identifies the SQL injection and gives a parameterized fix.
- Check "at least 1 high-severity finding": **fail**, found 0.

Cause: the answer wrote the finding as `**1. SQL injection (critical).**`, a bold line, not the `### [Critical] ...` heading the skill's format requires. The grader counts only `[Critical]`, `**critical**` and headings, so it did not count this line. The content is correct. The format rule was not followed. The grader was not changed to make this pass, because the heading format is part of the skill's contract.

### Review: `clean_repository.java`

Both configurations pass. With the skill, the answer reports no high-severity findings.

## Other skills

- `mock-server-test`, `generate-api-tests`, `jmx-review`: functional checks pass. These skills have no trigger evaluation yet. Their description changes in this release are not measured here.

## Limits

- One run per case. A run-to-run difference can change any single result.
- The review grader uses regular expressions. It checks topics and severity markers, not the quality of the fix.
- The trigger evaluation covers only four prompts for one skill.

## What would close the java-code-review failure

1. Trigger: make the description match the prompt shape that fails (a short question about a Java method), then rerun the four trigger cases over several runs.
2. Format: strengthen the format rule in SKILL.md or add a single worked example of the heading, then rerun the review cases.
3. Record the results in this file and move the version and status in the registry.
