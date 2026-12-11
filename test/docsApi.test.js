import test from 'node:test';
import assert from 'node:assert/strict';
import { installChrome, jsonResponse } from './fakeChrome.js';
import { buildReplaceRequests, getDocument, replaceRange } from '../src/docsApi.js';

test('a 401 removes the cached token and retries once with a fresh one', async () => {
  const { calls } = installChrome({ tokens: ['old', 'new'] });
  const seen = [];
  const fetchFn = async (_url, init) => {
    seen.push(init.headers.Authorization);
    return seen.length === 1 ? jsonResponse(401, {}) : jsonResponse(200, { revisionId: 'r1' });
  };
  assert.deepEqual(await getDocument('d1', fetchFn), { revisionId: 'r1' });
  assert.deepEqual(seen, ['Bearer old', 'Bearer new']);
  assert.deepEqual(calls.removed, ['old']);
});

test('a second 401 is an error, not a loop', async () => {
  installChrome({ tokens: ['a', 'b'] });
  await assert.rejects(getDocument('d1', async () => jsonResponse(401, {})), { status: 401 });
});

test('replaceRange sends delete then insert with requiredRevisionId', async () => {
  installChrome();
  let body;
  const fetchFn = async (url, init) => { body = JSON.parse(init.body); return jsonResponse(200, {}); };
  assert.equal(await replaceRange('d1', 'rev7', 5, 9, 'new', fetchFn), true);
  assert.deepEqual(body.requests, buildReplaceRequests(5, 9, 'new'));
  assert.equal(body.writeControl.requiredRevisionId, 'rev7');
});

test('an empty replacement only deletes', () => {
  assert.equal(buildReplaceRequests(5, 9, '').length, 1);
});

test('a revision mismatch returns false so the caller rescans', async () => {
  installChrome();
  const fetchFn = async () => jsonResponse(400, { error: { status: 'FAILED_PRECONDITION' } });
  assert.equal(await replaceRange('d1', 'old', 1, 2, 'x', fetchFn), false);
});

test('other failures throw', async () => {
  installChrome();
  await assert.rejects(replaceRange('d1', 'r', 1, 2, 'x', async () => jsonResponse(500, {})), { status: 500 });
});
