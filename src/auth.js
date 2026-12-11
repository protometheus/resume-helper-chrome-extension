import { isPlaceholderClientId } from './clientId.js';

export const NOT_CONFIGURED_MESSAGE = 'Set your Google OAuth client ID in manifest.json — see README';
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke';

export function isConfigured() {
  const clientId = chrome.runtime.getManifest().oauth2?.client_id;
  return !isPlaceholderClientId(clientId);
}

// getAuthToken resolves to {token} on current Chrome and to a string on older builds.
async function requestToken(interactive) {
  const result = await chrome.identity.getAuthToken({ interactive });
  const token = typeof result === 'string' ? result : result?.token;
  if (!token) throw new Error('No Google access token was returned.');
  return token;
}

export async function getToken({ interactive = false } = {}) {
  if (!isConfigured()) throw new Error(NOT_CONFIGURED_MESSAGE);
  return requestToken(interactive);
}

export async function signIn() {
  if (!isConfigured()) throw new Error(NOT_CONFIGURED_MESSAGE);
  await requestToken(true);
  return getEmail();
}

export async function dropToken(token) {
  await chrome.identity.removeCachedAuthToken({ token });
}

export async function signOut(fetchFn = fetch) {
  let token;
  try {
    token = await requestToken(false);
  } catch {
    return;
  }
  await dropToken(token);
  await fetchFn(`${REVOKE_URL}?token=${encodeURIComponent(token)}`, { method: 'POST' }).catch(() => {});
}

export async function getSignedInEmail() {
  if (!isConfigured()) return null;
  try {
    await requestToken(false);
  } catch {
    return null;
  }
  return getEmail();
}

export async function getEmail() {
  const info = await chrome.identity.getProfileUserInfo({ accountStatus: 'ANY' });
  return info?.email || '';
}
