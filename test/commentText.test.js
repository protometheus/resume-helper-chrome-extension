import test from 'node:test';
import assert from 'node:assert/strict';
import { commentText } from '../src/commentText.js';

const base = { id: 'abc123', title: 'Weak opener', detail: 'Start with a verb.', original: 'Responsible for' };

test('an edit names the original and the replacement, with no machine marker', () => {
  const { content, quotedFileContent } = commentText({ ...base, replacement: 'Led' });
  assert.equal(content, 'Weak opener: replace “Responsible for” with “Led”\n\nStart with a verb.');
  assert.doesNotMatch(content, /resume-review|abc123/);
  assert.deepEqual(quotedFileContent, { mimeType: 'text/plain', value: 'Responsible for' });
});

test('an empty replacement reads as a delete', () => {
  assert.match(commentText({ ...base, replacement: '' }).content, /^Weak opener: delete “Responsible for”/);
});

test('a flag-only suggestion quotes the span without a change', () => {
  assert.match(commentText({ ...base, replacement: null }).content, /^Weak opener: “Responsible for”\n\n/);
});

test('an inserted bullet is shown as text to add after the quoted line', () => {
  const s = { ...base, title: 'Show Git in your experience', original: '• Built APIs', replacement: '• Built APIs\n• Used Git to review code' };
  const { content, quotedFileContent } = commentText(s);
  assert.equal(content, 'Show Git in your experience\n\nAdd this bullet after the quoted line:\n“Used Git to review code”\n\nStart with a verb.');
  assert.equal(quotedFileContent.value, '• Built APIs');
});
