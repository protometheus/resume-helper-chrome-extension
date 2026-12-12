// Reads a backend suggestion as a change: flag only, delete, replace, or insert a new line after the original.
const MARKER = /^\s*(?:[•●▪◦‣∙·*–-]|\d{1,2}[.)])?\s*/;

function insertedLine(s) {
  if (!s.replacement.startsWith(`${s.original}\n`)) return null;
  return s.replacement.slice(s.original.length + 1).replace(MARKER, '');
}

export function describeChange(s) {
  if (s.replacement === null) return { kind: 'flag' };
  if (s.replacement === '') return { kind: 'delete' };
  const line = insertedLine(s);
  return line === null ? { kind: 'replace', text: s.replacement } : { kind: 'insert', text: line };
}

export function shorten(text, max) {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}
