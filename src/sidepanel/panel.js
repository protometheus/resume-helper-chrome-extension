import * as auth from '../auth.js';
import * as docs from '../docsApi.js';
import * as drive from '../driveApi.js';
import * as store from '../store.js';
import { docIdFromUrl } from '../docUrl.js';
import { send } from '../messaging.js';
import { createScanner } from '../scanLoop.js';
import { createActions } from '../suggestionActions.js';
import { removeCard, renderCards, setBusy } from './cards.js';

const $ = (id) => document.getElementById(id);

function setStatus(message, info = false) {
  $('status').textContent = message;
  $('status').className = info ? 'info' : '';
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

function summary({ items, score }) {
  return items.length ? `${plural(items.length, 'suggestion')} · score ${score}` : `All clear: no suggestions · score ${score}`;
}

function showNotes(count) {
  $('notes').textContent = count ? `${plural(count, 'more note')} in the doc’s comments` : '';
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

// Runs Apply or Dismiss for one card: on success the card fades out, on failure it comes back with the error.
function cardHandler(run) {
  return async (item, li) => {
    setBusy(li, true);
    try {
      await run(item);
      removeCard(li);
    } catch (err) {
      setBusy(li, false);
      setStatus(err.message);
    }
  };
}

// Shows how long a review has run, since a local model can take a couple of minutes. Returns a stop function.
function showElapsed() {
  const started = Date.now();
  const tick = () => setStatus(`Reviewing… ${Math.round((Date.now() - started) / 1000)}s. A local model can take a couple of minutes.`, true);
  tick();
  const timer = setInterval(tick, 1000);
  return () => clearInterval(timer);
}

async function onScan() {
  const docId = await activeDocId();
  if (!docId) return setStatus('Open a Google Doc to review it.', true);
  $('scan').disabled = true;
  const stopElapsed = showElapsed();
  try {
    await auth.getToken({ interactive: true });
    const scanner = createScanner({ docId, docs, drive, store, review: (payload) => send({ type: 'review', payload }) });
    const actions = createActions({ docId, docs, drive, store });
    const result = await scanner.scan($('role').value);
    showNotes(renderCards($('list'), result.items, { onApply: cardHandler(actions.apply), onDismiss: cardHandler(actions.dismiss) }));
    setStatus(summary(result), true);
  } catch (err) {
    setStatus(err.message);
  } finally {
    stopElapsed();
    $('scan').disabled = false;
    await refreshAccount();
  }
}

async function onSignOut() {
  await auth.signOut();
  setStatus('');
  $('list').replaceChildren();
  showNotes(0);
  await refreshAccount();
}

$('scan').addEventListener('click', onScan);
$('signout').addEventListener('click', onSignOut);
refreshAccount();
