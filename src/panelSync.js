// Finds the shown items whose comment was resolved or deleted in the doc, and marks their suggestions as
// dismissed so a rescan does not bring them back.
export async function findClosed({ docId, drive, store }, items) {
  const byId = new Map((await drive.listComments(docId)).map((c) => [c.id, c]));
  const closed = items.filter(({ commentId }) => {
    const c = byId.get(commentId);
    return !c || c.resolved || c.deleted;
  });
  for (const { suggestion } of closed) await store.addDismissed(docId, suggestion.id);
  return closed;
}
