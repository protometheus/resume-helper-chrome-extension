# CLAUDE.md

## What this project is
A Manifest V3 Chrome extension. It detects a resume open in Google Docs, asks the local `job-board-backend` (`POST /api/resume/review`) for rule-based suggestions, and posts each one as a comment on the doc through the Google Drive API (the side panel is only a Scan button and an optional target job title). Plain JavaScript ES modules, no bundler, no runtime dependencies, Node 24 (`.nvmrc`) for tests.

## Architecture rules
1. **The backend owns the rules.** Suggestion logic lives in `job-board-backend`; this repo only scans, displays and applies. Keep the contract in sync with the backend README.
2. **Backend calls go through the service worker.** The backend checks the `Origin` header (`chrome-extension://<id>`); only `background.js` calls `backendClient.js`. Other contexts use message passing.
3. **Fixed extension ID.** The manifest `key` pins the ID `hplmfekkgbifcdnghiplkfjbafalnegb`. Never commit the private key or any `.pem`. `npm run doctor` checks the manifest.
4. **Small modules, small functions.** Files stay around 200 lines or less. No dead or commented-out code.
5. **Pure logic is separate from Chrome APIs** (`resumeDetect.js`, `docText.js`) so it is testable in Node.
6. **Minimal dependencies.** No runtime dependencies; use the standard library and platform APIs.
7. **Tests accompany changes**, using `node:test` with a fake `chrome` and a fake `fetch`. Tests are hermetic: no network, no real Google account, made-up resume text only.

## Security and privacy rules
1. **Resume text stays in memory.** Never write it to storage, logs or the network except the local backend and, as quoted excerpts in comments, Google Drive for the same document. Only dismissed suggestion IDs, the comment-ID to suggestion-ID map and prompt dismissals go in `chrome.storage.session`.
2. **No `innerHTML`**, `eval`, inline scripts or handlers. Build DOM with `createElement` and `textContent`. Treat all document and backend text as untrusted.
3. **Least privilege.** Keep `permissions` and `host_permissions` minimal; the only host with a backend is `http://127.0.0.1:8080`.
4. **Tokens.** Get OAuth tokens only via `chrome.identity.getAuthToken`; on a 401 remove the cached token and retry once. Never store tokens ourselves.
5. **Error messages** shown to users are generic; never include resume text.
6. **CI least privilege.** Workflows default to `contents: read`; `claude-review.yml` is the only one reading `CLAUDE_CODE_OAUTH_TOKEN`, runs on `pull_request` only, and pins its action by commit.

## Shipping
Branch from `main` (`feat/…`, `fix/…`), open a PR, wait for the Tests check, squash-merge. Commit messages and PR bodies carry the attribution lines. The change that adds backend behavior merges first; name the dependency in the PR.
