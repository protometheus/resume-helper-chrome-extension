import test from 'node:test';
import assert from 'node:assert/strict';
import { docToText, toDocRange } from '../src/docText.js';

const run = (startIndex, content) => ({ startIndex, textRun: { content } });
const para = (...elements) => ({ paragraph: { elements } });

const DOC = {
  body: {
    content: [
      { sectionBreak: {} },
      para(run(1, 'Hi 😀 there\n')),
      {
        table: {
          tableRows: [{ tableCells: [{ content: [para(run(16, 'Cell A\n'))] }, { content: [para(run(24, 'Cell B\n'))] }] }],
        },
      },
      para(run(32, 'Done '), { startIndex: 37, inlineObjectElement: {} }, run(38, 'now\n')),
    ],
  },
};

test('text joins runs and descends into tables', () => {
  assert.equal(docToText(DOC).text, 'Hi 😀 there\nCell A\nCell B\nDone now\n');
});

test('offsets map to Docs indexes with body starting at 1', () => {
  const { text, segments } = docToText(DOC);
  const at = text.indexOf('there');
  assert.deepEqual(toDocRange(segments, 0, 2), { startIndex: 1, endIndex: 3 });
  assert.deepEqual(toDocRange(segments, at, at + 5), { startIndex: 7, endIndex: 12 });
});

test('emoji count as two UTF-16 units in both text and Docs', () => {
  const { text, segments } = docToText(DOC);
  const i = text.indexOf('😀');
  assert.deepEqual(toDocRange(segments, i, i + 2), { startIndex: 4, endIndex: 6 });
});

test('table cell text maps through its own run', () => {
  const { text, segments } = docToText(DOC);
  const i = text.indexOf('Cell B');
  assert.deepEqual(toDocRange(segments, i, i + 6), { startIndex: 24, endIndex: 30 });
});

test('a span crossing a non-text element or empty span is refused', () => {
  const { text, segments } = docToText(DOC);
  const i = text.indexOf('Done');
  assert.equal(toDocRange(segments, i, i + 9), null);
  assert.equal(toDocRange(segments, 3, 3), null);
  assert.equal(toDocRange(segments, 0, 999), null);
});
