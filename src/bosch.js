// -----------------------------------------------------------------------------
// Bosch eBike Flow cloud client (the same API the Bosch Flow app uses).
//
// Login is the OAuth2 "authorization code + PKCE" flow of the Bosch SingleKey
// ID: the user opens a login URL, signs in, and pastes back the address of the
// page the browser ends on (it carries a one-time `code`). The code is traded
// for a refresh token, kept under /data (the only writable volume), then used
// to get short-lived access tokens. Tokens are never logged.
// -----------------------------------------------------------------------------

import { createHash, randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

const AUTH_URL = 'https://p9.authz.bosch.com/auth/realms/obc/protocol/openid-connect/auth';
const TOKEN_URL = 'https://p9.authz.bosch.com/auth/realms/obc/protocol/openid-connect/token';
const API_BASE_URL = 'https://obc-rider-profile.prod.connected-biking.cloud';
const CLIENT_ID = 'one-bike-app';
const REDIRECT_URI = 'onebikeapp-ios://com.bosch.ebike.onebikeapp/oauth2redirect';
const SCOPE = 'openid offline_access';
const REQUEST_TIMEOUT_MS = 10_000;
// Refresh a little before the access token (2 h) expires.
const EXPIRY_MARGIN_MS = 10 * 60 * 1000;

export const DATA_DIR = process.env.GLADYS_DATA_DIR ?? '/data';

export class BoschAuthError extends Error {}
export class BoschApiError extends Error {}

const base64Url = (buffer) => buffer.toString('base64url');

/** Build a PKCE verifier/challenge pair and the login URL for it. */
export function createLogin() {
  const verifier = base64Url(randomBytes(32));
  const challenge = base64Url(createHash('sha256').update(verifier).digest());
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: SCOPE,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    kc_idp_hint: 'skid',
    prompt: 'login',
    nonce: base64Url(randomBytes(32)),
    state: base64Url(randomBytes(32)),
  });
  return { verifier, url: `${AUTH_URL}?${params}` };
}

/**
 * Extract the authorization code from what the user pasted: the whole
 * redirect address, its query string, or the bare code.
 * @throws {BoschAuthError} when Bosch rejected the login or no code is there.
 */
export function extractAuthorizationCode(input) {
  const value = String(input ?? '')
    .trim()
    .replace(/\^/g, ''); // "Copy as cURL (cmd)" on Windows escapes with ^
  if (!value) {
    throw new BoschAuthError('missing_code');
  }
  if (!value.includes('code=') && !value.includes('error=')) {
    return value;
  }
  const query = value.includes('?') ? value.slice(value.indexOf('?') + 1) : value;
  const params = new URLSearchParams(query);
  if (params.has('error')) {
    throw new BoschAuthError('rejected');
  }
  const code = params.get('code');
  if (!code) {
    throw new BoschAuthError('missing_code');
  }
  return code;
}

const toKm = (meters) => (meters === null ? null : Math.round(meters / 100) / 10);

export class BoschClient {
  /**
   * @param {object} [options]
   * @param {typeof fetch} [options.fetch] injectable for the tests
   * @param {string} [options.dataDir]
   */
  constructor({ fetch: fetchImpl = globalThis.fetch, dataDir = DATA_DIR } = {}) {
    this.fetch = fetchImpl;
    this.file = path.join(dataDir, 'bosch-session.json');
    this.session = null; // { refreshToken, verifier }
    this.accessToken = null;
    this.expiresAt = 0;
  }

  async load() {
    if (this.session) return this.session;
    try {
      this.session = JSON.parse(await readFile(this.file, 'utf8'));
    } catch {
      this.session = {};
    }
    return this.session;
  }

  async save() {
    await mkdir(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    await writeFile(tmp, JSON.stringify(this.session), { mode: 0o600 });
    await rename(tmp, this.file);
  }

  /** Start a login: remember the PKCE verifier, return the URL to open. */
  async startLogin() {
    const { verifier, url } = createLogin();
    await this.load();
    this.session = { ...this.session, verifier };
    await this.save();
    return url;
  }

  async isLoggedIn() {
    return Boolean((await this.load()).refreshToken);
  }

  /** Trade the pasted redirect address (or code) for a refresh token. */
  async finishLogin(pasted) {
    const code = extractAuthorizationCode(pasted);
    const { verifier } = await this.load();
    if (!verifier) {
      throw new BoschAuthError('no_login_started');
    }
    await this.requestToken({
      grant_type: 'authorization_code',
      client_id: CLIENT_ID,
      code,
      code_verifier: verifier,
      redirect_uri: REDIRECT_URI,
    });
    delete this.session.verifier; // single use
    await this.save();
  }

  async requestToken(form) {
    const response = await this.timedFetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
      body: new URLSearchParams(form),
    });
    if (!response.ok) {
      // 400/401 = the code or refresh token is no longer valid.
      throw response.status >= 500
        ? new BoschApiError(`token endpoint ${response.status}`)
        : new BoschAuthError(`token endpoint ${response.status}`);
    }
    const data = await response.json();
    this.accessToken = data.access_token;
    this.expiresAt = Date.now() + (data.expires_in ?? 7200) * 1000;
    // The refresh token may rotate: always keep the newest one.
    this.session = {
      ...this.session,
      refreshToken: data.refresh_token ?? this.session?.refreshToken,
    };
    await this.save();
  }

  async timedFetch(url, options = {}) {
    try {
      return await this.fetch(url, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (err) {
      throw new BoschApiError(`network error: ${err.name}`);
    }
  }

  async ensureToken() {
    const { refreshToken } = await this.load();
    if (!refreshToken) {
      throw new BoschAuthError('not_logged_in');
    }
    if (this.accessToken && this.expiresAt - Date.now() > EXPIRY_MARGIN_MS) return;
    await this.requestToken({
      grant_type: 'refresh_token',
      client_id: CLIENT_ID,
      refresh_token: refreshToken,
    });
  }

  /** GET a JSON resource; resolves `null` on a 404 (bike offline, no data). */
  async get(endpoint) {
    await this.ensureToken();
    let response = await this.timedFetch(`${API_BASE_URL}${endpoint}`, {
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });
    if (response.status === 401) {
      this.expiresAt = 0; // force a refresh, retry once
      await this.ensureToken();
      response = await this.timedFetch(`${API_BASE_URL}${endpoint}`, {
        headers: { Authorization: `Bearer ${this.accessToken}` },
      });
    }
    if (response.status === 404) return null;
    if (!response.ok) throw new BoschApiError(`API ${response.status} for ${endpoint}`);
    return response.json();
  }

  /** The bikes of the account: [{ id, name }]. */
  async getBikes() {
    const list = await this.get('/v2/bike-profile');
    const bikes = Array.isArray(list)
      ? list
      : ((await this.get('/v1/bike-profile'))?.data ?? []).map((b) => ({
          id: b.id,
          ...b.attributes,
        }));
    return bikes
      .filter((bike) => bike?.id)
      .map((bike) => ({ id: String(bike.id), name: bike.name ?? bike.brandName ?? null }));
  }

  /**
   * Latest readings of one bike, merged from the profile (battery, odometer)
   * and the ConnectModule state of charge (fresher, absent when offline).
   */
  async getBikeData(bikeId) {
    const id = encodeURIComponent(bikeId);
    const [soc, profile] = await Promise.all([
      this.get(`/v1/state-of-charge/${id}`).catch(() => null),
      this.get(`/v2/bike-profile/${id}`).then(
        (p) => p ?? this.get(`/v1/bike-profile/${id}`).then((v1) => v1?.data?.attributes ?? null),
      ),
    ]);
    if (!profile && !soc) {
      throw new BoschApiError('no data for this bike');
    }
    const battery = profile?.batteries?.[0] ?? {};
    const reach = Array.isArray(soc?.reachableRange) ? soc.reachableRange : [];
    const num = (value) =>
      Number.isFinite(Number(value)) && value !== null ? Number(value) : null;
    return {
      batteryLevel: num(soc?.stateOfCharge ?? battery.batteryLevel),
      remainingEnergy: num(soc?.remainingEnergyForRider ?? battery.remainingEnergy),
      charging: soc?.chargingActive ?? battery.isCharging ?? null,
      // Best reach among the riding modes (a list of km, one per mode).
      range: reach.length > 0 ? num(Math.max(...reach.map(Number))) : null,
      // The API counts in metres.
      odometer: toKm(num(soc?.odometer ?? profile?.driveUnit?.totalDistanceTraveled)),
    };
  }
}
