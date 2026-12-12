const MARKER = /\[resume-review:([\w-]+)\]\s*$/;

function headline(s) {
  if (s.replacement === null) return `${s.title}: “${s.original}”`;
  if (s.replacement === '') return `${s.title}: delete “${s.original}”`;
  return `${s.title}: replace “${s.original}” with “${s.replacement}”`;
}

export function commentText(s) {
  return {
    content: `${headline(s)}\n${s.detail}\n[resume-review:${s.id}]`,
    quotedFileContent: { mimeType: 'text/plain', value: s.original },
  };
}

export function parseMarker(content) {
  return typeof content === 'string' ? content.match(MARKER)?.[1] || null : null;
}
