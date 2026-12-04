# Bosch eBike Flow

Bosch eBike Flow electric bikes: battery, range, mileage

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Bosch eBike Flow** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

The integration talks to the Bosch eBike Flow cloud (internet required, no local connection exists). Your Bosch password never goes through Gladys.

1. Open the **Configuration** tab and press **Start login**.
2. Open the address shown, sign in with your Bosch account. The browser ends on a page it cannot display, whose address starts with `onebikeapp-ios://`: copy that address.
3. Paste it in **Login address**, save, then press **Finish login**. The address is valid once: start again if it fails.
4. **Test the Bosch cloud** checks the connection. Other settings: the refresh interval (the bike reports every 5 minutes) and the low battery threshold.

## Devices

Each bike of your account is discovered as one device with: battery level (%), charging, remaining energy (Wh), range (km, best riding mode) and mileage (km). Range needs a ConnectModule; without it the values come from the last sync of the Flow app.

## Scenes and dashboards

- **Triggers**: _Battery low_ (level at or under the threshold, variable `level`) and _Charging started or stopped_ (variable `charging`), both filterable by bike.
- **Actions**: _Refresh the bikes_ and _Get a bike's battery_ (outputs `level`, `range`, `charging`).
- **Widget** _eBike status_: battery gauge, range and mileage of each bike, cloud status and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-bosch-ebike-flow/issues).
