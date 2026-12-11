import { docIdFromUrl } from './docUrl.js';
import { looksLikeResume } from './resumeDetect.js';
import { send } from './messaging.js';
import { showToast } from './toast.js';

async function fetchPlainText(docId) {
  const res = await fetch(`/document/d/${encodeURIComponent(docId)}/export?format=txt`, { credentials: 'include' });
  return res.ok ? res.text() : '';
}

async function openPanelOrExplain(toast) {
  try {
    await send({ type: 'openPanel' });
    toast.close();
  } catch {
    toast.setMessage('Click the Resume review icon in the Chrome toolbar to open the panel.');
  }
}

export async function main() {
  const docId = docIdFromUrl(location.href);
  if (!docId || (await send({ type: 'promptDismissed', docId }))) return;
  if (!looksLikeResume(await fetchPlainText(docId))) return;
  const toast = showToast({
    onYes: () => openPanelOrExplain(toast),
    onNotNow: () => send({ type: 'dismissPrompt', docId }),
  });
}
