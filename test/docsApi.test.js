import test from 'node:test';
import assert from 'node:assert/strict';
import { installChrome, jsonResponse } from './fakeChrome.js';
import { batchUpdate, getDocument } from '../src/docsApi.js';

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

test('other failures throw a generic error without the response body', async () => {
  installChrome();
  await assert.rejects(getDocument('d1', async () => jsonResponse(500, { secret: 'x' })), {
    status: 500,
    message: 'Google request failed (500).',
  });
});

test('batchUpdate posts the requests to the document', async () => {
  installChrome();
  let sent;
  const fetchFn = async (url, init) => {
    sent = { url, init };
    return jsonResponse(200, {});
  };
  await batchUpdate('d1', [{ insertText: {} }], fetchFn);
  assert.equal(sent.url, 'https://docs.googleapis.com/v1/documents/d1:batchUpdate');
  assert.deepEqual(JSON.parse(sent.init.body), { requests: [{ insertText: {} }] });
});
