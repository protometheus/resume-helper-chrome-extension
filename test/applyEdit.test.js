import test from 'node:test';
import assert from 'node:assert/strict';
import { CHANGED, planEdit } from '../src/applyEdit.js';

const run = (startIndex, content) => ({ startIndex, textRun: { content } });
const para = (...elements) => ({ paragraph: { elements } });
const doc = (...paragraphs) => ({ body: { content: [{ sectionBreak: {} }, ...paragraphs] } });

// "Hi 😀\n" is 6 units at index 1..7; "Responsible for APIs\n" starts at 7.
const DOC = doc(para(run(1, 'Hi 😀\n')), para(run(7, 'Responsible for APIs\n')));
const edit = { start: 6, original: 'Responsible for', replacement: 'Led' };

test('a replace deletes the span and inserts the new text at its start', () => {
  assert.deepEqual(planEdit(DOC, edit), [
    { deleteContentRange: { range: { startIndex: 7, endIndex: 22 } } },
    { insertText: { location: { index: 7 }, text: 'Led' } },
  ]);
});

test('a delete only removes the span', () => {
  assert.deepEqual(planEdit(DOC, { ...edit, replacement: '' }), [
    { deleteContentRange: { range: { startIndex: 7, endIndex: 22 } } },
  ]);
});

test('an insert adds the new line after the original and leaves the original alone', () => {
  const s = { start: 6, original: 'Responsible for APIs', replacement: 'Responsible for APIs\n• Used Git' };
  assert.deepEqual(planEdit(DOC, s), [{ insertText: { location: { index: 27 }, text: '\n• Used Git' } }]);
});

test('text that moved is found at its nearest match', () => {
  assert.equal(planEdit(DOC, { ...edit, start: 0 })[0].deleteContentRange.range.startIndex, 7);
});

test('text that is gone, or a flag-only suggestion, cannot be applied', () => {
  assert.throws(() => planEdit(DOC, { ...edit, original: 'Managed' }), { message: CHANGED });
  assert.throws(() => planEdit(DOC, { ...edit, replacement: null }), { message: CHANGED });
});
