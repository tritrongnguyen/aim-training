# Run log: generate-api-tests on mock_server

Target: `mock_server/src/app.js` (routes `/health`, `/api/items`, `/api/items/:id`)
Existing tests: `mock_server/test/app.test.js` (4 cases)
Output: `mock_server/test/items-edge.test.js`
Command: `npm --prefix mock_server test`

## 1. Read and case table

Read `src/app.js` and `test/app.test.js`. The handler for `/api/items/:id` uses `Number(req.params.id)` and returns 404 when nothing matches. The app sets no error handler, so Express's default error responses apply.

| Case | Expected | Source |
|---|---|---|
| GET /api/items/0 | 404 | code |
| GET /api/items/-1 | 404 | code |
| GET /api/items/abc | 404 (`Number("abc")` is `NaN`) | code |
| GET /api/items/1 | 200, JSON `{id, name}` | code |
| GET /api/nope | 404 | code (Express default) |
| POST /health with malformed JSON | 400 | code (`express.json`) |
| Error body is JSON | `application/json` | **assumption** |

## 2. First run: 8 pass, 2 fail

```
✖ unknown route returns 404 with a JSON error body
  The input did not match the regular expression /application\/json/.
  'text/html; charset=utf-8'
✖ malformed JSON body returns 400 with a JSON error body
  The input did not match the regular expression /application\/json/.
  'text/html; charset=utf-8'
ℹ tests 10   ℹ pass 8   ℹ fail 2
```

The stack trace for the malformed body (`SyntaxError ... type: 'entity.parse.failed'`) is Express logging the error. It is expected and is not a test failure.

## 3. Fix loop

**Failure 1: unknown route returns 404 with a JSON error body**
- Evidence: status was 404, but `content-type` was `text/html; charset=utf-8`.
- Classification: **wrong expectation**. The app defines no JSON error format, so the framework's HTML page is what it actually returns.
- Change: assert the status code only. Renamed the test to `unknown route returns 404`.

**Failure 2: malformed JSON body returns 400 with a JSON error body**
- Evidence: status was 400 (correct), but the content type was HTML.
- Classification: **wrong expectation**, same cause as failure 1.
- Change: assert the status code only. Renamed the test to `malformed JSON body returns 400`.

Both changes add a comment saying the app defines no error format and the tests check only the status code.

I did not change `src/app.js`. The skill says to report code problems, not to fix the source.

## 4. Second run: 10 pass, 0 fail

```
✔ GET /health returns ok
✔ GET /api/items returns the item list
✔ GET /api/items/:id returns one item
✔ GET /api/items/:id returns 404 for unknown id
✔ GET /api/items/0 returns 404
✔ GET /api/items/-1 returns 404
✔ GET /api/items/abc returns 404
✔ GET /api/items/1 returns the item as JSON
✔ unknown route returns 404
✔ malformed JSON body returns 400
ℹ tests 10   ℹ pass 10   ℹ fail 0
```

## 5. Report

```
File: mock_server/test/items-edge.test.js
Cases: 6 new (10 in the suite)   Pass: 10   Fail: 0
```

**Fix loop:** 2 failures, both classified as wrong expectations, both fixed in the test. 2 rounds in total.

**Defects:** none found.

**Open questions:**
- The API has no JSON error format. Errors return Express's HTML page. Should unknown routes and bad JSON return JSON, such as `{ "error": "..." }`? If yes, that is a code change, and the tests should then assert the JSON body again.
- Should `/api/items/1.5` return 404 or 400? The code returns 404 by accident, because `1.5` matches no id. No requirement covers it, so no test was written for it.
