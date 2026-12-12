import test from 'node:test';
import assert from 'node:assert/strict';
import { docToText, textToDocIndex } from '../src/docText.js';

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

test('an empty or missing document gives empty text', () => {
  assert.equal(docToText({}).text, '');
  assert.equal(docToText(undefined).text, '');
});

test('segments map text offsets back to doc indexes, across emoji and table cells', () => {
  const { text, segments } = docToText(DOC);
  const at = (needle) => textToDocIndex(segments, text.indexOf(needle));
  assert.equal(at('there'), 7);
  assert.equal(at('Cell A'), 16);
  assert.equal(at('B'), 24 + 5);
  assert.equal(at('now'), 38);
});
