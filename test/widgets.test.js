import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { Fleet } from '../src/devices/index.js';
import { buildDevice } from '../src/devices/ebike.js';
import { EBIKE_STATUS_WIDGET, WIDGETS } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { loggedInClient } from './helpers.js';

const config = normalizeConfig();
const widget = WIDGETS[EBIKE_STATUS_WIDGET];

async function setup(withBikes = true) {
  const { client } = await loggedInClient();
  const fleet = new Fleet(client);
  if (withBikes) await fleet.refreshBikes();
  return { fleet, gladys: createFakeGladys() };
}

test('the widget content is rendered exactly as sent', async () => {
  const { fleet, gladys } = await setup();
  assert.deepEqual(validateWidgetContent(await widget.get(gladys, { fleet, config })), []);
});

test('the widget without bikes tells how to log in, and stays valid', async () => {
  const { fleet, gladys } = await setup(false);
  const content = await widget.get(gladys, { fleet, config });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(content.components.some((c) => c.type === 'text' && c.text.fr));
});

test('the live tiles reference features the integration publishes', async () => {
  const { fleet, gladys } = await setup();
  const featureIds = new Set(
    buildDevice(gladys, fleet.bikes[0]).features.map((f) => f.external_id),
  );
  const tiles = (await widget.get(gladys, { fleet, config })).components.filter(
    (c) => c.device_feature,
  );
  assert.ok(tiles.length >= 3);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('the status row shows a failed login in danger', async () => {
  const { fleet, gladys } = await setup();
  fleet.error = 'auth';
  const status = (await widget.get(gladys, { fleet, config })).components.find(
    (c) => c.type === 'status',
  );
  assert.equal(status.items[0].color, 'danger');
});

test('the refresh button reads the bikes and thanks in four languages', async () => {
  const { fleet, gladys } = await setup();
  const toast = await widget.action(gladys, { actionKey: 'refresh', fleet, config });
  assert.deepEqual(Object.keys(toast), ['en', 'fr', 'de', 'es']);
  assert.ok(gladys.fake.states.length > 0);
});

test('an unknown widget action fails', async () => {
  const { fleet, gladys } = await setup();
  await assert.rejects(widget.action(gladys, { actionKey: 'x', fleet, config }), /Unknown/);
});
