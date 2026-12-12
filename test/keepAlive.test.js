import test from 'node:test';
import assert from 'node:assert/strict';
import { whileAlive } from '../src/keepAlive.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('pings while the work runs and stops afterwards', async () => {
  let pings = 0;
  const out = await whileAlive(async () => { await sleep(55); return 'done'; }, () => { pings += 1; }, 10);
  assert.equal(out, 'done');
  const seen = pings;
  assert.ok(seen >= 3, `expected pings during the work, got ${seen}`);
  await sleep(30);
  assert.equal(pings, seen);
});

test('stops pinging when the work fails', async () => {
  let pings = 0;
  await assert.rejects(whileAlive(async () => { await sleep(25); throw new Error('boom'); }, () => { pings += 1; }, 10), /boom/);
  const seen = pings;
  await sleep(30);
  assert.equal(pings, seen);
});
