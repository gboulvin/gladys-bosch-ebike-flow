// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest `key`.
// index.js registers each with `gladys.onSceneAction`. Fields arrive resolved;
// the returned object holds the declared scalar `outputs`; a throw fails this
// action only. Never fire a scene event as a consequence of an action: a scene
// bound to it would loop (the readings fire triggers only when they change).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the bikes now instead of waiting for the next poll.
  async refresh_bikes(gladys, { fleet, config }) {
    logger.info('Scene action refresh_bikes');
    const refreshed = await fleet.refreshAll(gladys, config);
    return { bikes: refreshed };
  },

  // Fresh battery level of one bike, usable by the next actions of the scene.
  async get_battery(gladys, { fields, fleet, config }) {
    logger.info(`Scene action get_battery <- ${fields.device}`);
    const bike = fleet.findBike(gladys, fields.device);
    if (!bike) {
      throw new Error('Unknown bike');
    }
    const reading = await fleet.readBike(gladys, bike, config);
    return {
      level: reading.batteryLevel ?? null,
      range: reading.range ?? null,
      charging: Boolean(reading.charging),
    };
  },
};
