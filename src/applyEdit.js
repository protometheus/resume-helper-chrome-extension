import { describeChange } from './change.js';
import { docToText, textToDocIndex } from './docText.js';

export const CHANGED = 'This text has changed in the doc. Scan again.';

// The offset of the suggestion's original text: where the backend said, else the closest match.
function locate(text, s) {
  if (text.startsWith(s.original, s.start)) return s.start;
  let best = -1;
  for (let i = text.indexOf(s.original); i >= 0; i = text.indexOf(s.original, i + 1)) {
    if (best < 0 || Math.abs(i - s.start) < Math.abs(best - s.start)) best = i;
  }
  return best;
}

// Builds the Docs batchUpdate requests for one suggestion, from the doc as it is now.
export function planEdit(doc, s) {
  const { text, segments } = docToText(doc);
  const at = locate(text, s);
  if (!s.original || at < 0 || s.replacement === null) throw new Error(CHANGED);
  const from = textToDocIndex(segments, at);
  const to = textToDocIndex(segments, at + s.original.length - 1) + 1;
  const change = describeChange(s);
  if (change.kind === 'insert') {
    return [{ insertText: { location: { index: to }, text: s.replacement.slice(s.original.length) } }];
  }
  const requests = [{ deleteContentRange: { range: { startIndex: from, endIndex: to } } }];
  if (change.kind === 'replace') requests.push({ insertText: { location: { index: from }, text: change.text } });
  return requests;
}
