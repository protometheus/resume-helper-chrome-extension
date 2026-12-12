import { authorizedFetch, failure, googleJson } from './googleFetch.js';

const BASE = 'https://www.googleapis.com/drive/v3/files';
const LIST_FIELDS = 'nextPageToken,comments(id,content,resolved,deleted)';

// Lists every comment on the file, including deleted ones (they come back without content).
export async function listComments(docId, fetchFn = fetch) {
  const comments = [];
  let pageToken = '';
  do {
    const params = new URLSearchParams({ includeDeleted: 'true', pageSize: '100', fields: LIST_FIELDS });
    if (pageToken) params.set('pageToken', pageToken);
    const url = `${BASE}/${encodeURIComponent(docId)}/comments?${params}`;
    const page = await googleJson(url, { method: 'GET', headers: {} }, fetchFn);
    comments.push(...(page.comments || []));
    pageToken = page.nextPageToken || '';
  } while (pageToken);
  return comments;
}

export async function createComment(docId, { content, quotedFileContent }, fetchFn = fetch) {
  const init = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content, quotedFileContent }),
  };
  const created = await googleJson(`${BASE}/${encodeURIComponent(docId)}/comments?fields=id`, init, fetchFn);
  return created.id;
}

// Resolving a comment is a reply with the resolve action; Docs then hides it as done.
export async function resolveComment(docId, commentId, fetchFn = fetch) {
  const init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'resolve' }) };
  const url = `${BASE}/${encodeURIComponent(docId)}/comments/${encodeURIComponent(commentId)}/replies?fields=id`;
  await googleJson(url, init, fetchFn);
}

// Deleting a comment answers 204 with no body, so it cannot go through googleJson.
export async function deleteComment(docId, commentId, fetchFn = fetch) {
  const url = `${BASE}/${encodeURIComponent(docId)}/comments/${encodeURIComponent(commentId)}`;
  const res = await authorizedFetch(url, { method: 'DELETE', headers: {} }, fetchFn);
  if (!res.ok) throw failure(res);
}
