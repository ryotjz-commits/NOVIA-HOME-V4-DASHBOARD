# Release notes — EMQX migration Stage 1

- Migrated active GitHub Pages dashboard transport from Cloudflare Worker/Blynk HTTP API to EMQX MQTT over WSS TLS (port 8084, `/mqtt`).
- Added per-device selector ESP1–ESP4 and browser-tab-only MQTT credential session.
- Relay controls publish to `novia/{deviceId}/cmd/relay` and wait for correlated device ACK.
- Timer and daily schedule controls now publish native firmware MQTT command payloads.
- Dashboard status and relay cards consume firmware MQTT state topics.
- Removed inactive duplicate dashboard and legacy Blynk Worker/frontend files to avoid deploying the wrong entry point.
- Preserved active page layout, theme, sidebar, AP/Router navigation and PWA shell.

This is a source migration stage, not a verified production release. Broker ACL, WebSocket connection, device ACK, timer/schedule and physical relay tests remain required.
