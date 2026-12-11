import { docToText, toDocRange } from './docText.js';

// Scan, then rescan after every accept or discard: offsets are only valid for the text they came from.
export function createScanner({ docId, docs, review, store }) {
  const state = { text: '', segments: [], revisionId: '', suggestions: [], score: 0, targetRole: '' };

  async function scan() {
    const doc = await docs.getDocument(docId);
    const { text, segments } = docToText(doc);
    const dismissed = await store.getDismissed(docId);
    const result = await review({ text, targetRole: state.targetRole, dismissed });
    Object.assign(state, { text, segments, revisionId: doc.revisionId, suggestions: result.suggestions, score: result.score });
    return state;
  }

  async function accept(suggestion) {
    const { start, end, original, replacement } = suggestion;
    const range = toDocRange(state.segments, start, end);
    const fresh = replacement !== null && range && state.text.slice(start, end) === original;
    if (fresh) {
      await docs.replaceRange(docId, state.revisionId, range.startIndex, range.endIndex, replacement);
    }
    return scan();
  }

  async function discard(suggestion) {
    await store.addDismissed(docId, suggestion.id);
    return scan();
  }

  function setTargetRole(role) {
    state.targetRole = role.trim();
  }

  return { scan, accept, discard, setTargetRole, state };
}
