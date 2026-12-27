# NOVIA HOME EMQX Dashboard Stage 2 — Validation

## Implemented
- Sidebar navigation: Beranda, Perangkat & Tambah, Timer, Jadwal, Monitoring, Energi.
- ESP1–ESP4 device registry with display name/location and per-device EMQX credentials. One active broker/device session at a time.
- Timer choices through 10,080 minutes (7 days), matching the MQTT firmware command limit.
- Separate daily schedule panel; weekday selection remains disabled because the firmware command schema is daily-only.
- MQTT monitoring for browser/broker/device presence and locally stored connection/relay history.
- Energy estimate per relay and total for selected ESP using editable wattage and tariff; local per-device storage and reset.
- Service-worker cache version updated and new JavaScript assets added to app shell.

## Static validation performed
- `node --check` passed for all JavaScript files and `sw.js`.
- HTML parser accepted `index.html`; no duplicate element IDs.
- Confirmed each of the six tab buttons maps to a matching panel and required controls exist inside their panels.
- Confirmed all local script paths referenced by `index.html` exist.

## Not verified in this environment
- Browser runtime/visual test could not run because the sandbox browser rejected both local HTTP and file navigation (`ERR_BLOCKED_BY_ADMINISTRATOR`).
- No live EMQX, ACL, ESP32, relay, timer, schedule, or energy measurement test was performed for Stage 2.
- Energy is a software estimate from relay ON duration and user-entered watts; it is not a live wattmeter. Estimates depend on browser receiving MQTT presence/state and remaining active.
- Credentials and device registry are scoped to the current browser tab session; they are not synced between devices/browsers.
