import { describeChange } from './change.js';

function headline(s, change) {
  if (change.kind === 'flag') return `${s.title}: “${s.original}”`;
  if (change.kind === 'delete') return `${s.title}: delete “${s.original}”`;
  if (change.kind === 'insert') return s.title;
  return `${s.title}: replace “${s.original}” with “${change.text}”`;
}

function body(s, change) {
  const lead = change.kind === 'insert' ? `Add this bullet after the quoted line:\n“${change.text}”\n\n` : '';
  return lead + s.detail;
}

// Plain text only: no machine marker. Docs shows the quote above the comment.
export function commentText(s) {
  const change = describeChange(s);
  return {
    content: `${headline(s, change)}\n\n${body(s, change)}`,
    quotedFileContent: { mimeType: 'text/plain', value: s.original },
  };
}
