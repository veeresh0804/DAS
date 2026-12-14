import test from 'node:test';
import assert from 'node:assert/strict';
import { createTokenProvider } from '../src/lib/neon/token.ts';

test('browser Data API uses the JWT endpoint and refreshes after account changes', async () => {
  let calls = 0;
  const getToken = createTokenProvider(async (url, options) => {
    assert.equal(url, '/api/auth/token');
    assert.equal(options.cache, 'no-store');
    return Response.json({ token: `jwt-${++calls}` });
  });
  assert.deepEqual(await Promise.all([getToken(), getToken()]), ['jwt-1', 'jwt-1']);
  assert.equal(await getToken(), 'jwt-2');
});

test('session payloads and unauthenticated responses cannot become Data API tokens', async () => {
  assert.equal(await createTokenProvider(async () => Response.json({ session: { token: 'opaque' } }))(), null);
  assert.equal(await createTokenProvider(async () => new Response(null, { status: 401 }))(), null);
  await assert.rejects(createTokenProvider(async () => new Response(null, { status: 500 }))(), /refresh your session/);
});
