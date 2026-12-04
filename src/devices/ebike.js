// -----------------------------------------------------------------------------
// Device type: E-BIKE. One Gladys device per bike of the Bosch account.
//
// External ids are built from the bike id Bosch gives (never the bike name,
// which the user can change): gladys.externalIds('ebike', bikeId).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'ebike';

// Scene triggers fired by this device (declared in the manifest).
export const BATTERY_LOW_TRIGGER = 'battery_low';
export const CHARGING_CHANGED_TRIGGER = 'charging_changed';

// Feature keys, kept in one place so discovery and polling always agree.
export const FEATURE = {
  BATTERY: 'battery',
  CHARGING: 'charging',
  ENERGY: 'remaining-energy',
  RANGE: 'range',
  ODOMETER: 'odometer',
};

export const deviceExternalId = (gladys, bikeId) => gladys.externalIds(DEVICE_TYPE, bikeId).device;

const EV_BATTERY = DEVICE_FEATURE_CATEGORIES.ELECTRICAL_VEHICLE_BATTERY;

/**
 * Discovery payload of one bike.
 * @param {{ id: string, name: string | null }} bike
 */
export function buildDevice(gladys, bike) {
  const ids = gladys.externalIds(DEVICE_TYPE, bike.id);
  const read = { read_only: true, has_feedback: false, keep_history: true };
  return {
    name: bike.name ? `eBike ${bike.name}` : 'Bosch eBike',
    external_id: ids.device,
    should_poll: true,
    // Read once at creation; the user's interval is applied by the poller.
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        ...read,
        name: 'Battery level',
        external_id: ids.feature(FEATURE.BATTERY),
        category: DEVICE_FEATURE_CATEGORIES.BATTERY,
        type: DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
      },
      {
        ...read,
        name: 'Charging',
        external_id: ids.feature(FEATURE.CHARGING),
        category: DEVICE_FEATURE_CATEGORIES.BATTERY,
        type: DEVICE_FEATURE_TYPES.BATTERY.CHARGING,
        min: 0,
        max: 1,
      },
      {
        ...read,
        name: 'Remaining energy',
        external_id: ids.feature(FEATURE.ENERGY),
        category: EV_BATTERY,
        type: DEVICE_FEATURE_TYPES.ELECTRICAL_VEHICLE_BATTERY.BATTERY_ENERGY_REMAINING,
        unit: DEVICE_FEATURE_UNITS.WATT_HOUR,
        min: 0,
        max: 2000,
      },
      {
        ...read,
        name: 'Range',
        external_id: ids.feature(FEATURE.RANGE),
        category: EV_BATTERY,
        type: DEVICE_FEATURE_TYPES.ELECTRICAL_VEHICLE_BATTERY.BATTERY_RANGE_ESTIMATE,
        unit: DEVICE_FEATURE_UNITS.KM,
        min: 0,
        max: 500,
      },
      {
        ...read,
        name: 'Mileage',
        external_id: ids.feature(FEATURE.ODOMETER),
        category: DEVICE_FEATURE_CATEGORIES.ELECTRICAL_VEHICLE_STATE,
        type: DEVICE_FEATURE_TYPES.ELECTRICAL_VEHICLE_STATE.ODOMETER,
        unit: DEVICE_FEATURE_UNITS.KM,
        min: 0,
        max: 1_000_000,
      },
    ],
  };
}

/**
 * Publish the readings of one bike, and fire the scene triggers on the
 * transitions (battery crossing the threshold, charging started/stopped).
 * `previous` is the last reading, `null` on the first one: no event then, the
 * bike did not change, we just learned about it.
 */
export async function publishReadings(gladys, bike, reading, previous, config) {
  const ids = gladys.externalIds(DEVICE_TYPE, bike.id);
  const states = [
    [FEATURE.BATTERY, reading.batteryLevel],
    [FEATURE.CHARGING, reading.charging === null ? null : Number(reading.charging)],
    [FEATURE.ENERGY, reading.remainingEnergy],
    [FEATURE.RANGE, reading.range],
    [FEATURE.ODOMETER, reading.odometer],
  ]
    // A value the API did not return is skipped, never published as 0.
    .filter(([, state]) => state !== null && state !== undefined)
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
  if (states.length > 0) {
    await gladys.publishStates(states);
  }
  if (!previous) return;

  const threshold = config.low_battery_threshold;
  if (
    reading.batteryLevel !== null &&
    previous.batteryLevel !== null &&
    previous.batteryLevel > threshold &&
    reading.batteryLevel <= threshold
  ) {
    await gladys.publishSceneEvent(BATTERY_LOW_TRIGGER, {
      device: ids.device,
      level: reading.batteryLevel,
    });
  }
  if (
    reading.charging !== null &&
    previous.charging !== null &&
    Boolean(reading.charging) !== Boolean(previous.charging)
  ) {
    await gladys.publishSceneEvent(CHARGING_CHANGED_TRIGGER, {
      device: ids.device,
      charging: Boolean(reading.charging),
    });
  }
}
