# Release notes — EMQX migration Stage 1

- Migrated active GitHub Pages dashboard transport from Cloudflare Worker/Blynk HTTP API to EMQX MQTT over WSS TLS (port 8084, `/mqtt`).
- Added per-device selector ESP1–ESP4 and browser-tab-only MQTT credential session.
- Relay controls publish to `novia/{deviceId}/cmd/relay` and wait for correlated device ACK.
- Timer and daily schedule controls now publish native firmware MQTT command payloads.
- Dashboard status and relay cards consume firmware MQTT state topics.
- Removed inactive duplicate dashboard and legacy Blynk Worker/frontend files to avoid deploying the wrong entry point.
- Preserved active page layout, theme, sidebar, AP/Router navigation and PWA shell.

This is a source migration stage, not a verified production release. Broker ACL, WebSocket connection, device ACK, timer/schedule and physical relay tests remain required.


## Stage 2 — dashboard feature completion
- Added dedicated sidebar tabs: Beranda, Perangkat, Timer, Jadwal, Monitoring, Energi.
- Added session-scoped device registry for ESP1–ESP4 with individual EMQX credentials and display name/location. The dashboard switches one active ESP connection at a time.
- Extended timer duration choices to 7 days, within the firmware's 10,080-minute limit.
- Added MQTT-derived connection/device monitoring and browser-local event history.
- Added per-relay configurable watt estimates, editable tariff, kWh/cost summaries, and local per-device energy accumulation/reset.
- Bumped PWA cache version and added new scripts to the app shell.
