import test from 'node:test';
import assert from 'node:assert/strict';
import { installChrome } from './fakeChrome.js';
import * as store from '../src/store.js';
import { createScanner } from '../src/scanLoop.js';

function fakeDocs(initial) {
  const d = { text: initial, rev: 1, replaced: [], conflictNext: false };
  d.getDocument = async () => ({
    revisionId: `r${d.rev}`,
    body: { content: [{ paragraph: { elements: [{ startIndex: 1, textRun: { content: d.text } }] } }] },
  });
  d.replaceRange = async (_id, rev, s, e, text) => {
    d.replaced.push({ rev, s, e, text });
    if (d.conflictNext) { d.conflictNext = false; d.text += ' (edited elsewhere)'; d.rev += 1; return false; }
    d.text = d.text.slice(0, s - 1) + text + d.text.slice(e - 1);
    d.rev += 1;
    return true;
  };
  return d;
}

// A tiny rule engine: flags "Responsible for" unless its id was dismissed.
function fakeReview(log) {
  return async ({ text, dismissed }) => {
    log.push({ text, dismissed });
    const start = text.indexOf('Responsible for');
    const id = 'weak-1';
    const suggestions = start < 0 || dismissed.includes(id) ? [] : [{
      id, rule: 'weak-opener', title: 't', detail: 'd', start, end: start + 15, original: 'Responsible for', replacement: 'Led',
    }];
    return { suggestions, score: 80 };
  };
}

function setup(text = 'Responsible for APIs\n') {
  installChrome();
  const docs = fakeDocs(text);
  const log = [];
  const scanner = createScanner({ docId: 'd1', docs, review: fakeReview(log), store });
  return { docs, log, scanner };
}

test('scan returns suggestions for the doc text', async () => {
  const { scanner } = setup();
  const state = await scanner.scan();
  assert.equal(state.suggestions.length, 1);
  assert.equal(state.revisionId, 'r1');
});

test('accept edits the doc with the right range and rescans', async () => {
  const { scanner, docs, log } = setup();
  await scanner.scan();
  const state = await scanner.accept(scanner.state.suggestions[0]);
  assert.deepEqual(docs.replaced, [{ rev: 'r1', s: 1, e: 16, text: 'Led' }]);
  assert.equal(log.at(-1).text, 'Led APIs\n');
  assert.equal(state.suggestions.length, 0);
});

test('accept on a revision conflict just rescans the changed doc', async () => {
  const { scanner, docs } = setup();
  await scanner.scan();
  docs.conflictNext = true;
  const state = await scanner.accept(scanner.state.suggestions[0]);
  assert.equal(state.revisionId, 'r2');
  assert.equal(state.suggestions.length, 1);
});

test('discard stores the id, rescans and keeps it hidden', async () => {
  const { scanner, log } = setup();
  await scanner.scan();
  const state = await scanner.discard(scanner.state.suggestions[0]);
  assert.deepEqual(log.at(-1).dismissed, ['weak-1']);
  assert.equal(state.suggestions.length, 0);
});

test('flag-only suggestions are never written to the doc', async () => {
  const { scanner, docs } = setup();
  await scanner.scan();
  await scanner.accept({ ...scanner.state.suggestions[0], replacement: null });
  assert.equal(docs.replaced.length, 0);
});

test('a stale suggestion whose text no longer matches is not applied', async () => {
  const { scanner, docs } = setup();
  await scanner.scan();
  await scanner.accept({ ...scanner.state.suggestions[0], original: 'Something else' });
  assert.equal(docs.replaced.length, 0);
});
