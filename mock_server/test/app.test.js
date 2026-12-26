const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');

let server;
let base;

// Port 0 lets the OS pick a free port, so the tests never depend on PORT.
before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => new Promise((resolve) => server.close(resolve)));

test('GET /health returns ok', async () => {
  const res = await fetch(`${base}/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('GET /api/items returns the item list', async () => {
  const res = await fetch(`${base}/api/items`);
  assert.equal(res.status, 200);
  const items = await res.json();
  assert.equal(items.length, 2);
});

test('GET /api/items/:id returns one item', async () => {
  const res = await fetch(`${base}/api/items/2`);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).name, 'Mouse');
});

test('GET /api/items/:id returns 404 for unknown id', async () => {
  const res = await fetch(`${base}/api/items/999`);
  assert.equal(res.status, 404);
});
