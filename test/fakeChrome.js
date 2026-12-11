export function installChrome({ clientId = 'abc.apps.googleusercontent.com', tokens = ['tok1'], email = 'me@example.com' } = {}) {
  const calls = { removed: [], interactive: [] };
  const queue = [...tokens];
  const session = {};
  globalThis.chrome = {
    runtime: { getManifest: () => ({ oauth2: { client_id: clientId } }) },
    identity: {
      getAuthToken: async ({ interactive }) => {
        calls.interactive.push(interactive);
        if (!queue.length) throw new Error('not signed in');
        return { token: queue.shift() };
      },
      removeCachedAuthToken: async ({ token }) => { calls.removed.push(token); },
      getProfileUserInfo: async () => ({ email }),
    },
    storage: {
      session: {
        get: async (key) => ({ [key]: session[key] }),
        set: async (obj) => Object.assign(session, obj),
      },
    },
  };
  return { calls, session };
}

export const jsonResponse = (status, body) => ({ ok: status < 300, status, json: async () => body });
