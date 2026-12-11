// Thin wrapper for talking to the service worker from the panel or a content script.
export async function send(message) {
  const reply = await chrome.runtime.sendMessage(message);
  if (!reply?.ok) throw new Error(reply?.error || 'The extension did not respond.');
  return reply.data;
}
