import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces numeric strings coming from a form', () => {
  const config = normalizeConfig({ poll_frequency: '600', low_battery_threshold: '15' });
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.low_battery_threshold, 15);
});

test('normalizeConfig falls back to the default for a garbage number', () => {
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 300);
});
