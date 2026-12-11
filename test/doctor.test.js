import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkManifest, extensionIdFromKey, formatReport } from '../scripts/doctorChecks.js';

const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'));

test('the committed key yields the fixed extension ID', () => {
  assert.equal(extensionIdFromKey(manifest.key), 'hplmfekkgbifcdnghiplkfjbafalnegb');
});

test('placeholder client id fails, the committed manifest passes', () => {
  const byName = (m) => Object.fromEntries(checkManifest(m).map((r) => [r.name, r.pass]));
  const placeholder = { ...manifest, oauth2: { client_id: 'REPLACE_ME.apps.googleusercontent.com' } };
  assert.equal(byName(placeholder)['OAuth client_id set'], false);
  assert.equal(byName(placeholder)['extension ID matches'], true);
  assert.ok(Object.values(byName(manifest)).every(Boolean));
});

test('missing or wrong key fails with FAIL lines', () => {
  const noKey = { ...manifest, key: undefined };
  const report = formatReport(checkManifest(noKey));
  assert.match(report, /FAIL {2}manifest key present/);
  assert.match(report, /FAIL {2}extension ID matches/);
  assert.match(formatReport(checkManifest(manifest)), /PASS {2}manifest key present/);
});

test('manifest declares the required permissions and scope', () => {
  assert.deepEqual([...manifest.permissions].sort(), ['identity', 'identity.email', 'sidePanel', 'storage']);
  assert.deepEqual(manifest.oauth2.scopes, ['https://www.googleapis.com/auth/documents']);
});
