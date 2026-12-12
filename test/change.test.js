import test from 'node:test';
import assert from 'node:assert/strict';
import { describeChange, shorten } from '../src/change.js';

test('describeChange tells flag, delete, replace and insert apart', () => {
  assert.deepEqual(describeChange({ original: 'a', replacement: null }), { kind: 'flag' });
  assert.deepEqual(describeChange({ original: 'a', replacement: '' }), { kind: 'delete' });
  assert.deepEqual(describeChange({ original: 'helped', replacement: 'Supported' }), { kind: 'replace', text: 'Supported' });
  const insert = describeChange({ original: '  • Built APIs', replacement: '  • Built APIs\n  • Used Git' });
  assert.deepEqual(insert, { kind: 'insert', text: 'Used Git' });
});

test('shorten flattens whitespace and cuts with an ellipsis', () => {
  assert.equal(shorten('a  b\nc', 10), 'a b c');
  assert.equal(shorten('abcdefghij', 5), 'abcd…');
});
