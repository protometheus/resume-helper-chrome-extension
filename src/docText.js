// Turns a Docs API document into its plain text, reading paragraphs and table cells in order.

function collect(content, out) {
  for (const item of content || []) {
    if (item.paragraph) {
      for (const el of item.paragraph.elements || []) if (el.textRun?.content) out.push(el.textRun.content);
    } else if (item.table) {
      for (const row of item.table.tableRows || []) {
        for (const cell of row.tableCells || []) collect(cell.content, out);
      }
    }
  }
}

export function docToText(doc) {
  const parts = [];
  collect(doc?.body?.content, parts);
  return { text: parts.join('') };
}
