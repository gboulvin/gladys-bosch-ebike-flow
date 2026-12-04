// -----------------------------------------------------------------------------
// Fleet of bikes: the bikes of the Bosch account, their last readings, and the
// dispatch helpers used by index.js, the scene actions and the widget.
//
// The bikes come from the cloud, so the list is dynamic: `Fleet.refreshBikes`
// reads it, `buildDiscoveredDevices` turns it into the discovery payload.
// -----------------------------------------------------------------------------

import { DEVICE_POLL_FREQUENCIES, createLogger } from '@gladysassistant/integration-sdk';
import { BoschAuthError } from '../bosch.js';
import { buildDevice, deviceExternalId, publishReadings } from './ebike.js';

const logger = createLogger({ name: 'fleet' });

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

export class Fleet {
  /** @param {import('../bosch.js').BoschClient} client */
  constructor(client) {
    this.client = client;
    this.bikes = [];
    this.readings = new Map(); // bike id -> last reading
    this.lastReads = new Map(); // bike id -> timestamp of the last read
    this.error = null; // 'auth' | 'api' | null: last failure, for the status
  }

  /** Read the list of bikes. Keeps the previous list when the cloud fails. */
  async refreshBikes() {
    try {
      this.bikes = await this.client.getBikes();
      this.error = null;
    } catch (err) {
      this.error = err instanceof BoschAuthError ? 'auth' : 'api';
      logger.warn(`Bike list unavailable (${this.error}): ${err.message}`);
      throw err;
    }
    return this.bikes;
  }

  buildDiscoveredDevices(gladys) {
    return this.bikes.map((bike) => buildDevice(gladys, bike));
  }

  findBike(gladys, externalId) {
    return this.bikes.find((bike) => deviceExternalId(gladys, bike.id) === externalId);
  }

  /**
   * Read one bike and publish it. Resolves the reading, or `null` when the
   * bike is unknown. Throws when the cloud fails (retried at the next poll).
   */
  async readBike(gladys, bike, config) {
    try {
      const reading = await this.client.getBikeData(bike.id);
      await publishReadings(gladys, bike, reading, this.readings.get(bike.id) ?? null, config);
      // Keep the last known value of a field the API stopped returning.
      this.readings.set(bike.id, { ...this.readings.get(bike.id), ...dropNulls(reading) });
      this.lastReads.set(bike.id, Date.now());
      this.error = null;
      return this.readings.get(bike.id);
    } catch (err) {
      this.error = err instanceof BoschAuthError ? 'auth' : 'api';
      throw err;
    }
  }

  /**
   * `onPoll` dispatcher: reads the bike at the interval the user chose
   * (`poll_frequency`), skipping the minute polls in between.
   * Resolves `true` when the bike was read.
   */
  async poll(gladys, device, config) {
    const bike = this.findBike(gladys, device.external_id);
    if (!bike) return false;
    const last = this.lastReads.get(bike.id);
    if (
      last !== undefined &&
      Date.now() - last < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    await this.readBike(gladys, bike, config);
    return true;
  }

  /** Read every bike now (scene action, widget button). */
  async refreshAll(gladys, config) {
    if (this.bikes.length === 0) await this.refreshBikes();
    let refreshed = 0;
    for (const bike of this.bikes) {
      await this.readBike(gladys, bike, config);
      refreshed += 1;
    }
    return refreshed;
  }
}

function dropNulls(object) {
  return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== null));
}
