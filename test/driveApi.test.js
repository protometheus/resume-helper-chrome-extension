import test from 'node:test';
import assert from 'node:assert/strict';
import { installChrome, jsonResponse } from './fakeChrome.js';
import { createComment, deleteComment, listComments, resolveComment } from '../src/driveApi.js';

test('listComments follows nextPageToken and asks for deleted comments', async () => {
  installChrome({ tokens: ['t', 't'] });
  const urls = [];
  const fetchFn = async (url) => {
    urls.push(new URL(url));
    return urls.length === 1
      ? jsonResponse(200, { comments: [{ id: 'c1' }], nextPageToken: 'p2' })
      : jsonResponse(200, { comments: [{ id: 'c2' }] });
  };
  assert.deepEqual(await listComments('d1', fetchFn), [{ id: 'c1' }, { id: 'c2' }]);
  assert.equal(urls[0].pathname, '/drive/v3/files/d1/comments');
  assert.equal(urls[0].searchParams.get('includeDeleted'), 'true');
  assert.equal(urls[0].searchParams.get('pageToken'), null);
  assert.equal(urls[1].searchParams.get('pageToken'), 'p2');
});

test('createComment posts the content and quote and returns the new id', async () => {
  installChrome({ tokens: ['t'] });
  let sent;
  const fetchFn = async (url, init) => {
    sent = { url, init };
    return jsonResponse(200, { id: 'c9' });
  };
  const quote = { mimeType: 'text/plain', value: 'x' };
  assert.equal(await createComment('d1', { content: 'hello', quotedFileContent: quote }, fetchFn), 'c9');
  assert.equal(sent.init.method, 'POST');
  assert.equal(sent.init.headers.Authorization, 'Bearer t');
  assert.deepEqual(JSON.parse(sent.init.body), { content: 'hello', quotedFileContent: quote });
  assert.match(sent.url, /\/files\/d1\/comments\?fields=id$/);
});

test('a 401 is retried once with a fresh token', async () => {
  const { calls } = installChrome({ tokens: ['old', 'new'] });
  let n = 0;
  const fetchFn = async () => (++n === 1 ? jsonResponse(401, {}) : jsonResponse(200, { comments: [] }));
  assert.deepEqual(await listComments('d1', fetchFn), []);
  assert.deepEqual(calls.removed, ['old']);
});

test('a 403 gives a generic message to sign in again', async () => {
  installChrome();
  await assert.rejects(listComments('d1', async () => jsonResponse(403, { error: 'secret' })), {
    status: 403,
    message: /sign out and sign in again/,
  });
});

test('resolveComment replies with the resolve action', async () => {
  installChrome({ tokens: ['t'] });
  let sent;
  const fetchFn = async (url, init) => {
    sent = { url, init };
    return jsonResponse(200, { id: 'r1' });
  };
  await resolveComment('d1', 'c9', fetchFn);
  assert.equal(new URL(sent.url).pathname, '/drive/v3/files/d1/comments/c9/replies');
  assert.equal(sent.init.method, 'POST');
  assert.deepEqual(JSON.parse(sent.init.body), { action: 'resolve' });
});

test('deleteComment sends DELETE and accepts an empty 204', async () => {
  installChrome({ tokens: ['t'] });
  let sent;
  const fetchFn = async (url, init) => {
    sent = { url, init };
    return { ok: true, status: 204 };
  };
  await deleteComment('d1', 'c9', fetchFn);
  assert.equal(new URL(sent.url).pathname, '/drive/v3/files/d1/comments/c9');
  assert.equal(sent.init.method, 'DELETE');
});
