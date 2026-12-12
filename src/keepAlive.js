// Chrome stops an idle service worker after 30 s, and a backend reply that takes longer
// counts as idle. Calling any extension API resets that timer, so ping while a slow
// review is in flight.
const PING_EVERY_MS = 20_000;

export async function whileAlive(work, ping = () => chrome.runtime.getPlatformInfo(), everyMs = PING_EVERY_MS) {
  const timer = setInterval(ping, everyMs);
  try {
    return await work();
  } finally {
    clearInterval(timer);
  }
}
