# Bosch eBike Flow

Bosch eBike Flow electric bikes: battery, range, mileage

_Vélos électriques Bosch eBike Flow : batterie, autonomie et kilométrage._

Cloud only (Bosch has no local API); worldwide, so no `countries` restriction.

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

> Status: in development. Follow the progress in the [issues](https://github.com/gboulvin/gladys-bosch-ebike-flow/issues).

## Install

From Gladys: **Integrations** → external integrations store → **Bosch eBike Flow** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-bosch-ebike-flow · Open in a codespace: https://codespaces.new/gboulvin/gladys-bosch-ebike-flow

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-bosch-ebike-flow:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
