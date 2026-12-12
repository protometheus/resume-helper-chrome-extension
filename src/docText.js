// Turns a Docs API document into its plain text, reading paragraphs and table cells in order.
// segments map text offsets back to document indexes: one per text run.

function collect(content, out) {
  for (const item of content || []) {
    if (item.paragraph) {
      for (const el of item.paragraph.elements || []) {
        if (el.textRun?.content) out.push({ content: el.textRun.content, index: el.startIndex ?? 0 });
      }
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
  let offset = 0;
  for (const run of runs) {
    segments.push({ offset, index: run.index });
    offset += run.content.length;
  }
  return { text: runs.map((r) => r.content).join(''), segments };
}

// Text offsets and Docs indexes both count UTF-16 code units; runs can be separated by gaps (images, cells).
export function textToDocIndex(segments, offset) {
  let seg = segments[0];
  for (const s of segments) {
    if (s.offset > offset) break;
    seg = s;
  }
  return seg.index + offset - seg.offset;
}
