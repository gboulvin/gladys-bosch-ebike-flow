// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration.
//
// Role of this file: wire the SDK to the device catalog (src/devices/). It holds
// NO hardware logic: all the control "work" lives in the device modules. This
// file only:
//   1. instantiates the SDK (connection, auth, reconnection: handled for you);
//   2. registers the event handlers BEFORE connect();
//   3. connects and publishes the discovered devices.
//
// Environment variables provided by the Gladys supervisor to the container:
//   - GLADYS_HOST_API_URL         (host API URL)
//   - GLADYS_INTEGRATION_TOKEN    (integration-scoped JWT)
//   - GLADYS_INTEGRATION_SELECTOR (integration identifier)
// The SDK reads them automatically: `new GladysIntegration()` is enough.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { ACTIONS } from './src/actions.js';
import { BoschClient } from './src/bosch.js';
import { normalizeConfig } from './src/config.js';
import { Fleet } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const client = new BoschClient();
const fleet = new Fleet(client);

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Re-read the bikes and (re)publish them; idempotent (upsert by external_id).
// A logged-out or unreachable cloud is reported, not fatal: the user can log in
// later from the Configuration screen.
async function syncBikes() {
  if (!(await client.isLoggedIn())) {
    await gladys.setConnectionStatus(false, {
      en: 'Not logged in: use "Start login" in the configuration.',
      fr: 'Non connecté : utilisez « Démarrer la connexion » dans la configuration.',
      de: 'Nicht angemeldet: „Anmeldung starten“ in der Konfiguration verwenden.',
      es: 'Sin sesión: use «Iniciar sesión» en la configuración.',
    });
    return;
  }
  try {
    await fleet.refreshBikes();
    await gladys.publishDiscoveredDevices(fleet.buildDiscoveredDevices(gladys));
    await gladys.setConnectionStatus(true);
  } catch {
    await gladys.setConnectionStatus(false, {
      en: 'The Bosch cloud refused or did not answer, check the login.',
      fr: "Le cloud Bosch a refusé ou n'a pas répondu, vérifiez la connexion.",
      de: 'Die Bosch-Cloud hat abgelehnt oder nicht geantwortet, Anmeldung prüfen.',
      es: 'La nube Bosch rechazó o no respondió, compruebe el inicio de sesión.',
    });
  }
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing the bikes');
  await syncBikes();
});

// --- Polling: Gladys polls the bikes once a minute, we read at the user's pace
gladys.onPoll(async (device) => {
  if (!(await fleet.poll(gladys, device, config))) {
    logger.debug(`onPoll skipped for ${device.external_id}`);
  }
});

// --- Manifest actions: buttons of the Configuration screen -------------------
for (const [key, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(key, () => handler(gladys, { client, fleet, config }));
}

// --- Scene actions -----------------------------------------------------------
// Scene TRIGGERS need no handler: src/devices/ebike.js fires them.
for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(gladys, { fields, fleet, config }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, fleet, config }));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, fleet, config }),
  );
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  refreshWidgets(gladys);
});

// --- Connection lifecycle ----------------------------------------------------
gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await syncBikes();
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, siehe Logs der Integration.',
        es: 'La inicialización falló, consulte los registros de la integración.',
      })
      .catch(() => {});
  }
});

// --- Graceful shutdown -------------------------------------------------------
gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

// --- Startup -----------------------------------------------------------------
logger.info('Starting the Bosch eBike Flow integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
