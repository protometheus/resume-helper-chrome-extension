import { dropToken, getToken } from './auth.js';

const BASE = 'https://docs.googleapis.com/v1/documents';

export class DocsError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function authorizedFetch(url, init, fetchFn) {
  for (let attempt = 0; ; attempt += 1) {
    const token = await getToken();
    const headers = { ...init.headers, Authorization: `Bearer ${token}` };
    const res = await fetchFn(url, { ...init, headers });
    if (res.status !== 401 || attempt > 0) return res;
    await dropToken(token);
  }
}

async function failure(res) {
  const body = await res.json().catch(() => null);
  const conflict = res.status === 400 && body?.error?.status === 'FAILED_PRECONDITION';
  return conflict ? new DocsError('The document changed.', 409) : new DocsError(`Google Docs request failed (${res.status}).`, res.status);
}

export async function getDocument(docId, fetchFn = fetch) {
  const res = await authorizedFetch(`${BASE}/${encodeURIComponent(docId)}`, { method: 'GET', headers: {} }, fetchFn);
  if (!res.ok) throw await failure(res);
  return res.json();
}

export function buildReplaceRequests(startIndex, endIndex, text) {
  const requests = [{ deleteContentRange: { range: { startIndex, endIndex } } }];
  if (text) requests.push({ insertText: { location: { index: startIndex }, text } });
  return requests;
}

// Returns true when applied, false when the doc changed since it was read (caller rescans).
export async function replaceRange(docId, revisionId, startIndex, endIndex, text, fetchFn = fetch) {
  const init = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      requests: buildReplaceRequests(startIndex, endIndex, text),
      writeControl: { requiredRevisionId: revisionId },
    }),
  };
  const res = await authorizedFetch(`${BASE}/${encodeURIComponent(docId)}:batchUpdate`, init, fetchFn);
  if (res.ok) return true;
  const err = await failure(res);
  if (err.status === 409) return false;
  throw err;
}
