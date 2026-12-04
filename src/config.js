// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  // One-time login address pasted by the user (see the `login_finish` action).
  redirect_url: '',
  // Seconds between two reads. The ConnectModule reports every 5 minutes, so
  // polling faster brings nothing; Gladys polls once a minute at most.
  poll_frequency: 300,
  // Battery percentage at or below which `battery_low` fires.
  low_battery_threshold: 20,
};

/**
 * Merge the user config with the defaults and force the types (a form can
 * send numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const number = (key) => {
    const value = Number(raw[key] ?? DEFAULT_CONFIG[key]);
    return Number.isFinite(value) ? value : DEFAULT_CONFIG[key];
  };
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    redirect_url: String(raw.redirect_url ?? ''),
    poll_frequency: number('poll_frequency'),
    low_battery_threshold: number('low_battery_threshold'),
  };
}
