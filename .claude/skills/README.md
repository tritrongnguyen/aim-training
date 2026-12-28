# Skill registry

Skills are managed like code. Each skill has an owner, a version and a sunset date. Each skill folder has a `CHANGELOG.md`.

| Skill | Owner | Version | Sunset | Scripts | Status |
|---|---|---|---|---|---|
| java-code-review | tritrongnguyen | 1.1.0 | 2027-06-30 | none | active, evaluation failing (see eval results) |
| mock-server-test | tritrongnguyen | 1.1.0 | 2027-06-30 | `scripts/check-env.sh` | active |
| jmx-review | tritrongnguyen | 1.1.0 | 2027-06-30 | `scripts/check_jmx.py` | active |
| generate-api-tests | tritrongnguyen | 1.0.0 | 2027-06-30 | none | active |

## Policy

- **Owner:** the person who reviews changes to the skill and answers for its behaviour. Owner is set in `metadata.owner` in SKILL.md.
- **Version (SemVer):**
  - MAJOR: changes what the skill accepts or rejects, or removes a permission or a step users rely on.
  - MINOR: adds a capability, a case, or a check.
  - PATCH: wording or fixes that do not change results.
- **Sunset:** the date after which the skill should be removed or renewed. It is set in `metadata.sunset`. Renewing it requires a PR that shows evaluation results and moves the date forward. A skill past its sunset date is marked `expired` here and is not used for new work.
- **Permissions:** every change to `allowed-tools` must be listed in the PR with a reason, following the Permissions table in the skill.
- **Evaluation:** a PR that changes behaviour must include results for the skill's checks. Results for this release are in `skill_result/skill-governance/eval-results.md`.
- **Changelog:** every version bump gets an entry in the skill's `CHANGELOG.md`.

Claude Code ignores `metadata` when it loads a skill. The fields are for people and tooling that read this registry.
