import { review } from './backendClient.js';
import { createRouter } from './router.js';
import * as store from './store.js';

async function openPanel(tabId) {
  if (tabId === undefined) throw new Error('No tab to open the panel for.');
  await chrome.sidePanel.open({ tabId });
}

const route = createRouter({ review, store, openPanel });

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  route(msg, sender).then(sendResponse);
  return true;
});
