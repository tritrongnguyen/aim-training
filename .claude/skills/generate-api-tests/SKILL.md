---
name: generate-api-tests
description: Generate and run node:test unit tests for an Express or Node.js HTTP API, covering routes, status codes, input validation, error paths and edge values, then fix the tests until they pass for the right reasons. Use this when the user asks to write, generate, add, or expand test cases or unit tests for an endpoint, route, or Express file, or asks for edge-case or negative tests for an API, even if they only say "viết test cho API này". Do NOT use it to review existing tests, to only run the existing suite (use mock-server-test), or for Java or JMeter tests.
allowed-tools: Read Grep Glob Write Edit Bash(npm --prefix mock_server test)
metadata:
  owner: "tritrongnguyen"
  version: "1.0.0"
  sunset: "2027-06-30"
---

# Generate API Tests

Write tests that would catch a real break in the API, run them, and fix the tests when they are wrong. The goal is a suite that is correct and useful, not a suite that is green.

## Principles

- **Test the contract, not the implementation.** Assert the status code, the response shape, and the values a client depends on. Do not assert internal variables or call order.
- **One behavior per test.** The test name states the behavior, for example `GET /api/items/0 returns 404`.
- **A test must be able to fail.** Assert exact values. `assert.ok(res)` proves nothing.
- **Do not change the source code to make a test pass.** This skill writes tests. If the code is wrong, report it.
- **Do not weaken an assertion until it passes** without knowing why it failed.
- **Do not delete a failing test** to get a green run.

## Workflow

1. **Read the target and its tests.** Read the route file and the existing tests in `test/`. Note the framework (`node:test` with `node:assert/strict`), how the app is built (`createApp()`), and how the server is started (port 0). Grep for the route name so you do not duplicate a test that already exists.

2. **Write the case table before any code.** For each route, list:
   - the happy path,
   - each branch in the handler (read the code, do not guess),
   - invalid input: non-numeric, zero, negative, missing, malformed body,
   - unknown routes and unsupported methods,
   - boundary values.

   For each row, write the expected status and body, and where the expectation comes from: `code` (you read the branch), `spec` (a README or requirement says so), or `assumption`. Any `assumption` row must be checked in step 5 or reported as an open question.

3. **Write one new test file** named after the target, for example `test/items-edge.test.js`. Follow the existing pattern: start the app on port 0 in `before`, close it in `after`, and use `fetch` against `127.0.0.1`. No `sleep`, no shared mutable state between tests, no real credentials, and no network calls outside localhost.

4. **Run the suite.** Run `npm --prefix mock_server test`. Run the whole suite, not only the new file, so that new tests cannot break old ones.

5. **Fix loop for each failure.** Work through every failing test as follows:
   a. **Read the evidence.** Get the full assertion message and the actual response: status, `content-type`, and body. Do not guess from the test name.
   b. **Classify the failure:**
      - *Wrong expectation*: the test assumed something the framework or the code does not do. Fix the test so it asserts what the code guarantees. Example: Express returns an HTML error page by default, so a test that expects a JSON body should assert the status code instead.
      - *Test bug*: typo, wrong URL, a missing `await`. Fix the test.
      - *Real defect*: the code breaks a behavior that a spec or the README requires. Do not fix the source here. Keep the test asserting the required behavior and report it as a defect.
      - *Unknown requirement*: the code has no spec for this behavior. Keep only what is certain (for example, the status code) and list the rest as an open question.
   c. **Re-run the whole suite** after each change. Stop after 3 rounds. If failures remain, report them with the evidence instead of trying more guesses.

6. **Report.** Give the file path, the number of cases, the pass and fail counts, and the case table with results. Then list the fix loop: for each failure, the classification and the change you made. End with defects and open questions. Do not claim a test "covers" something you did not check.

## Good and bad tests

- Good: `assert.equal(res.status, 404)` after `GET /api/items/999`, because it fails if the handler is removed.
- Bad: `assert.ok(await res.text())`, because it passes for almost any response.
- Good: asserting that `/api/items/abc` returns 404, because the handler uses `Number(req.params.id)`, so `NaN` finds nothing.
- Bad: asserting an exact error message the code never sets.

## Output format

```
File: mock_server/test/<name>.test.js
Cases: N   Pass: P   Fail: F
| Case | Expected | Source | Result |
...
Fix loop:
- <test name>: <classification>. Change: <what you changed and why>.
Defects: ...
Open questions: ...
```
