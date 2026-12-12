import test from 'node:test';
import assert from 'node:assert/strict';
import { installChrome } from './fakeChrome.js';
import * as store from '../src/store.js';
import { createActions } from '../src/suggestionActions.js';

const DOC = { body: { content: [{ paragraph: { elements: [{ startIndex: 1, textRun: { content: 'Responsible for APIs\n' } }] } }] } };
const item = { commentId: 'c1', suggestion: { id: 's1', start: 0, original: 'Responsible for', replacement: 'Led' } };

function setup() {
  installChrome();
  const log = [];
  const docs = { getDocument: async () => DOC, batchUpdate: async (_id, requests) => log.push(['batch', requests.length]) };
  const drive = {
    resolveComment: async (_id, commentId) => log.push(['resolve', commentId]),
    deleteComment: async (_id, commentId) => log.push(['delete', commentId]),
  };
  return { log, actions: createActions({ docId: 'd1', docs, drive, store }) };
}

test('apply edits the doc, then dismisses the suggestion and deletes its comment', async () => {
  const { actions, log } = setup();
  await actions.apply(item);
  assert.deepEqual(log, [['batch', 2], ['delete', 'c1']]);
  assert.deepEqual(await store.getDismissed('d1'), ['s1']);
});

test('a failed comment delete after the edit is not an error, so a retry cannot double-apply', async () => {
  installChrome();
  const docs = { getDocument: async () => DOC, batchUpdate: async () => {} };
  const drive = { deleteComment: async () => { throw new Error('Google request failed (500).'); } };
  await createActions({ docId: 'd1', docs, drive, store }).apply(item);
  assert.deepEqual(await store.getDismissed('d1'), ['s1']);
});

test('dismiss leaves the doc text alone', async () => {
  const { actions, log } = setup();
  await actions.dismiss(item);
  assert.deepEqual(log, [['resolve', 'c1']]);
  assert.deepEqual(await store.getDismissed('d1'), ['s1']);
});

test('apply to text that changed edits nothing and keeps the suggestion', async () => {
  const { actions, log } = setup();
  await assert.rejects(actions.apply({ ...item, suggestion: { ...item.suggestion, original: 'Managed' } }));
  assert.deepEqual(log, []);
  assert.deepEqual(await store.getDismissed('d1'), []);
});
