import test from 'node:test';
import assert from 'node:assert/strict';
import { sectionAt } from '../src/sections.js';

const TEXT = 'Sam Lee\nSummary\nEngineer\nWork Experience\n• Built APIs\nSkills: Go, SQL\n';

test('the section is the nearest heading above the offset', () => {
  assert.equal(sectionAt(TEXT, TEXT.indexOf('Engineer')), 'Summary');
  assert.equal(sectionAt(TEXT, TEXT.indexOf('Built')), 'Work experience');
});

test('a heading line with content counts for its own line, and no heading gives an empty name', () => {
  assert.equal(sectionAt(TEXT, TEXT.indexOf('Skills')), 'Skills');
  assert.equal(sectionAt('Sam Lee\nHello', 9), '');
});
