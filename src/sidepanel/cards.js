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

function card({ suggestion, section, commentId }, onApply, onDismiss) {
  const li = el('li', 'card');
  li.dataset.commentId = commentId;
  const text = el('div', 'text');
  const where = section ? `${section} · ${changeText(suggestion)}` : changeText(suggestion);
  text.append(el('div', 'title', suggestion.title), el('div', 'where', where));
  const actions = el('div', 'actions');
  actions.append(button('Accept', 'primary', () => onApply(li)), button('Reject', 'quiet', () => onDismiss(li)));
  li.append(text, actions);
  return li;
}

// Renders a card for each suggestion that has a change to apply; returns how many flag-only ones were left out.
export function renderCards(list, items, { onApply, onDismiss }) {
  list.replaceChildren();
  const cards = items.filter((i) => i.suggestion.replacement !== null);
  for (const item of cards) list.append(card(item, (li) => onApply(item, li), (li) => onDismiss(item, li)));
  return items.length - cards.length;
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
  for (const b of li.querySelectorAll('button')) b.disabled = busy;
}
