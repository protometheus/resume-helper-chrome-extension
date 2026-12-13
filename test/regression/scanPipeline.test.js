import { test } from 'node:test';
import { docToText, textToDocIndex } from '../../src/docText.js';
import { looksLikeResume, resumeScore } from '../../src/resumeDetect.js';
import { sectionAt } from '../../src/sections.js';
import { describeChange } from '../../src/change.js';
import { commentText } from '../../src/commentText.js';
import { renderCards } from '../../src/sidepanel/cards.js';
import { FakeNode, installDocument, serialize } from '../fakeDom.js';
import { expectGolden, loadFixture } from './golden.js';

installDocument();

const doc = loadFixture('doc');
const { suggestions } = loadFixture('review');

test('stage 1: Docs JSON becomes text and index segments', () => {
  expectGolden('docText', docToText(doc));
});

test('stage 2: resume detection score and verdict', () => {
  const { text } = docToText(doc);
  expectGolden('resumeDetect', { score: resumeScore(text), looksLikeResume: looksLikeResume(text) });
});

test('stage 3: each suggestion maps to a section, a doc index and a change', () => {
  const { text, segments } = docToText(doc);
  const rows = suggestions.map((s) => ({
    id: s.id,
    section: sectionAt(text, s.start),
    docIndex: textToDocIndex(segments, s.start),
    quote: text.slice(s.start, s.end) === s.original,
    change: describeChange(s),
  }));
  expectGolden('sections', rows);
});

test('stage 4: Drive comment bodies', () => {
  expectGolden('commentText', suggestions.map((s) => ({ id: s.id, ...commentText(s) })));
});

test('stage 5: side panel suggestion cards', () => {
  const { text } = docToText(doc);
  const items = suggestions.map((s) => ({ commentId: `c-${s.id}`, section: sectionAt(text, s.start), suggestion: s }));
  const list = new FakeNode('ul');
  renderCards(list, items, { onApply() {}, onDismiss() {} });
  expectGolden('cards', serialize(list));
});
