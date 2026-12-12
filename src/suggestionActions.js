import { planEdit } from './applyEdit.js';

// Apply and Dismiss for one suggestion item ({ suggestion, commentId }). Both mark the suggestion as
// dismissed so it is not offered again. Dismiss resolves its comment in the doc; Apply deletes it.
export function createActions({ docId, docs, drive, store }) {
  async function finish({ suggestion, commentId }) {
    await store.addDismissed(docId, suggestion.id);
    await drive.resolveComment(docId, commentId);
  }

  return {
    // Once the doc is edited the suggestion is done: if deleting the comment then fails, the error is
    // dropped so a retry cannot apply the same edit twice (an inserted bullet would be added again).
    async apply(item) {
      const requests = planEdit(await docs.getDocument(docId), item.suggestion);
      await docs.batchUpdate(docId, requests);
      await store.addDismissed(docId, item.suggestion.id);
      await drive.deleteComment(docId, item.commentId).catch(() => {});
    },
    dismiss: finish,
  };
}
