import test from 'node:test';
import assert from 'node:assert/strict';
import { installChrome } from './fakeChrome.js';
import * as store from '../src/store.js';
import { createScanner } from '../src/scanLoop.js';

const TEXT = 'Responsible for APIs\n';

const docs = {
  getDocument: async () => ({ body: { content: [{ paragraph: { elements: [{ startIndex: 1, textRun: { content: TEXT } }] } }] } }),
};

// A fake Drive: comments live in an array; deleted ones lose their content like the real API.
function fakeDrive() {
  const d = { comments: [], n: 0 };
  d.listComments = async () => d.comments.map((c) => (c.deleted ? { id: c.id, deleted: true } : { ...c }));
  d.createComment = async (_docId, { content }) => {
    d.n += 1;
    d.comments.push({ id: `c${d.n}`, content, resolved: false, deleted: false });
    return `c${d.n}`;
  };
  return d;
}

// A tiny rule engine: flags "Responsible for" unless its id was dismissed.
function fakeReview(log) {
  return async ({ text, targetRole, dismissed }) => {
    log.push({ targetRole, dismissed });
    const start = text.indexOf('Responsible for');
    const flagged = start >= 0 && !dismissed.includes('weak-1');
    const suggestions = flagged
      ? [{ id: 'weak-1', title: 'Weak opener', detail: 'd', start, end: start + 15, original: 'Responsible for', replacement: 'Led' }]
      : [];
    return { suggestions, score: 80 };
  };
}

function setup() {
  installChrome();
  const drive = fakeDrive();
  const log = [];
  const scanner = createScanner({ docId: 'd1', docs, drive, review: fakeReview(log), store });
  return { drive, log, scanner };
}

test('the first scan posts one comment per suggestion', async () => {
  const { scanner, drive } = setup();
  assert.deepEqual(await scanner.scan(), { added: 1, alreadyOpen: 0, score: 80 });
  assert.equal(drive.comments.length, 1);
  assert.match(drive.comments[0].content, /replace “Responsible for” with “Led”/);
});

test('a rescan does not post a comment that is still open', async () => {
  const { scanner, drive } = setup();
  await scanner.scan();
  assert.deepEqual(await scanner.scan(), { added: 0, alreadyOpen: 1, score: 80 });
  assert.equal(drive.comments.length, 1);
});

test('a resolved comment is a discard: not posted again and sent as dismissed', async () => {
  const { scanner, drive, log } = setup();
  await scanner.scan();
  drive.comments[0].resolved = true;
  assert.deepEqual(await scanner.scan(), { added: 0, alreadyOpen: 0, score: 80 });
  assert.deepEqual(log.at(-1).dismissed, ['weak-1']);
  assert.equal(drive.comments.length, 1);
});

test('a deleted comment is a discard, found through the saved comment map', async () => {
  const { scanner, drive } = setup();
  await scanner.scan();
  drive.comments[0].deleted = true;
  assert.deepEqual(await scanner.scan(), { added: 0, alreadyOpen: 0, score: 80 });
  assert.equal(drive.comments.length, 1);
});

test('comments from people are ignored', async () => {
  const { scanner, drive } = setup();
  drive.comments.push({ id: 'h1', content: 'Nice resume', resolved: true, deleted: false });
  assert.equal((await scanner.scan()).added, 1);
});

test('the target role is trimmed and passed to the review', async () => {
  const { scanner, log } = setup();
  await scanner.scan('  Backend engineer ');
  assert.equal(log[0].targetRole, 'Backend engineer');
});
