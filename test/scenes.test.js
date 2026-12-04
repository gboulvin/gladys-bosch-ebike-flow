import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { Fleet } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACTIONS } from '../src/actions.js';
import { normalizeConfig } from '../src/config.js';
import { loggedInClient } from './helpers.js';

const config = normalizeConfig();

async function setup() {
  const { client } = await loggedInClient();
  const fleet = new Fleet(client);
  await fleet.refreshBikes();
  return { client, fleet, gladys: createFakeGladys() };
}

test('refresh_bikes reads every bike and returns the count', async () => {
  const { fleet, gladys } = await setup();
  assert.deepEqual(await SCENE_ACTIONS.refresh_bikes(gladys, { fleet, config }), { bikes: 1 });
  assert.ok(gladys.fake.states.length > 0);
});

test('get_battery returns the fresh readings of the chosen bike', async () => {
  const { fleet, gladys } = await setup();
  const device = gladys.externalIds('ebike', 'bike-1').device;
  const out = await SCENE_ACTIONS.get_battery(gladys, { fields: { device }, fleet, config });
  assert.deepEqual(out, { level: 80, range: 90, charging: false });
});

test('get_battery fails on an unknown bike', async () => {
  const { fleet, gladys } = await setup();
  await assert.rejects(
    SCENE_ACTIONS.get_battery(gladys, { fields: { device: 'nope' }, fleet, config }),
    /Unknown bike/,
  );
});

test('login_start gives the Bosch login address in the four languages', async () => {
  const { client, fleet, gladys } = await setup();
  const message = await ACTIONS.login_start(gladys, { client, fleet, config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /https:\/\/p9\.authz\.bosch\.com/);
  }
});

test('login_finish exchanges the pasted address and publishes the bikes', async () => {
  const { client, fleet, gladys } = await setup();
  await client.startLogin();
  const message = await ACTIONS.login_finish(gladys, {
    client,
    fleet,
    config: { ...config, redirect_url: 'x://cb?code=abc' },
  });
  assert.match(message.en, /1 bike/);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('login_finish explains a bad address instead of throwing', async () => {
  const { client, fleet, gladys } = await setup();
  const message = await ACTIONS.login_finish(gladys, {
    client,
    fleet,
    config: { ...config, redirect_url: 'x://cb?error=denied' },
  });
  assert.match(message.en, /Login failed/);
});

test('test_connection reports the number of bikes', async () => {
  const { client, fleet, gladys } = await setup();
  assert.match((await ACTIONS.test_connection(gladys, { client, fleet })).fr, /1 vélo/);
});
