// Message handlers for the service worker. Only the service worker talks to the backend,
// so the backend sees the extension's own Origin.
import { whileAlive } from './keepAlive.js';

export function createRouter({ review, store, openPanel }) {
  const handlers = {
    review: (msg) => whileAlive(() => review(msg.payload)),
    promptDismissed: (msg) => store.isPromptDismissed(msg.docId),
    dismissPrompt: (msg) => store.dismissPrompt(msg.docId),
    openPanel: (msg, sender) => openPanel(sender.tab?.id),
  };
  return async function route(msg, sender) {
    const handler = handlers[msg?.type];
    if (!handler) return { ok: false, error: 'Unknown message.' };
    try {
      return { ok: true, data: await handler(msg, sender) };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  };
}
