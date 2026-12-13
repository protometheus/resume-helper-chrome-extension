import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extensionIdFromKey } from '../../scripts/doctorChecks.js';
import { EXPECTED_EXTENSION_ID } from '../../src/clientId.js';
import { expectGolden } from './golden.js';

const manifest = JSON.parse(readFileSync(new URL('../../manifest.json', import.meta.url), 'utf8'));

// The key is public and already in manifest.json; the golden records only that it exists and the ID it yields.
test('manifest security surface matches the golden', () => {
  expectGolden('manifest', {
    manifest_version: manifest.manifest_version,
    permissions: manifest.permissions,
    host_permissions: manifest.host_permissions,
    oauth_scopes: manifest.oauth2?.scopes,
    content_script_matches: manifest.content_scripts.map((c) => c.matches),
    web_accessible_resources: manifest.web_accessible_resources,
    keyPresent: typeof manifest.key === 'string' && manifest.key.length > 0,
    extensionId: extensionIdFromKey(manifest.key),
  });
});

test('the derived extension ID is the pinned one', () => {
  assert.equal(extensionIdFromKey(manifest.key), EXPECTED_EXTENSION_ID);
});
