# Forest Home PWA — integration build 1.0

## What this package does
- White + forest-green responsive PWA.
- Reads the existing ESP32 v41 status API:
  - `GET /api/status`
  - `GET /api/buttons`
  - `GET /api/scenes/list`
  - `GET /api/espnow/slaves`
  - `GET /api/log`
- Displays live controller status, configured devices, scenes and recent activity.
- Caches the static app shell for offline opening.
- Stores only the controller URL in browser local storage.
- Does not store Wi-Fi passwords, Telegram tokens, MQTT credentials, Firebase secrets or PINs.

## Important security status
This is deliberately **read-only**. The uploaded ESP32 firmware exposes sensitive configuration through endpoints such as `/api/wifi/get`, `/api/tg/get`, `/api/mqtt/get`, and `/api/firebase/get`. It also uses wildcard CORS and its `/api/auth/login` endpoint only checks a PIN; it does not issue a session token that other routes enforce. Therefore this PWA does not call any configuration or relay-control endpoint.

Do not expose the current firmware's HTTP server to the public internet. Rotate any real secrets that were present in the uploaded source. Replace default AP/admin credentials before deployment.

## Browser networking limitation
GitHub Pages serves this PWA over HTTPS. Browsers generally block `fetch()` from an HTTPS page to an ordinary HTTP ESP32 endpoint as mixed active content. This build expects a trusted HTTPS local gateway or a future properly secured HTTPS endpoint. Do not work around this by exposing port 80 publicly or disabling browser security.

## Upload to GitHub Pages
1. Extract this ZIP.
2. In your `forest-home-pwa` repository, choose **Add file → Upload files**.
3. Upload the contents of this folder (not the enclosing folder).
4. Commit to `main`.
5. GitHub Pages should redeploy automatically.

## Firmware integration still required
The existing `.ino` includes `webapp.h`, which was not part of the uploaded source. This PWA was built against the API routes visible in the `.ino`; it does not replace `webapp.h` or patch firmware security. Before enabling relay control, implement server-side authentication for every protected route, remove secret-returning GET responses, validate state-changing requests, add rate limiting and CSRF/origin protections, and use TLS via a trusted local gateway. Keep pump/tank safety interlocks in local firmware.

## API response assumptions
- `/api/status` returns counts, Wi-Fi/AP status, MQTT/Firebase/Alexa flags, time/date and IP. The source shown does not include a `version` field in this response, so the UI treats firmware version as unknown/default.
- `/api/buttons` returns `{ "buttons": [...] }`.
- `/api/scenes/list` returns `{ "scenes": [...] }`.
- `/api/espnow/slaves` returns `{ "slaves": [...] }`.
- `/api/log` is rendered defensively because its exact schema depends on `logToJson()`.

## Future ESP-NOW devices
The UI reads the existing slave summary but does not yet pair, add, remove or control slaves. Those operations should be enabled only after the firmware API has proper authentication and authorization.
