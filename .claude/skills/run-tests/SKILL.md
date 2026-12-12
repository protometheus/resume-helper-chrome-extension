---
name: run-tests
description: Run this extension's checks and tests (npm run doctor, node:test suite) on Node 24, then evaluate the results — summarize pass/fail, diagnose each failure, and flag changed source files with no test changes. Invoke ONLY when the user runs /run-tests or asks for a test run, or when a change meets the "large change" rule in CLAUDE.md (Testing defaults). Never after small edits.
argument-hint: "[test file or glob]"
---

# Run tests and evaluate

Run the checks, then **evaluate** them. Don't edit code or tests while doing this; propose fixes and let the user decide.

## 1. Use Node 24

```bash
export NVM_DIR="$HOME/.nvm" && . "$NVM_DIR/nvm.sh" >/dev/null && nvm use >/dev/null && node --version
```

If it isn't `v24.x`, stop and tell the user to run `nvm install`. If `node_modules` is missing, run `npm ci --no-fund`.

## 2. Run

Save output under the session scratchpad.

- **Manifest check:** `npm run doctor` (pinned ID, minimal permissions, no key files).
- **Whole suite:** `NO_COLOR=1 npm run test:verbose > <scratchpad>/test-output.txt 2>&1; echo "exit=$?"`
- **Subset:** `NO_COLOR=1 node --test --test-reporter=spec <files> > <scratchpad>/test-output.txt 2>&1; echo "exit=$?"`

Summarize with the CI script: `node scripts/ci/summarize-tests.cjs <scratchpad>/test-output.txt <exit-code> "Node $(node --version)"`.

Tests are hermetic (fake `chrome`, fake `fetch`, made-up resume text). A test that hangs or needs the network is a bug in the test.

## 3. Evaluate failures

For each failure, read the `✖` block, the test and the source. Report: what failed (test, file, expected vs actual), the likely cause (code regression, outdated test, fixture problem, environment), and a proposed fix with `file:line`. Report a shared cause once.

## 4. Coverage gaps

```bash
git fetch -q origin main
git diff --name-only origin/main...HEAD; git diff --name-only; git ls-files --others --exclude-standard
```

List changed files under `src/` with no matching change under `test/`, and the behavior that looks untested.

## 5. Report

1. Summary table, or "N/N passed", plus the doctor result.
2. Each failure with cause and fix.
3. Coverage gaps, or "none".
4. **Verdict:** ready to commit, or what needs attention first.
