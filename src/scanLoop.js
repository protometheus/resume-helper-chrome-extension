import { commentText } from './commentText.js';
import { docToText } from './docText.js';
import { sectionAt } from './sections.js';

function groupByContent(suggestions) {
  const groups = new Map();
  for (const s of suggestions) {
    const key = commentText(s).content;
    groups.set(key, [...(groups.get(key) || []), s]);
  }
  return groups;
}

// Pairs our comments with suggestions: by the saved comment id (a deleted comment has no text), else by the
// comment text, which survives a browser restart. Resolved and deleted comments are discards; open ones map to ids.
function classify(comments, suggestions, posted) {
  const groups = groupByContent(suggestions);
  const open = new Map();
  const discarded = new Set();
  for (const c of comments) {
    const id = posted[c.id] || groups.get(c.content)?.shift()?.id;
    if (!id) continue;
    if (c.resolved || c.deleted) discarded.add(id);
    else open.set(id, c.id);
  }
  return { open, discarded };
}

// One scan posts a comment for each new suggestion and returns every open one with the score; the doc text is not changed.
export function createScanner({ docId, docs, drive, review, store }) {
  async function scan(targetRole = '') {
    const { text } = docToText(await docs.getDocument(docId));
    const result = await review({ text, targetRole: targetRole.trim(), dismissed: await store.getDismissed(docId) });
    const { open, discarded } = classify(await drive.listComments(docId), result.suggestions, await store.getPosted(docId));
    for (const id of discarded) await store.addDismissed(docId, id);
    const items = [];
    for (const suggestion of result.suggestions.filter((s) => !discarded.has(s.id))) {
      let commentId = open.get(suggestion.id);
      if (!commentId) {
        commentId = await drive.createComment(docId, commentText(suggestion));
        await store.recordPosted(docId, commentId, suggestion.id);
      }
      items.push({ suggestion, commentId, section: sectionAt(text, suggestion.start) });
    }
    return { items, score: result.score };
  }

  return { scan };
}
