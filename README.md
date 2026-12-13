# resume-helper-chrome-extension

A Manifest V3 Chrome extension that reviews a resume open in Google Docs. It asks the local `job-board-backend` for rule-based suggestions, and posts each one as a comment on the doc (through the Google Drive API). The side panel lists the suggestions with **Accept** and **Reject** buttons. It needs backend PR [#38](https://github.com/protometheus/job-board-backend/pull/38) (`POST /api/resume/review`), already merged, and the backend change that gives `target-skill` suggestions an example bullet (`feat/skill-example-bullets`).

No bundler and no runtime dependencies. Node 24 (`.nvmrc`) is only needed for tests.

## Quick start

1. Start the backend, either way:
   - in `job-board-frontend`: `npm run services:start` (also `:stop`, `:restart`, `:status`)
   - in `job-board-backend`: `go run ./cmd/jobboard` (listens on `127.0.0.1:8080`)
2. `npm run doctor` and check that every line says PASS.
3. Open `chrome://extensions`, turn on Developer mode, click **Load unpacked**, and pick this folder. After any change to `manifest.json`, click the reload icon on the extension card.
4. Click the extension's toolbar icon to open the side panel and click **Sign in** (uses your Chrome profile's Google account).
5. Open a resume in Google Docs. A "Want help editing your resume?" toast appears; click **Yes** (or click the toolbar icon). In the side panel, optionally type a target job title and click **Scan**. Each suggestion appears as a comment in the doc and as a card in the panel. **Accept** makes the edit in the doc (a missing skill adds an example bullet after your last Experience bullet; fill in its `[brackets]`), the comment is then deleted from the doc. **Reject** leaves the text alone and resolves the comment. You can also resolve or delete a comment in the doc yourself; its card then disappears from the panel within a few seconds. Discarded suggestions do not come back on rescan. Notes that need your own facts, such as a missing number, also get a card, but with **Accept** grayed out (hover for the reason); edit the doc yourself or **Reject** it.

## Google sign-in

The OAuth client ID is already set in `manifest.json` (`oauth2.client_id`). The extension ID is fixed by the manifest `key`: `hplmfekkgbifcdnghiplkfjbafalnegb`. Two things must hold for sign-in to work:

- The OAuth client's **Item ID** is `hplmfekkgbifcdnghiplkfjbafalnegb`.
- The Google account you sign in with is listed as a **test user** on the OAuth consent screen.

If `client_id` still contains `REPLACE_ME`, the Sign in button shows "Set your Google OAuth client ID in manifest.json — see README" instead of failing.

### Reference: creating your own OAuth client

1. Go to https://console.cloud.google.com/ and click the project picker, then **New project**. Name it and click **Create**.
2. Open **APIs & Services > Library**, enable both **Google Docs API** and **Google Drive API** (search, click, **Enable**).
3. Open **APIs & Services > OAuth consent screen** (or **Google Auth Platform > Branding**). Choose user type **External**, fill in the app name and your email, and save. Keep the publishing status **Testing**.
4. Under **Audience** (or **Test users**), click **Add users** and add your own Google account.
5. Under **Data Access** (or **Scopes**), click **Add or remove scopes** and add `https://www.googleapis.com/auth/drive` (needed to comment on and edit your doc). If you signed in before this change, add the scope, then sign out and sign in again.
6. Open **APIs & Services > Credentials > Create credentials > OAuth client ID**. Application type **Chrome Extension**. Set **Item ID** to `hplmfekkgbifcdnghiplkfjbafalnegb`. Click **Create**.
7. Copy the client ID into `oauth2.client_id` in `manifest.json`, run `npm run doctor`, reload the extension at `chrome://extensions`, and sign in.

## Development

- `npm test` runs the hermetic `node:test` suite (fake `chrome`, fake `fetch`); `npm run test:verbose` shows names.
- `npm run doctor` checks `manifest.json`: key present, computed extension ID equals the expected one, client ID is not a placeholder.
- `npm run test:integration` runs the live backend contract test; see Testing.
- Never commit the signing key (`*.pem`).

## Testing

Layers:

1. **Unit** (`test/*.test.js`): hermetic `node:test` with a fake `chrome` (`test/fakeChrome.js`), a fake DOM (`test/fakeDom.js`) and a fake `fetch`. No network, made-up resume text only.
2. **Regression** (`test/regression/*.test.js`, part of `npm test`): golden snapshots of the scan pipeline and the manifest. Fixtures are in `test/regression/fixtures/` (a made-up Google Docs JSON and a backend review response); goldens are in `test/regression/golden/`.
3. **Integration** (`test/integration/backend.live.js`, not part of `npm test`): the real `backendClient.js` with the extension's `Origin` against a running `job-board-backend`.

How to run:

- `npm test` (or `npm run test:verbose`): layers 1 and 2. A golden diff fails the test.
- `UPDATE_GOLDEN=1 npm test`: rewrite the goldens, then review `git diff test/regression/golden` before committing.
- `npm run test:integration`: layer 3. `BACKEND_URL` defaults to `http://127.0.0.1:8080`. It skips when the backend is unreachable; `REQUIRE_BACKEND=1` makes that a failure. Locally: `PORT=8099 DATA_DIR=$(mktemp -d) go run ./cmd/jobboard` in `job-board-backend`, then `BACKEND_URL=http://127.0.0.1:8099 npm run test:integration`.
- `npm run doctor`: manifest sanity check (key, extension ID, client ID).

CI (`.github/workflows/tests.yml`): the `test` job runs `npm test` on every PR and push to `main`. The `integration` job checks out `protometheus/job-board-backend` into `backend/`, installs Go from its `go.mod`, starts `go run ./cmd/jobboard`, waits for `/healthz`, and runs `npm run test:integration` with `REQUIRE_BACKEND=1`. The backend repo is private, so the default `GITHUB_TOKEN` cannot read it: the job runs only by hand (Actions > Tests > Run workflow) and needs a repository secret `BACKEND_REPO_TOKEN`, a read-only token for that repo.

Coverage by module:

| Module | Covered by |
| --- | --- |
| `docText.js`, `resumeDetect.js`, `sections.js`, `change.js`, `commentText.js`, `sidepanel/cards.js` | unit tests and the pipeline goldens (`scanPipeline.test.js`) |
| `backendClient.js` | unit test (fake `fetch`) and the live integration test |
| `manifest.json`, extension ID | `manifest.test.js` golden, `npm run doctor` |
| `auth.js`, `docsApi.js`, `driveApi.js`, `googleFetch.js`, `store.js`, `scanLoop.js`, `applyEdit.js`, `suggestionActions.js`, `panelSync.js`, `router.js`, `keepAlive.js`, `docUrl.js` | unit tests |
| `background.js`, `content.js`, `contentMain.js`, `toast.js`, `messaging.js`, `popup/`, `sidepanel/panel.js` | no direct tests |

Known gaps: no test runs in real Chrome (message passing, the service worker lifecycle, the side panel and toast DOM); Google APIs are only faked, so a Docs or Drive API change is not caught; the integration test checks the rules-based review shape, not the LLM mode.

## Privacy

Resume text lives only in memory and goes only to the local backend. The only other places it appears are the short quoted excerpt in each comment, which is posted to Google Drive on the same document, and the edit you choose to apply. Only dismissed suggestion IDs, the comment-to-suggestion ID map and prompt dismissals are kept, in `chrome.storage.session`.

## Known limits

- Suggestions are rule-based, not AI-written.
- Applied suggestions are normal edits, not Suggesting-mode changes (the Google Docs API cannot create those); use Docs' version history to undo one. Google Docs does not pin comments made through the API to a line, so the comment quotes the text and the panel names the section.
- Bullets are found by a typed marker such as `•` or `-`. Docs' own list bullets are not part of the text, so an example bullet for a missing skill then falls back to a note on the Skills line.
- The side panel is used instead of a popup: clicking the toolbar icon opens it, and sign in/out lives there.
- A resolved comment stays discarded for good. A deleted comment is remembered only for the browser session.
- Scanning needs the Drive scope, which covers all your Drive files; the extension only reads, comments on and edits the open doc.
- Text is read from the first tab of a document.
- The backend must be running on `127.0.0.1:8080`; otherwise the panel says to start it.
