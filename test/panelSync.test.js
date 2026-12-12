import test from 'node:test';
import assert from 'node:assert/strict';
import { findClosed } from '../src/panelSync.js';

const item = (id, commentId) => ({ suggestion: { id }, commentId });

test('findClosed returns items whose comment is resolved, deleted or gone, and dismisses them', async () => {
  const dismissed = [];
  const drive = { listComments: async () => [{ id: 'c1' }, { id: 'c2', resolved: true }, { id: 'c3', deleted: true }] };
  const store = { addDismissed: async (_doc, id) => dismissed.push(id) };
  const items = [item('a', 'c1'), item('b', 'c2'), item('c', 'c3'), item('d', 'c4')];
  const closed = await findClosed({ docId: 'd1', drive, store }, items);
  assert.deepEqual(closed.map((i) => i.suggestion.id), ['b', 'c', 'd']);
  assert.deepEqual(dismissed, ['b', 'c', 'd']);
});
