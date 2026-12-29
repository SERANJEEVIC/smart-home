# Forest Home PWA v2

A responsive, installable, offline-shell PWA frontend for an ESP32 smart-home master.

## Included
- Responsive dashboard and navigation
- Light/dark theme preference
- Device, scene, timer, ESP-NOW node and activity views
- Configurable HTTPS controller/gateway endpoint
- Defensive read-only API polling
- Service-worker caching for the app shell
- Future ESP8266 slave node UI compatibility

## Important limitations
This is **PWA v2 frontend scaffolding**, not a firmware update and not a verified exact visual replica of `webapp_1.h`. The source header must be supplied to reproduce its exact CSS, HTML and interaction details. API response shapes are handled defensively and must be checked against the actual firmware.

Relay switching, device edits, scene execution, Wi-Fi changes, PIN administration, Telegram/MQTT/Firebase secrets and OTA actions are intentionally not enabled. The earlier firmware review identified inconsistent authentication and sensitive configuration exposure. Secure those ESP32 endpoints first, then implement authenticated commands.

## HTTPS
A PWA hosted on GitHub Pages is HTTPS. Browsers block fetch requests from an HTTPS page to an ESP32 HTTP address (mixed content). Use an authenticated HTTPS gateway or a supported VPN/secure access endpoint. Do not expose the ESP32 HTTP server directly to the public internet.

## Deploy
Upload the contents of this folder to the root of your GitHub repository and enable GitHub Pages from the `main` branch. Open the published HTTPS URL on Android and use the browser's Install app / Add to Home screen option.

## Expected read endpoints
- `/api/status`
- `/api/buttons` (fallback `/api/devices`)
- `/api/scenes/list`
- `/api/espnow/slaves`
- `/api/log`
- `/api/timer`

These paths and payloads are provisional until verified against the current ESP32 firmware and `webapp.h`.
