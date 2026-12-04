// -----------------------------------------------------------------------------
// Dashboard widget (manifest `widgets`): a declarative content the core renders
// itself. Each entry is keyed by the widget key: `get` fills it, `action`
// handles the taps on its buttons.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_UNITS,
  WIDGET_COLORS,
  createLogger,
} from '@gladysassistant/integration-sdk';
import { FEATURE } from './devices/ebike.js';

const logger = createLogger({ name: 'widgets' });

export const EBIKE_STATUS_WIDGET = 'ebike_status';
const ACTIONS = { REFRESH: 'refresh' };

// How a failure of the cloud reads in the status row.
const CONNECTION = {
  null: {
    value: { en: 'Connected', fr: 'Connecté', de: 'Verbunden', es: 'Conectado' },
    color: WIDGET_COLORS.SUCCESS,
  },
  api: {
    value: {
      en: 'Cloud unreachable',
      fr: 'Cloud injoignable',
      de: 'Cloud nicht erreichbar',
      es: 'Nube inaccesible',
    },
    color: WIDGET_COLORS.WARNING,
  },
  auth: {
    value: {
      en: 'Login required',
      fr: 'Connexion requise',
      de: 'Anmeldung erforderlich',
      es: 'Inicio de sesión requerido',
    },
    color: WIDGET_COLORS.DANGER,
  },
};

export const WIDGETS = {
  [EBIKE_STATUS_WIDGET]: {
    async get(gladys, { fleet }) {
      logger.debug(`onWidgetGet <- ${EBIKE_STATUS_WIDGET}`);
      const components = [];
      for (const bike of fleet.bikes) {
        const ids = gladys.externalIds('ebike', bike.id);
        const title = bike.name ?? 'Bosch eBike';
        components.push({ type: 'text', text: title, variant: 'heading' });
        // Live tiles follow the published states, no refresh involved.
        components.push({
          type: 'gauge',
          label: { en: 'Battery', fr: 'Batterie', de: 'Akku', es: 'Batería' },
          device_feature: ids.feature(FEATURE.BATTERY),
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
        });
        components.push({
          type: 'value',
          label: { en: 'Range', fr: 'Autonomie', de: 'Reichweite', es: 'Autonomía' },
          icon: 'map-pin',
          device_feature: ids.feature(FEATURE.RANGE),
        });
        components.push({
          type: 'value',
          label: { en: 'Mileage', fr: 'Kilométrage', de: 'Kilometerstand', es: 'Kilometraje' },
          icon: 'activity',
          device_feature: ids.feature(FEATURE.ODOMETER),
        });
      }
      if (fleet.bikes.length === 0) {
        components.push({
          type: 'text',
          text: {
            en: 'No bike yet: log in from the integration configuration.',
            fr: "Aucun vélo : connectez-vous depuis la configuration de l'intégration.",
            de: 'Noch kein Fahrrad: Melden Sie sich in der Konfiguration an.',
            es: 'Aún no hay bicicleta: inicie sesión en la configuración.',
          },
          variant: 'body',
        });
      }
      components.push({
        type: 'status',
        items: [
          {
            label: { en: 'Bosch cloud', fr: 'Cloud Bosch', de: 'Bosch-Cloud', es: 'Nube Bosch' },
            icon: 'wifi',
            ...CONNECTION[fleet.error],
          },
        ],
      });
      components.push({
        type: 'button',
        label: {
          en: 'Refresh now',
          fr: 'Rafraîchir',
          de: 'Jetzt aktualisieren',
          es: 'Actualizar ahora',
        },
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH, params: {} },
      });
      // The tiles are live; the rest only changes on a (re)connection or an
      // error, which index.js nudges: the TTL is a safety net.
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, fleet, config }) {
      logger.info(`onWidgetAction <- ${EBIKE_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const count = await fleet.refreshAll(gladys, config);
        return {
          en: `${count} bike(s) refreshed.`,
          fr: `${count} vélo(s) rafraîchi(s).`,
          de: `${count} Fahrrad/Fahrräder aktualisiert.`,
          es: `${count} bicicleta(s) actualizada(s).`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
