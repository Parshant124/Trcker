import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
test('health and missing route', async () => {
 const server = createApp().listen(0, '127.0.0.1');
 try {
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const response = await fetch(`${base}/api/v1/health`);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.database, 'not configured');
  assert.equal((await fetch(`${base}/missing`)).status, 404);
 } finally { await new Promise(resolve => server.close(resolve)); }
});
