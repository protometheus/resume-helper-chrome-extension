import test from 'node:test';
import assert from 'node:assert/strict';
import { docIdFromUrl } from '../src/docUrl.js';

test('extracts the doc id from edit URLs', () => {
  assert.equal(docIdFromUrl('https://docs.google.com/document/d/1a-B_c/edit?tab=t.0'), '1a-B_c');
  assert.equal(docIdFromUrl('https://docs.google.com/document/u/1/d/xyz/edit'), 'xyz');
});

test('returns null for other pages', () => {
  assert.equal(docIdFromUrl('https://docs.google.com/spreadsheets/d/1/edit'), null);
  assert.equal(docIdFromUrl(undefined), null);
});
