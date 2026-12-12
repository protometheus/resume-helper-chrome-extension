---
name: review-pr
description: Review a change to this Chrome extension before it is committed or merged. Checks the diff for bugs, CLAUDE.md architecture and security rules (backend calls only via the service worker, no innerHTML, resume text stays in memory, minimal permissions, pinned extension ID), tests and docs; verifies every finding against the code; fixes must-fix issues inside the change; and reports (and posts to the PR, if one exists, with inline comments on the key parts). Invoke on every finished change before committing or opening a PR, or when the user runs /review-pr [PR number].
argument-hint: "[PR number]"
---

# Review a change

Review as a careful senior reviewer of this extension would. Every finding must be **verified in the code**; if you can't point to a line that proves it, drop it.

## 1. Collect the change

- **With a PR number** in `$ARGUMENTS` (`gh`, or `~/.local/bin/gh`): `gh pr view <n> --json title,body,headRefName,files` and `gh pr diff <n>`.
- **Without one:**
  ```bash
  git fetch -q origin main
  git diff origin/main...HEAD; git diff; git diff --cached; git ls-files --others --exclude-standard
  ```
  Read untracked files in full.

Read the surrounding code (callers, message passing, `manifest.json`), not only the diff. Suggestion rules belong to `job-board-backend`; re-implementing them here is a must-fix.

## 2. Check

**Correctness**
- Wrong conditions, off-by-ones, missing `await`, unhandled rejections, stale async results.
- Empty or missing backend fields; empty or huge documents; Docs API edits applied at stale offsets (apply in reverse order or re-scan).
- `??` / `||` falsy traps.
- The contract matches the backend README (`POST /api/resume/review`).

**Architecture (CLAUDE.md)**
- Only `background.js` calls `backendClient.js`; other contexts use message passing.
- Pure logic (`resumeDetect.js`, `docText.js`) stays free of Chrome APIs.
- Files about 200 lines or fewer; small functions; no dead or commented-out code; no runtime dependencies.
- The manifest `key` is unchanged; no `.pem` or key committed; `npm run doctor` passes.

**Security and privacy (CLAUDE.md)**
- Resume text is never written to storage, logs or the network except the local backend. Only dismissed IDs and prompt dismissals go in `chrome.storage.session`.
- No `innerHTML`, `eval`, inline scripts or handlers; DOM built with `createElement` and `textContent`; document and backend text treated as untrusted.
- `permissions` and `host_permissions` not widened; the only backend host is `http://127.0.0.1:8080`.
- Tokens only via `chrome.identity.getAuthToken`; on 401, remove the cached token and retry once; never stored.
- User-facing errors are generic and never contain resume text.
- Workflows keep `contents: read`; only `claude-review.yml` reads `CLAUDE_CODE_OAUTH_TOKEN`; actions pinned by commit.

**Tests**
- New behavior has a `node:test` test with a fake `chrome` and fake `fetch`: hermetic, made-up resume text.
- If the change meets the large-change rule (CLAUDE.md → Testing defaults) and `run-tests` hasn't run since the last edit, invoke it.

**Docs**
- README and CLAUDE.md match the change. If the contract changed, flag that `job-board-backend` must merge first and be named in the PR.

## 3. Classify

- **Must-fix:** a bug, a security/privacy or CLAUDE.md rule violation, data loss, a broken test or build, a committed key or secret.
- **Should-fix:** missing tests or docs, maintainability, likely edge-case bug.
- **Nit:** naming, wording.

Give each finding `file:line`, one sentence on the problem, one on the fix.

## 4. Act

- Fix must-fix findings inside the change, then re-check those lines.
- Don't fix should-fix or nits unprompted, and don't expand scope. Never merge.

## 5. Report

1. **Verdict:** ✅ Ready, ⚠️ Ready after the listed fixes, or ❌ Needs changes.
2. **Fixed during review.**
3. **Remaining findings**, most severe first.
4. **Checks run:** e.g. "run-tests: N/N (large change)" or "tests not run (small change)".
5. **Key parts to review:** `file:line`: what it is.

If a PR exists (`gh pr view --json number`), post the report as one comment that later reviews update in place:

```bash
# Write the report to <scratchpad>/review.md, first line: <!-- claude-review -->
PR=$(gh pr view --json number --jq .number)
ID=$(gh api "repos/{owner}/{repo}/issues/$PR/comments" --paginate --jq '.[] | select(.body | startswith("<!-- claude-review -->")) | .id' | tail -1)
if [ -n "$ID" ]; then gh api -X PATCH "repos/{owner}/{repo}/issues/comments/$ID" -F body=@<scratchpad>/review.md >/dev/null
else gh pr comment "$PR" --body-file <scratchpad>/review.md; fi
```

## 6. Highlight key parts on the PR

If a PR exists, leave 3–8 inline signposts (fewer for a small PR; never pad), on:
- the message-passing boundary and `background.js` / `backendClient.js` calls,
- manifest permission, host or key changes,
- code that renders document or backend text, or applies edits through the Docs API,
- OAuth token handling and anything touching `chrome.storage.session`.

Skip renames, formatting, docs, test boilerplate and lockfiles. Each comment:

```
<!-- claude-highlight -->
📌 **Key change: <short title>**
<1–3 sentences: what it does, why it matters, what to check.>
```

Anchor on a line in the PR diff on the new side (`"side": "RIGHT"`, `line` from the `@@` hunk headers); a line outside the diff makes GitHub reject the review with 422. Skip spots that already have a highlight with the same path and title:

```bash
PR=$(gh pr view --json number --jq .number)
SHA=$(gh pr view "$PR" --json headRefOid --jq .headRefOid)
gh api "repos/{owner}/{repo}/pulls/$PR/comments" --paginate \
  --jq '.[] | select(.body | startswith("<!-- claude-highlight -->")) | "\(.path)\t\(.body | split("\n")[1])"'
```

Post one review with `event: "COMMENT"` (never APPROVE or REQUEST_CHANGES) from `<scratchpad>/highlights.json`:

```json
{ "commit_id": "<SHA>", "event": "COMMENT",
  "body": "<!-- claude-highlight -->\n📌 Key parts of this PR are highlighted inline. Findings are in the review summary comment.",
  "comments": [ { "path": "src/background.js", "line": 42, "side": "RIGHT",
    "body": "<!-- claude-highlight -->\n📌 **Key change: <title>**\n<explanation>" } ] }
```

```bash
gh api -X POST "repos/{owner}/{repo}/pulls/$PR/reviews" --input <scratchpad>/highlights.json >/dev/null
```

If there is nothing worth highlighting, or no PR yet, post nothing.
