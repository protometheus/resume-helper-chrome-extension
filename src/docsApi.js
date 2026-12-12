import { googleJson } from './googleFetch.js';

const BASE = 'https://docs.googleapis.com/v1/documents';

export function getDocument(docId, fetchFn = fetch) {
  return googleJson(`${BASE}/${encodeURIComponent(docId)}`, { method: 'GET', headers: {} }, fetchFn);
}

export function batchUpdate(docId, requests, fetchFn = fetch) {
  const init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requests }) };
  return googleJson(`${BASE}/${encodeURIComponent(docId)}:batchUpdate`, init, fetchFn);
}
