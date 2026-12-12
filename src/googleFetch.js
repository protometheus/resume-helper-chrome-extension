import { dropToken, getToken } from './auth.js';

const DENIED = 'Google denied access: sign out and sign in again to allow comments.';

export class GoogleError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// Sends an authorized request; on a 401 it drops the cached token and retries once.
export async function authorizedFetch(url, init, fetchFn = fetch) {
  for (let attempt = 0; ; attempt += 1) {
    const token = await getToken();
    const res = await fetchFn(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });
    if (res.status !== 401 || attempt > 0) return res;
    await dropToken(token);
  }
}

export function failure(res) {
  if (res.status === 403) return new GoogleError(DENIED, 403);
  return new GoogleError(`Google request failed (${res.status}).`, res.status);
}

export async function googleJson(url, init, fetchFn) {
  const res = await authorizedFetch(url, init, fetchFn);
  if (!res.ok) throw failure(res);
  return res.json();
}
