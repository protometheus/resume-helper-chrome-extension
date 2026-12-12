# job-board-chrome-extension

A Manifest V3 Chrome extension that reviews a resume open in Google Docs. It asks the local `job-board-backend` for rule-based suggestions, and posts each one as a comment on the doc (through the Google Drive API) for you to apply or discard. It needs backend PR [#38](https://github.com/protometheus/job-board-backend/pull/38) (`POST /api/resume/review`), already merged.

No bundler and no runtime dependencies. Node 24 (`.nvmrc`) is only needed for tests.

## Quick start

1. Start the backend, either way:
   - in `job-board-frontend`: `npm run services:start` (also `:stop`, `:restart`, `:status`)
   - in `job-board-backend`: `go run ./cmd/jobboard` (listens on `127.0.0.1:8080`)
2. `npm run doctor` and check that every line says PASS.
3. Open `chrome://extensions`, turn on Developer mode, click **Load unpacked**, and pick this folder. After any change to `manifest.json`, click the reload icon on the extension card.
4. Click the extension's toolbar icon to open the side panel and click **Sign in** (uses your Chrome profile's Google account).
5. Open a resume in Google Docs. A "Want help editing your resume?" toast appears; click **Yes** (or click the toolbar icon). In the side panel, optionally type a target job title and click **Scan**. Each suggestion appears as a comment in the doc; make the edit yourself, or resolve or delete the comment to discard it. Discarded suggestions do not come back on rescan.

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
5. Under **Data Access** (or **Scopes**), click **Add or remove scopes** and add `https://www.googleapis.com/auth/drive` (needed to comment on your doc). If you signed in before this change, add the scope, then sign out and sign in again.
6. Open **APIs & Services > Credentials > Create credentials > OAuth client ID**. Application type **Chrome Extension**. Set **Item ID** to `hplmfekkgbifcdnghiplkfjbafalnegb`. Click **Create**.
7. Copy the client ID into `oauth2.client_id` in `manifest.json`, run `npm run doctor`, reload the extension at `chrome://extensions`, and sign in.

## Development

- `npm test` runs the hermetic `node:test` suite (fake `chrome`, fake `fetch`); `npm run test:verbose` shows names.
- `npm run doctor` checks `manifest.json`: key present, computed extension ID equals the expected one, client ID is not a placeholder.
- Never commit the signing key (`*.pem`).

## Privacy

Resume text lives only in memory and goes only to the local backend. The only other place it appears is the short quoted excerpt in each comment, which is posted to Google Drive on the same document. Only dismissed suggestion IDs, the comment-to-suggestion ID map and prompt dismissals are kept, in `chrome.storage.session`.

## Known limits

- Suggestions are rule-based, not AI-written.
- Suggestions are comments, not tracked edits: the Google Docs API cannot create Suggesting-mode changes, so you make each edit by hand. Docs may list a comment without highlighting its span; the comment quotes the text.
- The side panel is used instead of a popup: clicking the toolbar icon opens it, and sign in/out lives there.
- A resolved comment stays discarded for good. A deleted comment is remembered only for the browser session.
- Scanning needs the Drive scope, which covers all your Drive files; the extension only reads and comments on the open doc.
- Text is read from the first tab of a document.
- The backend must be running on `127.0.0.1:8080`; otherwise the panel says to start it.
