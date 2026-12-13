import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const DIR = new URL('./golden/', import.meta.url);
const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8'));

export const loadFixture = fixture;

// Compares value with test/regression/golden/<name>.json; UPDATE_GOLDEN=1 rewrites the file instead.
export function expectGolden(name, value) {
  const file = new URL(`${name}.json`, DIR);
  const actual = `${JSON.stringify(value, null, 2)}\n`;
  if (process.env.UPDATE_GOLDEN === '1') {
    mkdirSync(DIR, { recursive: true });
    writeFileSync(file, actual);
    return;
  }
  let expected;
  try {
    expected = readFileSync(file, 'utf8');
  } catch {
    assert.fail(`missing golden ${name}.json; run UPDATE_GOLDEN=1 npm test and review the diff`);
  }
  assert.equal(actual, expected, `golden ${name}.json differs; if intended, run UPDATE_GOLDEN=1 npm test`);
}
