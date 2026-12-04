import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { BoschClient } from '../src/bosch.js';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** A fake Bosch cloud: routes by URL path, records the calls. Never the network. */
export function fakeCloud(overrides = {}) {
  const calls = [];
  const state = {
    soc: {
      stateOfCharge: 80,
      remainingEnergyForRider: 400,
      chargingActive: false,
      reachableRange: [90, 60, 40, 30],
      odometer: 1234500,
    },
    ...overrides,
  };
  const fetchImpl = async (url, options = {}) => {
    const { pathname } = new URL(url);
    calls.push({ pathname, options });
    if (pathname.endsWith('/token')) {
      return json({ access_token: 'access', refresh_token: 'refresh-2', expires_in: 7200 });
    }
    if (pathname === '/v2/bike-profile') return json([{ id: 'bike-1', name: 'City' }]);
    if (pathname === '/v2/bike-profile/bike-1') {
      return json({
        id: 'bike-1',
        batteries: [{ batteryLevel: 70, remainingEnergy: 350 }],
        driveUnit: { totalDistanceTraveled: 1000000 },
      });
    }
    if (pathname === '/v1/state-of-charge/bike-1') {
      return state.soc ? json(state.soc) : new Response('', { status: 404 });
    }
    return new Response('', { status: 404 });
  };
  return { fetchImpl, calls, state };
}

export async function loggedInClient(cloud = fakeCloud()) {
  const dataDir = await mkdtemp(path.join(tmpdir(), 'bosch-'));
  const client = new BoschClient({ fetch: cloud.fetchImpl, dataDir });
  await client.startLogin();
  await client.finishLogin('onebikeapp-ios://x/oauth2redirect?code=abc&state=s');
  return { client, cloud, dataDir };
}
