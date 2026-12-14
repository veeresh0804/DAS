// Coalesce concurrent requests without caching a token across account changes.
export function createTokenProvider(request: typeof fetch = fetch) {
  let pending: Promise<string | null> | null = null;
  return function getToken(): Promise<string | null> {
    if (pending) return pending;
    pending = request('/api/auth/token', { cache: 'no-store' }).then(async response => {
      if (response.status === 401) return null;
      if (!response.ok) throw new Error('Could not refresh your session. Please sign in again.');
      const result = await response.json();
      return typeof result.token === 'string' ? result.token : null;
    }).finally(() => { pending = null; });
    return pending;
  };
}
