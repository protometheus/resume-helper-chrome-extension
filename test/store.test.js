import test from 'node:test';
import assert from 'node:assert/strict';
import { installChrome } from './fakeChrome.js';
import * as store from '../src/store.js';

test('dismissed ids and prompt dismissals persist per doc, nothing else', async () => {
  const { session } = installChrome();
  await store.addDismissed('d1', 'a');
  await store.addDismissed('d1', 'a');
  await store.addDismissed('d1', 'b');
  await store.dismissPrompt('d1');
  assert.deepEqual(await store.getDismissed('d1'), ['a', 'b']);
  assert.deepEqual(await store.getDismissed('d2'), []);
  assert.equal(await store.isPromptDismissed('d1'), true);
  assert.equal(await store.isPromptDismissed('d2'), false);
  assert.deepEqual(Object.keys(session).sort(), ['dismissed:d1', 'prompt:d1']);
});

test('posted comment ids map to suggestion ids per doc', async () => {
  const { session } = installChrome();
  await store.recordPosted('d1', 'c1', 'a');
  await store.recordPosted('d1', 'c2', 'b');
  assert.deepEqual(await store.getPosted('d1'), { c1: 'a', c2: 'b' });
  assert.deepEqual(await store.getPosted('d2'), {});
  assert.deepEqual(Object.keys(session), ['posted:d1']);
});
