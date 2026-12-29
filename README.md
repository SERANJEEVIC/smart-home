# Forest Home PWA — frontend starter

A mobile-first, installable, offline-first smart-home dashboard in a white + forest-green minimalist style.

## Included
- Responsive PWA dashboard
- Service-worker app-shell caching
- IndexedDB settings and last-known status cache
- Automatic local-first / remote API fallback
- Water tank visual levels, pump control and device list
- API adapter contract for ESP32 or a home-server gateway
- No Telegram bot token in the browser

## Run locally
A PWA service worker requires HTTPS or localhost.

```bash
python -m http.server 8080
```
Open `http://localhost:8080`. For phone installation and LAN hardware access, host the folder on your home server over HTTPS (or use a trusted local HTTPS setup). `localhost` on a phone means the phone itself, not your home server.

## Configure
Open Settings in the app:
- Local base URL: for example `http://espwater.local` (only if the ESP32 serves this API and the phone can resolve the hostname).
- Remote base URL: your authenticated HTTPS home-server API endpoint.
- Mode: Automatic (local first), Local only, or Remote only.
- API key: optional bearer key for the API gateway.

Automatic mode tries local `/api/status` first and then remote `/api/status`. It sends commands to whichever base URL most recently passed the status check.

## Required API contract

`GET /api/status` response example:

```json
{
  "overhead_percent": 32,
  "sump_percent": 41,
  "pump": {"state": "OFF", "mode": "AUTO", "message": "Waiting for tank level"},
  "devices": [
    {"id": "light_living", "name": "Living room light", "type": "light", "state": "OFF"},
    {"id": "fan_bedroom", "name": "Bedroom fan", "type": "fan", "state": "ON"},
    {"id": "water_monitor", "name": "Water monitor", "type": "sensor", "state": "ONLINE"}
  ]
}
```

`POST /api/command` request:

```json
{"device":"light_living","state":"ON"}
```

Successful response:

```json
{"ok":true,"message":"Command accepted"}
```

The gateway should validate device IDs, authenticate the caller, rate-limit commands, and return the actual device state after the ESP32 confirms it. Never treat HTTP acceptance alone as proof that a relay changed.

## Recommended architecture

```text
Android PWA
  ├─ Local Wi-Fi ──> ESP32 local API ──> ESP-NOW ──> ESP8266 nodes
  └─ Internet ──> authenticated HTTPS home-server gateway
                     ├─ MQTT / local ESP32 link
                     └─ Telegram Bot service (separate inbound commands + notifications)
```

Telegram Bot API is not a safe direct browser transport. Do not put the bot token in `app.js`, HTML, local storage, or the PWA. Keep it on the home server. The PWA's remote API and Telegram bot should call the same server-side command service.

## Hardware safety
- Keep sump-empty, overhead-tank-full, dry-run, overload and timeout protection on the ESP32/controller.
- Remote pump ON should be a request only; ESP32 must reject it if safety conditions are not met.
- Add command IDs, acknowledgements and state reconciliation in the gateway before production use.
- Do not expose ESP32 directly to the public internet. Use an authenticated private tunnel or VPN / secure reverse proxy.
- Use HTTPS. Browsers may block mixed-content requests from an HTTPS PWA to an HTTP device endpoint; configure a trusted local HTTPS gateway or a suitable same-origin secure bridge for production.
- Configure CORS on the local and remote API for the PWA origin.

## Current scope / limitations
This is a working frontend starter with a simulated fallback view. Real hardware control becomes active after the API contract above is implemented on the ESP32 or, preferably, your home-server gateway. The automation, activity and detailed water screens are marked as next-stage UI items.
