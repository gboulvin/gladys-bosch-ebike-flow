// -----------------------------------------------------------------------------
// Manifest actions: the buttons of the Configuration screen, keyed by the
// manifest `key`. The resolved multi-language message is shown under the
// button. Tokens and codes never appear in a message.
// -----------------------------------------------------------------------------

import { BoschAuthError } from './bosch.js';

const msg = (en, fr, de, es) => ({ en, fr, de, es });

export const ACTIONS = {
  // Step 1: give the user the Bosch login address to open.
  async login_start(gladys, { client }) {
    const url = await client.startLogin();
    return msg(
      `Open this address, sign in with your Bosch account, then copy the address of the page the browser ends on (it starts with "onebikeapp-ios://") into the field "Login address" and press "Finish login": ${url}`,
      `Ouvrez cette adresse, connectez-vous avec votre compte Bosch, puis copiez l'adresse de la page où le navigateur s'arrête (elle commence par « onebikeapp-ios:// ») dans le champ « Adresse de connexion » et appuyez sur « Terminer la connexion » : ${url}`,
      `Öffnen Sie diese Adresse, melden Sie sich mit Ihrem Bosch-Konto an und kopieren Sie die Adresse der letzten Seite (beginnt mit „onebikeapp-ios://“) in das Feld „Anmeldeadresse“. Dann „Anmeldung abschließen“: ${url}`,
      `Abra esta dirección, inicie sesión con su cuenta Bosch y copie la dirección de la última página (empieza por «onebikeapp-ios://») en el campo «Dirección de inicio de sesión». Luego pulse «Terminar inicio de sesión»: ${url}`,
    );
  },

  // Step 2: trade the pasted address for a session, then list the bikes.
  async login_finish(gladys, { client, fleet, config }) {
    try {
      await client.finishLogin(config.redirect_url);
    } catch (err) {
      if (err instanceof BoschAuthError) {
        return msg(
          'Login failed: start again with "Start login", then paste the new address (it is valid only once).',
          'Connexion échouée : recommencez avec « Démarrer la connexion », puis collez la nouvelle adresse (elle ne sert qu’une fois).',
          'Anmeldung fehlgeschlagen: Starten Sie erneut mit „Anmeldung starten“ und fügen Sie die neue Adresse ein (nur einmal gültig).',
          'Error de inicio de sesión: empiece de nuevo con «Iniciar sesión» y pegue la nueva dirección (solo vale una vez).',
        );
      }
      throw err;
    }
    const bikes = await fleet.refreshBikes();
    await gladys.publishDiscoveredDevices(fleet.buildDiscoveredDevices(gladys));
    return msg(
      `Logged in: ${bikes.length} bike(s) found, see the discovered devices.`,
      `Connecté : ${bikes.length} vélo(s) trouvé(s), voir les appareils découverts.`,
      `Angemeldet: ${bikes.length} Fahrrad/Fahrräder gefunden, siehe entdeckte Geräte.`,
      `Sesión iniciada: ${bikes.length} bicicleta(s) encontrada(s), vea los dispositivos descubiertos.`,
    );
  },

  async test_connection(gladys, { client, fleet }) {
    if (!(await client.isLoggedIn())) {
      return msg(
        'Not logged in yet: use "Start login".',
        'Pas encore connecté : utilisez « Démarrer la connexion ».',
        'Noch nicht angemeldet: „Anmeldung starten“ verwenden.',
        'Aún sin sesión: use «Iniciar sesión».',
      );
    }
    const bikes = await fleet.refreshBikes();
    return msg(
      `Bosch cloud OK: ${bikes.length} bike(s).`,
      `Cloud Bosch OK : ${bikes.length} vélo(s).`,
      `Bosch-Cloud OK: ${bikes.length} Fahrrad/Fahrräder.`,
      `Nube Bosch OK: ${bikes.length} bicicleta(s).`,
    );
  },
};
