import { commentText, parseMarker } from './commentText.js';
import { docToText } from './docText.js';

// Our comment carries a marker with the suggestion id. A deleted comment has no text,
// so its id comes from the map saved when we posted it.
function suggestionId(comment, posted) {
  return parseMarker(comment.content) || posted[comment.id] || null;
}

// Resolved and deleted comments are discards; open ones are already on the doc.
async function sortComments(docId, drive, store) {
  const posted = await store.getPosted(docId);
  const open = new Set();
  for (const comment of await drive.listComments(docId)) {
    const id = suggestionId(comment, posted);
    if (!id) continue;
    if (comment.resolved || comment.deleted) await store.addDismissed(docId, id);
    else open.add(id);
  }
  return open;
}

// One scan posts a comment for each new suggestion; nothing in the doc text is changed.
export function createScanner({ docId, docs, drive, review, store }) {
  async function scan(targetRole = '') {
    const { text } = docToText(await docs.getDocument(docId));
    const open = await sortComments(docId, drive, store);
    const result = await review({ text, targetRole: targetRole.trim(), dismissed: await store.getDismissed(docId) });
    const fresh = result.suggestions.filter((s) => !open.has(s.id));
    for (const s of fresh) {
      const commentId = await drive.createComment(docId, commentText(s));
      await store.recordPosted(docId, commentId, s.id);
    }
    return { added: fresh.length, alreadyOpen: result.suggestions.length - fresh.length, score: result.score };
  }

  return { scan };
}
