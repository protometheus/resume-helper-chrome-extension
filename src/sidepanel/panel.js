import * as auth from '../auth.js';
import * as docs from '../docsApi.js';
import * as store from '../store.js';
import { docIdFromUrl } from '../docUrl.js';
import { send } from '../messaging.js';
import { createScanner } from '../scanLoop.js';
import { renderCard } from '../suggestionCard.js';
import { renderResume } from './resumeView.js';

const $ = (id) => document.getElementById(id);
let scanner = null;
let selectedId = null;

function setStatus(message, info = false) {
  $('status').textContent = message;
  $('status').className = info ? 'info' : '';
}

function selected() {
  return scanner?.state.suggestions.find((s) => s.id === selectedId) || null;
}

function render() {
  const { text, suggestions, score } = scanner.state;
  if (!suggestions.some((s) => s.id === selectedId)) selectedId = null;
  renderResume($('resume'), text, suggestions, { selectedId, onSelect: (s) => { selectedId = s.id; render(); } });
  renderCard($('card'), selected(), { onAccept: (s) => run(() => scanner.accept(s)), onDiscard: (s) => run(() => scanner.discard(s)) });
  $('summary').textContent = `Score ${score} · ${suggestions.length} suggestion${suggestions.length === 1 ? '' : 's'} left`;
}

async function run(action) {
  setStatus('Working…', true);
  try {
    await action();
    setStatus('');
    render();
  } catch (err) {
    setStatus(err.message);
  }
}

async function activeDocId() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return docIdFromUrl(tab?.url);
}

async function startScan() {
  const docId = await activeDocId();
  if (!docId) return setStatus('Open a Google Doc to review it.', true);
  scanner = createScanner({ docId, docs, store, review: (payload) => send({ type: 'review', payload }) });
  scanner.setTargetRole($('role').value);
  $('controls').hidden = false;
  await run(() => scanner.scan());
}

async function refreshAccount() {
  const email = await auth.getSignedInEmail().catch(() => null);
  $('account').textContent = email ? `Signed in: ${email}` : 'Not signed in';
  $('auth').textContent = email ? 'Sign out' : 'Sign in';
  return Boolean(email);
}

async function onAuthClick() {
  if (!auth.isConfigured()) return setStatus(auth.NOT_CONFIGURED_MESSAGE);
  try {
    if ($('auth').textContent === 'Sign out') await auth.signOut();
    else await auth.signIn();
  } catch (err) {
    setStatus(err.message);
  }
  if (await refreshAccount()) await startScan();
  else $('resume').replaceChildren();
}

$('auth').addEventListener('click', onAuthClick);
$('rescan').addEventListener('click', () => { scanner?.setTargetRole($('role').value); run(() => scanner.scan()); });
chrome.tabs.onActivated.addListener(() => startAfterSignIn());
chrome.tabs.onUpdated.addListener((_id, change) => { if (change.url) startAfterSignIn(); });

async function startAfterSignIn() {
  if (await refreshAccount()) await startScan();
  else if (!auth.isConfigured()) setStatus(auth.NOT_CONFIGURED_MESSAGE);
}

startAfterSignIn();
