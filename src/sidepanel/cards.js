import { describeChange, shorten } from '../change.js';

function changeText(s) {
  const change = describeChange(s);
  const was = `“${shorten(s.original, 40)}”`;
  if (change.kind === 'insert') return `+ “${shorten(change.text, 60)}”`;
  if (change.kind === 'delete') return `delete ${was}`;
  if (change.kind === 'replace') return `${was} → “${shorten(change.text, 40)}”`;
  return was;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label, className, onClick) {
  const b = el('button', className, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

const NO_CHANGE_REASON = 'No automatic change is available for this suggestion. Edit the doc yourself, then resolve its comment.';

function card({ suggestion, section, commentId }, onApply, onDismiss) {
  const li = el('li', 'card');
  li.dataset.commentId = commentId;
  const text = el('div', 'text');
  const where = section ? `${section} · ${changeText(suggestion)}` : changeText(suggestion);
  text.append(el('div', 'title', suggestion.title), el('div', 'where', where));
  const actions = el('div', 'actions');
  const accept = button('Accept', 'primary', () => onApply(li));
  if (suggestion.replacement === null) {
    accept.disabled = true;
    accept.dataset.locked = 'true';
    accept.title = NO_CHANGE_REASON;
  }
  actions.append(accept, button('Reject', 'quiet', () => onDismiss(li)));
  li.append(text, actions);
  return li;
}

// Renders a card for every suggestion; flag-only ones get a disabled Accept that explains why.
export function renderCards(list, items, { onApply, onDismiss }) {
  list.replaceChildren();
  for (const item of items) list.append(card(item, (li) => onApply(item, li), (li) => onDismiss(item, li)));
}

// Fades a card out, then removes it so the list closes up (a timer, so it works without transitions).
export function removeCard(li) {
  li.classList.add('gone');
  setTimeout(() => li.remove(), 300);
}

export function removeCardFor(list, commentId) {
  for (const li of list.querySelectorAll('li.card')) if (li.dataset.commentId === commentId) removeCard(li);
}

export function setBusy(li, busy) {
  li.classList.toggle('busy', busy);
  for (const b of li.querySelectorAll('button')) b.disabled = busy || b.dataset.locked === 'true';
}
