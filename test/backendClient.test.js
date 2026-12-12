import test from 'node:test';
import assert from 'node:assert/strict';
import { jsonResponse } from './fakeChrome.js';
import { BACKEND_URL, review } from '../src/backendClient.js';

test('posts JSON and omits empty optional fields', async () => {
  let call;
  const fetchFn = async (url, init) => { call = { url, init }; return jsonResponse(200, { suggestions: [], score: 90 }); };
  const out = await review({ text: 'hi', targetRole: '', dismissed: [] }, fetchFn);
  assert.equal(call.url, BACKEND_URL);
  assert.equal(call.init.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(call.init.body), { text: 'hi' });
  assert.equal(out.score, 90);
});

test('sends targetRole and dismissed when present', async () => {
  let body;
  await review({ text: 'x', targetRole: 'SRE', dismissed: ['a'] }, async (_u, init) => { body = JSON.parse(init.body); return jsonResponse(200, {}); });
  assert.deepEqual(body, { text: 'x', targetRole: 'SRE', dismissed: ['a'] });
});

test('a network failure says to start the backend', async () => {
  await assert.rejects(review({ text: 'x' }, async () => { throw new TypeError('fetch failed'); }), /Start job-board-backend/);
});

test('error statuses map to clear messages', async () => {
  await assert.rejects(review({ text: 'x' }, async () => jsonResponse(413, {})), /too large/);
  await assert.rejects(review({ text: 'x' }, async () => jsonResponse(403, {})), /origin/);
  await assert.rejects(review({ text: 'x' }, async () => jsonResponse(500, {})), /\(500\)/);
});

test('a slow backend gets a timeout message, with a deadline signal on the request', async () => {
  let signal;
  const slow = async (url, init) => { signal = init.signal; throw new DOMException('timed out', 'TimeoutError'); };
  await assert.rejects(review({ text: 'x' }, slow), /took too long/);
  assert.ok(signal instanceof AbortSignal);
});
