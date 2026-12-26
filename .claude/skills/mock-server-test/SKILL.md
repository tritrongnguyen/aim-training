---
name: mock-server-test
description: Run the unit tests for the Express mock server in mock_server/ (the project's mock API with /health and /api/items routes). Use this whenever the user asks to run, check, or verify the mock server tests, unit tests for mock_server, or whether the mock server works, even if they only say "chạy test server" or "test mock server". The skill first checks that mock_server/.env defines PORT, and rejects the run if it does not.
---

# Mock Server Test

Runs the unit tests in `mock_server/` only after confirming its `.env` configures a port.

## Workflow

1. **Check the environment first.** From the repository root, run:
   ```bash
   .claude/skills/mock-server-test/scripts/check-env.sh
   ```
   - Exit code 1 (`REJECT: ...`): **stop. Do not run the tests.** Tell the user the reason from the output and how to fix it, for example: add `PORT=3000` to `mock_server/.env`. Do not add the line yourself or pick a port for them, because the port is their choice.
   - Exit code 0 (`OK: ...`): go on to step 2.

2. **Install dependencies if needed.** If `mock_server/node_modules/` does not exist, run `npm install` in `mock_server/`.

3. **Run the tests.** In `mock_server/`, run `npm test`. The tests use port 0, so they do not depend on the PORT value.

4. **Report the result.** Give the counts of passing and failing tests. For each failure, quote the test name and the assertion message. If you changed no code, do not claim you fixed anything.

## Notes

- Never edit `mock_server/.env` as part of this skill. Only report what is missing.
- `npm start` needs PORT too, but this skill does not start the server.
