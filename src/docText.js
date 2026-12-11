// Turns a Docs API document into plain text plus a map back to Docs indexes.
// Docs indexes are UTF-16 code units and body content starts at index 1, the same
// unit as JavaScript string offsets, so each text run maps with a constant shift.

function paragraphRuns(paragraph) {
  return (paragraph.elements || []).filter((e) => e.textRun?.content);
}

function collect(content, out) {
  for (const item of content || []) {
    if (item.paragraph) {
      for (const el of paragraphRuns(item.paragraph)) out.push({ docStart: el.startIndex, content: el.textRun.content });
    } else if (item.table) {
      for (const row of item.table.tableRows || []) {
        for (const cell of row.tableCells || []) collect(cell.content, out);
      }
    }
  }
}

export function docToText(doc) {
  const runs = [];
  collect(doc?.body?.content, runs);
  const segments = [];
  let text = '';
  for (const run of runs) {
    segments.push({ textStart: text.length, docStart: run.docStart, length: run.content.length });
    text += run.content;
  }
  return { text, segments };
}

function segmentAt(segments, offset) {
  return segments.find((s) => offset >= s.textStart && offset < s.textStart + s.length);
}

// Maps [start, end) in the text to Docs {startIndex, endIndex}, or null when the span
// is empty, outside the text, or crosses something that is not text (an image, a break).
export function toDocRange(segments, start, end) {
  if (!(end > start)) return null;
  const first = segmentAt(segments, start);
  const last = segmentAt(segments, end - 1);
  if (!first || !last) return null;
  const startIndex = first.docStart + (start - first.textStart);
  const endIndex = last.docStart + (end - last.textStart);
  return endIndex - startIndex === end - start ? { startIndex, endIndex } : null;
}
