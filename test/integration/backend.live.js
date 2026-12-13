// Live contract test: the real backendClient.js against a running job-board-backend.
// BACKEND_URL (default http://127.0.0.1:8080) names the backend. The test skips when
// it is unreachable unless REQUIRE_BACKEND=1, which CI sets.
import { before, test } from 'node:test';
import assert from 'node:assert/strict';
import { review } from '../../src/backendClient.js';
import { EXPECTED_EXTENSION_ID } from '../../src/clientId.js';

const BASE = (process.env.BACKEND_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');
const ORIGIN = `chrome-extension://${EXPECTED_EXTENSION_ID}`;
const TIMEOUT_MS = 5 * 60_000;

const RESUME = [
  'Jane Doe', 'jane.doe@example.com', '555-010-0100', '',
  'Summary', 'Backend engineer with 7 years of experience building Go services.', '',
  'Experience', 'Senior Backend Engineer, Example Corp',
  '- Built Go and PostgreSQL services on AWS, cutting latency by 40%.',
  '- Led a team of 4 engineers and ran Docker and Kubernetes in production.', '',
  'Skills', 'Go, PostgreSQL, AWS, Docker, Kubernetes, Python', '',
  'Education', 'B.S. Computer Science',
  'Responsible for utilizing tools. Worked on dashboards.',
].join('\n');

// backendClient.js hardcodes 127.0.0.1:8080 and the browser sets Origin; do both here.
const liveFetch = (_url, init) =>
  fetch(`${BASE}/api/resume/review`, { ...init, headers: { ...init.headers, Origin: ORIGIN } });

let reachable = false;
before(async () => {
  try {
    reachable = (await fetch(`${BASE}/healthz`, { signal: AbortSignal.timeout(3000) })).ok;
  } catch {
    reachable = false;
  }
  if (!reachable && process.env.REQUIRE_BACKEND === '1') {
    assert.fail(`REQUIRE_BACKEND=1 but no backend answers at ${BASE}/healthz`);
  }
});

test('review() returns the score and suggestion shape the extension relies on', { timeout: TIMEOUT_MS }, async (t) => {
  if (!reachable) return t.skip(`backend not reachable at ${BASE}`);
  const body = await review({ text: RESUME, targetRole: 'Backend Engineer' }, liveFetch);
  assert.ok(Number.isFinite(body.score) && body.score >= 0 && body.score <= 100, 'score is 0-100');
  assert.ok(Array.isArray(body.suggestions), 'suggestions is an array');
  for (const s of body.suggestions) {
    for (const key of ['id', 'rule', 'title', 'detail', 'start', 'end', 'original', 'replacement']) {
      assert.ok(key in s, `suggestion lacks ${key}`);
    }
    assert.ok(Number.isInteger(s.start) && Number.isInteger(s.end) && s.start <= s.end);
    assert.ok(s.replacement === null || typeof s.replacement === 'string');
    assert.equal(RESUME.slice(s.start, s.end), s.original, 'offsets index into the request text');
  }
});

test('a disallowed origin is rejected with 403 and a friendly message', { timeout: TIMEOUT_MS }, async (t) => {
  if (!reachable) return t.skip(`backend not reachable at ${BASE}`);
  const badOrigin = (_url, init) =>
    fetch(`${BASE}/api/resume/review`, { ...init, headers: { ...init.headers, Origin: 'chrome-extension://evil' } });
  await assert.rejects(review({ text: RESUME }, badOrigin), /origin not allowed/);
});
