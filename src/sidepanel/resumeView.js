// Renders the resume text with suggestion spans underlined. Suggestions arrive ordered by position.
export function renderResume(container, text, suggestions, { selectedId, onSelect }) {
  container.replaceChildren();
  let cursor = 0;
  for (const s of suggestions) {
    if (s.start < cursor || s.end <= s.start) continue;
    container.append(text.slice(cursor, s.start));
    const span = document.createElement('span');
    span.className = s.id === selectedId ? 'flag active' : 'flag';
    span.textContent = text.slice(s.start, s.end);
    span.addEventListener('click', () => onSelect(s));
    container.append(span);
    cursor = s.end;
  }
  container.append(text.slice(cursor));
}
