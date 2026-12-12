import { googleJson } from './googleFetch.js';

const BASE = 'https://docs.googleapis.com/v1/documents';

export function getDocument(docId, fetchFn = fetch) {
  return googleJson(`${BASE}/${encodeURIComponent(docId)}`, { method: 'GET', headers: {} }, fetchFn);
}
