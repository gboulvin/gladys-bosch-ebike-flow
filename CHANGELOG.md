# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-05

### Added

- First version of the Bosch eBike Flow integration, created from the Gladys JavaScript template.
- Bosch cloud login (OAuth with PKCE, no password stored) and one device per bike: battery level, charging, remaining energy, range and mileage.
- Scene triggers `battery_low` and `charging_changed`, scene actions `refresh_bikes` and `get_battery`, dashboard widget `ebike_status`.
- Manifest texts, messages and documentation in English, French, German and Spanish; cover image.

### Changed

- The SDK is already at its latest version (0.16.1): no upgrade needed.

### Removed

- The template demo devices (weather station, plug, light, switch, motion sensor, camera) and the Open-Meteo example.

[Unreleased]: https://github.com/gboulvin/gladys-bosch-ebike-flow/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-bosch-ebike-flow/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-bosch-ebike-flow/releases/tag/v1.1.0
