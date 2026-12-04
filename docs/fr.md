# Bosch eBike Flow

Vélos électriques Bosch eBike Flow : batterie, autonomie et kilométrage.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Bosch eBike Flow** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

L'intégration utilise le cloud Bosch eBike Flow (internet requis, il n'existe pas de connexion locale). Votre mot de passe Bosch ne passe jamais par Gladys.

1. Ouvrez l'onglet **Configuration** et appuyez sur **Démarrer la connexion**.
2. Ouvrez l'adresse affichée et connectez-vous avec votre compte Bosch. Le navigateur finit sur une page qu'il ne sait pas afficher, dont l'adresse commence par `onebikeapp-ios://` : copiez cette adresse.
3. Collez-la dans **Adresse de connexion**, enregistrez, puis appuyez sur **Terminer la connexion**. L'adresse ne sert qu'une fois : recommencez en cas d'échec.
4. **Tester le cloud Bosch** vérifie la connexion. Autres réglages : l'intervalle de rafraîchissement (le vélo remonte ses données toutes les 5 minutes) et le seuil de batterie faible.

## Appareils

Chaque vélo de votre compte est découvert comme un appareil avec : niveau de batterie (%), charge en cours, énergie restante (Wh), autonomie (km, meilleur mode d'assistance) et kilométrage (km). L'autonomie demande un ConnectModule ; sans lui, les valeurs viennent de la dernière synchronisation de l'application Flow.

## Scènes et tableaux de bord

- **Déclencheurs** : _Batterie faible_ (niveau au seuil ou en dessous, variable `level`) et _Charge démarrée ou arrêtée_ (variable `charging`), filtrables par vélo.
- **Actions** : _Rafraîchir les vélos_ et _Lire la batterie d'un vélo_ (sorties `level`, `range`, `charging`).
- **Widget** _État du vélo_ : jauge de batterie, autonomie et kilométrage de chaque vélo, état du cloud et bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-bosch-ebike-flow/issues).
