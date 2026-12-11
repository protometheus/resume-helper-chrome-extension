import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouter } from '../src/router.js';

const deps = (over = {}) => ({
  review: async (p) => ({ echoed: p }),
  store: { isPromptDismissed: async () => true, dismissPrompt: async () => {} },
  openPanel: async () => {},
  ...over,
});

test('routes review and prompt messages', async () => {
  const route = createRouter(deps());
  assert.deepEqual(await route({ type: 'review', payload: { text: 'a' } }), { ok: true, data: { echoed: { text: 'a' } } });
  assert.deepEqual(await route({ type: 'promptDismissed', docId: 'd' }), { ok: true, data: true });
});

test('open panel uses the sender tab; handler errors become replies', async () => {
  let tab;
  const route = createRouter(deps({ openPanel: async (id) => { tab = id; throw new Error('needs gesture'); } }));
  assert.deepEqual(await route({ type: 'openPanel' }, { tab: { id: 7 } }), { ok: false, error: 'needs gesture' });
  assert.equal(tab, 7);
});

test('unknown messages are rejected', async () => {
  assert.equal((await createRouter(deps())({ type: 'nope' })).ok, false);
});
