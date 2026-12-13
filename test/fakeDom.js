export class FakeNode {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.dataset = {};
    this.disabled = false;
    this.title = '';
    this.classList = { toggle() {}, add() {} };
  }
  set textContent(t) { this.text = t; }
  addEventListener() {}
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  find(tag, out = []) {
    if (this.tag === tag) out.push(this);
    for (const c of this.children) c.find(tag, out);
    return out;
  }
  querySelectorAll(sel) { return this.find(sel); }
}

export function installDocument() {
  globalThis.document = { createElement: (tag) => new FakeNode(tag) };
}

// A plain-object tree of what a card render produced, for snapshots.
export function serialize(node) {
  const out = { tag: node.tag };
  if (node.className) out.class = node.className;
  if (node.text !== undefined) out.text = node.text;
  if (node.disabled) out.disabled = true;
  if (node.title) out.title = node.title;
  if (Object.keys(node.dataset).length) out.data = { ...node.dataset };
  if (node.children.length) out.children = node.children.map(serialize);
  return out;
}
