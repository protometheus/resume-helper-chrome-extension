import test from 'node:test';
import assert from 'node:assert/strict';
import { installChrome } from './fakeChrome.js';
import * as auth from '../src/auth.js';

test('placeholder client id blocks sign in with a clear message', async () => {
  const { calls } = installChrome({ clientId: 'REPLACE_ME.apps.googleusercontent.com' });
  assert.equal(auth.isConfigured(), false);
  await assert.rejects(auth.signIn(), { message: auth.NOT_CONFIGURED_MESSAGE });
  assert.equal(calls.interactive.length, 0);
});

test('sign in is interactive and returns the profile email', async () => {
  const { calls } = installChrome();
  assert.equal(await auth.signIn(), 'me@example.com');
  assert.deepEqual(calls.interactive, [true]);
});

test('sign out removes the cached token and revokes it', async () => {
  const { calls } = installChrome({ tokens: ['t9'] });
  const urls = [];
  await auth.signOut(async (url) => { urls.push(url); return {}; });
  assert.deepEqual(calls.removed, ['t9']);
  assert.match(urls[0], /revoke\?token=t9/);
});

test('signed-in email is null when no token is available', async () => {
  installChrome({ tokens: [] });
  assert.equal(await auth.getSignedInEmail(), null);
});
