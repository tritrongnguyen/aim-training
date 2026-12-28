---
name: jmx-review
description: Review an Apache JMeter test plan (.jmx file, which is XML) for load-testing mistakes. Use this when the user attaches, names, or pastes a .jmx file or JMeter XML, or asks to review, audit, check, or fix a JMeter test plan or script, even with short requests like "jmx này ổn không", "check test plan này giúp mình", or "review file jmeter". It checks thread groups and ramp-up, loops that never end, missing timers (think time), missing response assertions, hardcoded hosts and passwords, and listeners left on during runs. Do NOT use it for general questions about load testing or performance testing (for example "load testing là gì", "khác gì stress test", "nên đo gì"), for comparing tools such as JMeter, k6 or Gatling, for explaining how JMeter works, or for writing a new test plan from scratch. Answer those questions directly without this skill.
allowed-tools: Bash(python3 .claude/skills/jmx-review/scripts/check_jmx.py:*) Read
metadata:
  owner: "tritrongnguyen"
  version: "1.1.0"
  sunset: "2027-06-30"
---

# JMX Review

Review a JMeter `.jmx` file for mistakes that make a load test misleading: wrong load shape, failures that count as passes, secrets in the file, or leftover debug listeners.

## Workflow

1. **Confirm you have the file.** If the user only pasted a description, ask for the `.jmx` content or its path. Do not guess the plan's structure.

2. **Run the structural check.** Use the path to the file:
   ```bash
   python3 .claude/skills/jmx-review/scripts/check_jmx.py <path/to/plan.jmx>
   ```
   The script only reads the file. It prints a summary and tagged findings. A "not well-formed XML" or "Root element" message means the file is broken. Report that and stop.

3. **Read the plan for context the script cannot see.** Check what the test is meant to prove: the number of users, the ramp-up, the duration, and which endpoints it hits. Mention a mismatch only when you can point to a specific value in the file.

4. **Add judgment where the script is blind.** Examples: a think-time value that is far too short for the workflow, an assertion that only checks the HTTP status and not the body, or a parameter that is read from a CSV but never used. Only report what you can see in the file.

5. **Write the report.**
   - One paragraph: what the plan tests and the overall risk (for example, "a test that would report false passes").
   - Findings, highest severity first, each on its own line in this form:
     `[Major] <thread group or element name>: <problem>. Fix: <concrete change in the .jmx or in the run setup>`
   - Use the severity tags from the script: `[Major]` for results that can be wrong or unsafe to share, `[Minor]` for realism or cost problems.
   - Close with "Open questions" for anything that depends on information outside the file, such as the expected peak load.
   - If the script reports no findings and your reading finds none, say so plainly.

## Permissions

The skill pre-approves only the commands below. Anything else still asks for permission.

| Permission | Why it is needed |
|---|---|
| `Bash(python3 .claude/skills/jmx-review/scripts/check_jmx.py:*)` | Step 2. Runs the structural check. The script only parses the XML and prints results, with no network access and no writes. The wildcard covers the path to the user's `.jmx` file. |
| `Read` | Step 3 and 4. Reads the `.jmx` file to check context the script cannot see. |

Not granted: editing or writing files, running JMeter, or any other shell command. The grant lasts only for the turn that invokes this skill.

## Limits

- Never run JMeter or start the load test. This skill reviews the file only.
- Do not claim the test "will fail" or "will pass" under load. You can only say the plan is set up in a risky way.
- Never print real secrets back in full. If a password literal is found, say which element holds it and recommend a variable or a properties file.
- The script finds a secret by element name: `password`, `secret`, `token`, or `api_key`. It can miss secrets stored under other names, so check the plan by eye for values such as login payloads.
