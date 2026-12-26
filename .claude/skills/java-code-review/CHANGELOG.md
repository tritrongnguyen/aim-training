# Changelog: java-code-review

## 1.1.0 (2026-12-26)
- Description: triggers on short pasted snippets and on questions such as "is this thread-safe?". Excludes writing new Java code, explaining concepts, and other languages.
- Report format: each finding is its own `### [Severity]` heading. Removed group headings such as `## Critical`, which made clean code look like it had findings.
- Clean-code guidance: enum `==`, try-with-resources and similar idioms are not findings.
- Added `allowed-tools: Read Grep Glob` and a Permissions table.
- Added governance metadata: owner, version, sunset.
- Known issue: trigger evaluation is not passing yet. 0 of 2 should-trigger prompts activated the skill, and one review run did not follow the `### [Severity]` heading format. See `skill_result/skill-governance/eval-results.md`.

## 1.0.0 (date not recorded)
- First version: security, correctness, resource, exception, concurrency, performance and design checks; severity levels; report format; one example.
