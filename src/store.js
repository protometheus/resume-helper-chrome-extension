// Only dismissed suggestion ids, the comment-to-suggestion id map and prompt dismissals are stored, in session storage.
const MAX_ENTRIES = 2000;

async function read(key) {
  return (await chrome.storage.session.get(key))[key];
}

export async function getDismissed(docId) {
  return (await read(`dismissed:${docId}`)) || [];
}

export async function addDismissed(docId, id) {
  const ids = await getDismissed(docId);
  if (ids.includes(id)) return;
  await chrome.storage.session.set({ [`dismissed:${docId}`]: [...ids, id].slice(-MAX_ENTRIES) });
}

// Maps the id of each comment we posted to its suggestion id; Drive drops the text of deleted comments.
export async function getPosted(docId) {
  return (await read(`posted:${docId}`)) || {};
}

export async function recordPosted(docId, commentId, id) {
  const posted = await getPosted(docId);
  const entries = Object.entries({ ...posted, [commentId]: id }).slice(-MAX_ENTRIES);
  await chrome.storage.session.set({ [`posted:${docId}`]: Object.fromEntries(entries) });
}

export async function isPromptDismissed(docId) {
  return Boolean(await read(`prompt:${docId}`));
}

export async function dismissPrompt(docId) {
  await chrome.storage.session.set({ [`prompt:${docId}`]: true });
}
