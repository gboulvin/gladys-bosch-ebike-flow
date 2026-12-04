import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { Fleet } from '../src/devices/index.js';
import { BATTERY_LOW_TRIGGER, CHARGING_CHANGED_TRIGGER } from '../src/devices/ebike.js';
import { normalizeConfig } from '../src/config.js';
import { fakeCloud, loggedInClient } from './helpers.js';

const config = normalizeConfig();

async function setup(overrides) {
  const { client, cloud } = await loggedInClient(fakeCloud(overrides));
  const fleet = new Fleet(client);
  const gladys = createFakeGladys();
  await fleet.refreshBikes();
  return { fleet, gladys, cloud };
}

test('Gladys accepts the discovery payload of the bikes', async () => {
  const { fleet, gladys } = await setup();
  await gladys.publishDiscoveredDevices(fleet.buildDiscoveredDevices(gladys));
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('every feature carries the columns Gladys needs to create it', async () => {
  const { fleet, gladys } = await setup();
  for (const device of fleet.buildDiscoveredDevices(gladys)) {
    for (const feature of device.features) {
      for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[column], undefined, `${feature.external_id} lacks ${column}`);
      }
      assert.ok(feature.min <= feature.max);
    }
  }
});

test('the external id is built from the Bosch bike id, not from its name', async () => {
  const { fleet, gladys } = await setup();
  const [device] = fleet.buildDiscoveredDevices(gladys);
  assert.equal(device.external_id, gladys.externalIds('ebike', 'bike-1').device);
});

test('reading a bike publishes its states in one batch, with no event on the first read', async () => {
  const { fleet, gladys } = await setup();
  await fleet.readBike(gladys, fleet.bikes[0], config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  assert.equal(gladys.fake.states.length, 5);
});

test('a value the API does not return is not published as 0', async () => {
  const { fleet, gladys } = await setup({ soc: null });
  await fleet.readBike(gladys, fleet.bikes[0], config);
  assert.equal(gladys.fake.states.length, 3); // neither range nor charging
});

test('battery_low fires once, when the level crosses the threshold', async () => {
  const { fleet, gladys, cloud } = await setup();
  const bike = fleet.bikes[0];
  await fleet.readBike(gladys, bike, config);
  cloud.state.soc = { ...cloud.state.soc, stateOfCharge: 19 };
  await fleet.readBike(gladys, bike, config);
  cloud.state.soc = { ...cloud.state.soc, stateOfCharge: 18 };
  await fleet.readBike(gladys, bike, config);
  const events = gladys.fake.sceneEvents.filter((e) => e.key === BATTERY_LOW_TRIGGER);
  assert.equal(events.length, 1);
  assert.equal(events[0].data.level, 19);
  assert.equal(events[0].data.device, gladys.externalIds('ebike', 'bike-1').device);
});

test('charging_changed fires when the charge starts and stops', async () => {
  const { fleet, gladys, cloud } = await setup();
  const bike = fleet.bikes[0];
  await fleet.readBike(gladys, bike, config);
  cloud.state.soc = { ...cloud.state.soc, chargingActive: true };
  await fleet.readBike(gladys, bike, config);
  cloud.state.soc = { ...cloud.state.soc, chargingActive: false };
  await fleet.readBike(gladys, bike, config);
  const events = gladys.fake.sceneEvents.filter((e) => e.key === CHARGING_CHANGED_TRIGGER);
  assert.deepEqual(
    events.map((e) => e.data.charging),
    [true, false],
  );
});

test('the poller reads at the interval of the config, not every minute', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  const { fleet, gladys } = await setup();
  const device = { external_id: gladys.externalIds('ebike', 'bike-1').device };
  assert.equal(await fleet.poll(gladys, device, config), true);
  t.mock.timers.tick(60_000);
  assert.equal(await fleet.poll(gladys, device, config), false);
  t.mock.timers.tick(250_000);
  assert.equal(await fleet.poll(gladys, device, config), true);
});

test('the poller ignores a device that is not a bike of the account', async () => {
  const { fleet, gladys } = await setup();
  assert.equal(await fleet.poll(gladys, { external_id: 'nope' }, config), false);
});
