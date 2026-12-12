import * as auth from '../auth.js';
import * as docs from '../docsApi.js';
import * as drive from '../driveApi.js';
import * as store from '../store.js';
import { docIdFromUrl } from '../docUrl.js';
import { send } from '../messaging.js';
import { createScanner } from '../scanLoop.js';

const $ = (id) => document.getElementById(id);

function setStatus(message, info = false) {
  $('status').textContent = message;
  $('status').className = info ? 'info' : '';
}

function summary({ added, alreadyOpen, score }) {
  const noun = added === 1 ? 'comment' : 'comments';
  return `Added ${added} ${noun} · ${alreadyOpen} already open · score ${score}`;
}

async function activeDocId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return docIdFromUrl(tab?.url);
}

async function refreshAccount() {
  const email = await auth.getSignedInEmail().catch(() => null);
  $('account').textContent = email ? `Signed in: ${email}` : '';
  $('signout').hidden = !email;
}

async function onScan() {
  const docId = await activeDocId();
  if (!docId) return setStatus('Open a Google Doc to review it.', true);
  $('scan').disabled = true;
  setStatus('Scanning…', true);
  try {
    await auth.getToken({ interactive: true });
    const scanner = createScanner({ docId, docs, drive, store, review: (payload) => send({ type: 'review', payload }) });
    setStatus(summary(await scanner.scan($('role').value)), true);
  } catch (err) {
    setStatus(err.message);
  } finally {
    $('scan').disabled = false;
    await refreshAccount();
  }
}

async function onSignOut() {
  await auth.signOut();
  setStatus('');
  await refreshAccount();
}

$('scan').addEventListener('click', onScan);
$('signout').addEventListener('click', onSignOut);
refreshAccount();
