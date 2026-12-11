export const BACKEND_URL = 'http://127.0.0.1:8080/api/resume/review';
const START_HINT = 'Start job-board-backend (go run ./cmd/jobboard) and try again.';

const STATUS_MESSAGES = {
  400: 'The backend rejected the request (target role or dismissed list too long).',
  403: 'The backend rejected this extension (origin not allowed).',
  413: 'The resume is too large to review (limit 256 KB).',
};

export async function review({ text, targetRole, dismissed }, fetchFn = fetch) {
  const body = { text };
  if (targetRole) body.targetRole = targetRole;
  if (dismissed?.length) body.dismissed = dismissed;
  let res;
  try {
    res = await fetchFn(BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(START_HINT);
  }
  if (!res.ok) throw new Error(STATUS_MESSAGES[res.status] || `The backend returned an error (${res.status}).`);
  return res.json();
}
