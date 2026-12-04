import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  BoschAuthError,
  BoschClient,
  createLogin,
  extractAuthorizationCode,
} from '../src/bosch.js';
import { fakeCloud, loggedInClient } from './helpers.js';

test('the login URL carries a PKCE challenge, never the verifier', () => {
  const { url, verifier } = createLogin();
  const params = new URL(url).searchParams;
  assert.equal(params.get('code_challenge_method'), 'S256');
  assert.equal(params.get('response_type'), 'code');
  assert.ok(!url.includes(verifier));
});

test('extractAuthorizationCode reads a redirect address, a query or a bare code', () => {
  assert.equal(extractAuthorizationCode('onebikeapp-ios://x/cb?state=s&code=abc'), 'abc');
  assert.equal(extractAuthorizationCode('code=abc&state=s'), 'abc');
  assert.equal(extractAuthorizationCode('  abc  '), 'abc');
});

test('extractAuthorizationCode refuses an empty input and a Bosch rejection', () => {
  assert.throws(() => extractAuthorizationCode(''), BoschAuthError);
  assert.throws(() => extractAuthorizationCode('x://cb?error=access_denied'), BoschAuthError);
  assert.throws(() => extractAuthorizationCode('x://cb?code='), BoschAuthError);
});

test('finishLogin needs a started login', async () => {
  const client = new BoschClient({
    fetch: fakeCloud().fetchImpl,
    dataDir: '/tmp/none-' + Date.now(),
  });
  await assert.rejects(client.finishLogin('abc'), BoschAuthError);
});

test('the session is stored with the refresh token only, the verifier is dropped', async () => {
  const { dataDir } = await loggedInClient();
  const saved = JSON.parse(await readFile(path.join(dataDir, 'bosch-session.json'), 'utf8'));
  assert.deepEqual(saved, { refreshToken: 'refresh-2' });
});

test('the bikes of the account are listed by id', async () => {
  const { client } = await loggedInClient();
  assert.deepEqual(await client.getBikes(), [{ id: 'bike-1', name: 'City' }]);
});

test('bike data prefers the ConnectModule state, and converts metres to km', async () => {
  const { client } = await loggedInClient();
  assert.deepEqual(await client.getBikeData('bike-1'), {
    batteryLevel: 80,
    remainingEnergy: 400,
    charging: false,
    range: 90,
    odometer: 1234.5,
  });
});

test('bike data falls back to the profile when the bike is offline', async () => {
  const { client } = await loggedInClient(fakeCloud({ soc: null }));
  const data = await client.getBikeData('bike-1');
  assert.equal(data.batteryLevel, 70);
  assert.equal(data.range, null);
  assert.equal(data.odometer, 1000);
});

test('an expired access token is refreshed with the refresh token', async () => {
  const { client, cloud } = await loggedInClient();
  client.expiresAt = 0;
  await client.getBikes();
  const tokenCalls = cloud.calls.filter((c) => c.pathname.endsWith('/token'));
  assert.equal(tokenCalls.length, 2); // login + refresh
  assert.match(String(tokenCalls[1].options.body), /grant_type=refresh_token/);
});

test('a client without session refuses to call the API', async () => {
  const client = new BoschClient({
    fetch: fakeCloud().fetchImpl,
    dataDir: '/tmp/none-' + Date.now(),
  });
  await assert.rejects(client.getBikes(), BoschAuthError);
});
