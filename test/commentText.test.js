import test from 'node:test';
import assert from 'node:assert/strict';
import { commentText, parseMarker } from '../src/commentText.js';

const base = { id: 'abc123', title: 'Weak opener', detail: 'Start with a verb.', original: 'Responsible for' };

test('an edit names the original and the replacement', () => {
  const { content, quotedFileContent } = commentText({ ...base, replacement: 'Led' });
  assert.match(content, /^Weak opener: replace “Responsible for” with “Led”\nStart with a verb\./);
  assert.deepEqual(quotedFileContent, { mimeType: 'text/plain', value: 'Responsible for' });
});

test('an empty replacement reads as a delete', () => {
  assert.match(commentText({ ...base, replacement: '' }).content, /^Weak opener: delete “Responsible for”/);
});

test('a flag-only suggestion quotes the span without a change', () => {
  assert.match(commentText({ ...base, replacement: null }).content, /^Weak opener: “Responsible for”\n/);
});

test('the marker round-trips and other text has none', () => {
  assert.equal(parseMarker(commentText({ ...base, replacement: 'Led' }).content), 'abc123');
  assert.equal(parseMarker('a human comment'), null);
  assert.equal(parseMarker(undefined), null);
});
