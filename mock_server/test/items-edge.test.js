const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

let server;
let base;

before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

test('GET /api/items/0 returns 404', async () => {
  const res = await fetch(`${base}/api/items/0`);
  assert.equal(res.status, 404);
});

test('GET /api/items/-1 returns 404', async () => {
  const res = await fetch(`${base}/api/items/-1`);
  assert.equal(res.status, 404);
});

test('GET /api/items/abc returns 404', async () => {
  const res = await fetch(`${base}/api/items/abc`);
  assert.equal(res.status, 404);
});

test('GET /api/items/1 returns the item as JSON', async () => {
  const res = await fetch(`${base}/api/items/1`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await res.json(), { id: 1, name: 'Keyboard' });
});

// The app defines no error format, so Express's default HTML response is used.
// These tests assert only the status code, which is the part the app guarantees.
test('unknown route returns 404', async () => {
  const res = await fetch(`${base}/api/nope`);
  assert.equal(res.status, 404);
});

test('malformed JSON body returns 400', async () => {
  const res = await fetch(`${base}/health`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{"broken": ',
  });
  assert.equal(res.status, 400);
});
