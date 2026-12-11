import { createHash } from 'node:crypto';
import { EXPECTED_EXTENSION_ID, isPlaceholderClientId } from '../src/clientId.js';

// Chrome derives the extension ID from the first 16 bytes of SHA-256(DER public key), hex mapped 0-f to a-p.
export function extensionIdFromKey(keyBase64) {
  const der = Buffer.from(keyBase64, 'base64');
  const hex = createHash('sha256').update(der).digest('hex').slice(0, 32);
  return [...hex].map((c) => String.fromCharCode('a'.charCodeAt(0) + parseInt(c, 16))).join('');
}

export function checkManifest(manifest) {
  const key = manifest.key;
  const computed = key ? extensionIdFromKey(key) : '';
  const clientId = manifest.oauth2?.client_id;
  return [
    { name: 'manifest key present', pass: Boolean(key), detail: key ? '' : 'add the "key" field' },
    {
      name: 'extension ID matches',
      pass: computed === EXPECTED_EXTENSION_ID,
      detail: `computed ${computed || '(none)'}, expected ${EXPECTED_EXTENSION_ID}`,
    },
    {
      name: 'OAuth client_id set',
      pass: !isPlaceholderClientId(clientId),
      detail: isPlaceholderClientId(clientId) ? 'still a placeholder; see README' : '',
    },
  ];
}

export function formatReport(results) {
  const lines = results.map((r) => `${r.pass ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? ` (${r.detail})` : ''}`);
  return lines.join('\n');
}
