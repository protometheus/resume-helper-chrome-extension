import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderCards, setBusy } from '../src/sidepanel/cards.js';

class FakeNode {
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

globalThis.document = { createElement: (tag) => new FakeNode(tag) };

const item = (replacement) => ({ commentId: 'c1', section: 'Experience', suggestion: { title: 'T', original: 'foo', replacement } });

test('a flag-only suggestion still gets a card, with Accept disabled and explained', () => {
  const list = new FakeNode('ul');
  renderCards(list, [item(null)], { onApply() {}, onDismiss() {} });
  assert.equal(list.children.length, 1);
  const [accept, reject] = list.find('button');
  assert.equal(accept.disabled, true);
  assert.match(accept.title, /No automatic change/);
  assert.equal(reject.disabled, false);
});

test('a suggestion with a change has Accept enabled, and busy state keeps locked buttons locked', () => {
  const list = new FakeNode('ul');
  renderCards(list, [item('bar'), item(null)], { onApply() {}, onDismiss() {} });
  const [first, second] = list.children;
  assert.equal(first.find('button')[0].disabled, false);
  setBusy(second, true);
  setBusy(second, false);
  assert.equal(second.find('button')[0].disabled, true);
  assert.equal(second.find('button')[1].disabled, false);
});
