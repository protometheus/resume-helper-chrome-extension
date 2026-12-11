function el(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function changeText(s) {
  if (s.replacement === null) return '';
  return s.replacement === '' ? `${s.original}  →  (delete)` : `${s.original}  →  ${s.replacement}`;
}

function actions(s, { onAccept, onDiscard }) {
  const row = el('div', '', 'actions');
  if (s.replacement !== null) row.append(button('Accept changes', () => onAccept(s)));
  row.append(button(s.replacement === null ? 'Dismiss' : 'Discard', () => onDiscard(s)));
  return row;
}

function button(label, onClick) {
  const b = el('button', label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

export function renderCard(container, suggestion, handlers) {
  container.replaceChildren();
  container.hidden = !suggestion;
  if (!suggestion) return;
  container.append(el('h2', suggestion.title), el('p', suggestion.detail));
  const change = changeText(suggestion);
  if (change) container.append(el('div', change, 'change'));
  container.append(actions(suggestion, handlers));
}
