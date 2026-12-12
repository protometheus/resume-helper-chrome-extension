import test from 'node:test';
import assert from 'node:assert/strict';
import { docToText } from '../src/docText.js';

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
