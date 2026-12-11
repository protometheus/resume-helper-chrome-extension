// Only dismissed suggestion ids and prompt dismissals are stored, in session storage.
const MAX_DISMISSED = 2000;

async function read(key) {
  return (await chrome.storage.session.get(key))[key];
}

export async function getDismissed(docId) {
  return (await read(`dismissed:${docId}`)) || [];
}

export async function addDismissed(docId, id) {
  const ids = await getDismissed(docId);
  if (ids.includes(id)) return;
  await chrome.storage.session.set({ [`dismissed:${docId}`]: [...ids, id].slice(-MAX_DISMISSED) });
}

export async function isPromptDismissed(docId) {
  return Boolean(await read(`prompt:${docId}`));
}

export async function dismissPrompt(docId) {
  await chrome.storage.session.set({ [`prompt:${docId}`]: true });
}
