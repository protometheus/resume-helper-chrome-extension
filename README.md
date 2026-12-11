# job-board-chrome-extension

A Manifest V3 Chrome extension that reviews a resume open in Google Docs. It asks the local `job-board-backend` for rule-based suggestions, shows them in a side panel, and applies the edits you accept through the Google Docs API. It needs backend PR [#38](https://github.com/protometheus/job-board-backend/pull/38) (`POST /api/resume/review`), already merged.

No bundler and no runtime dependencies. Node 24 (`.nvmrc`) is only needed for tests.

## Quick start

1. Start the backend, either way:
   - in `job-board-frontend`: `npm run services:start` (also `:stop`, `:restart`, `:status`)
   - in `job-board-backend`: `go run ./cmd/jobboard` (listens on `127.0.0.1:8080`)
2. `npm run doctor` and check that every line says PASS.
3. Open `chrome://extensions`, turn on Developer mode, click **Load unpacked**, and pick this folder. After any change to `manifest.json`, click the reload icon on the extension card.
4. Click the extension's toolbar icon to open the side panel and click **Sign in** (uses your Chrome profile's Google account).
5. Open a resume in Google Docs. A "Want help editing your resume?" toast appears; click **Yes**. Click an underlined span, then **Accept changes** or **Discard**.

## Google sign-in

The OAuth client ID is already set in `manifest.json` (`oauth2.client_id`). The extension ID is fixed by the manifest `key`: `hplmfekkgbifcdnghiplkfjbafalnegb`. Two things must hold for sign-in to work:

- The OAuth client's **Item ID** is `hplmfekkgbifcdnghiplkfjbafalnegb`.
- The Google account you sign in with is listed as a **test user** on the OAuth consent screen.

If `client_id` still contains `REPLACE_ME`, the Sign in button shows "Set your Google OAuth client ID in manifest.json — see README" instead of failing.

### Reference: creating your own OAuth client

1. Go to https://console.cloud.google.com/ and click the project picker, then **New project**. Name it and click **Create**.
2. Open **APIs & Services > Library**, search for **Google Docs API**, click it, then **Enable**.
3. Open **APIs & Services > OAuth consent screen** (or **Google Auth Platform > Branding**). Choose user type **External**, fill in the app name and your email, and save. Keep the publishing status **Testing**.
4. Under **Audience** (or **Test users**), click **Add users** and add your own Google account.
5. Under **Data Access** (or **Scopes**), click **Add or remove scopes** and add `https://www.googleapis.com/auth/documents`. Save.
6. Open **APIs & Services > Credentials > Create credentials > OAuth client ID**. Application type **Chrome Extension**. Set **Item ID** to `hplmfekkgbifcdnghiplkfjbafalnegb`. Click **Create**.
7. Copy the client ID into `oauth2.client_id` in `manifest.json`, run `npm run doctor`, reload the extension at `chrome://extensions`, and sign in.

## Development

- `npm test` runs the hermetic `node:test` suite (fake `chrome`, fake `fetch`); `npm run test:verbose` shows names.
- `npm run doctor` checks `manifest.json`: key present, computed extension ID equals the expected one, client ID is not a placeholder.
- Never commit the signing key (`*.pem`).

## Privacy

Resume text lives only in memory and goes only to the local backend. Only dismissed suggestion IDs and prompt dismissals are kept, in `chrome.storage.session`.

## Known limits

- Suggestions are rule-based, not AI-written.
- Underlines appear in the side panel's copy of the text, not on the Google Doc page.
- The side panel is used instead of a popup: clicking the toolbar icon opens it, and sign in/out lives there.
- A suggestion that spans an image, page break or other non-text element cannot be applied; it is skipped and the doc is rescanned.
- If the doc changes between scan and Accept, the edit is not applied and the doc is rescanned.
- Text is read from the first tab of a document.
- The backend must be running on `127.0.0.1:8080`; otherwise the panel says to start it.
