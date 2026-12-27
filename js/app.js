/* NOVIA HOME dashboard UI bridge for EMQX MQTT. */
document.addEventListener("DOMContentLoaded", () => {
  "use strict";
  const $ = id => document.getElementById(id);
  const cards = Array.from(document.querySelectorAll(".device-card[data-channel]"));
  const status = $("connectionStatus"), note = $("deviceHealthNote"), health = $("deviceHealthText");
  const refresh = $("refreshStatus");
  let busy = false, last = null;
  const names = ["Lampu Depan", "Lampu Tengah", "Lampu Kamar", "Kipas Angin"];
  function paint(state) {
    last = state;
    cards.forEach(card => {
      const ch = Number(card.dataset.channel), value = state.relay[ch] || 0;
      const button = card.querySelector(".toggle-button"), badge = card.querySelector(".state-badge"), label = card.querySelector(".toggle-label");
      card.classList.toggle("is-on", value === 1);
      if (button) { button.setAttribute("aria-pressed", String(value === 1)); button.disabled = !state.connected || busy; button.setAttribute("aria-label", `${names[ch]} ${value ? "ON" : "OFF"}`); }
      if (badge) badge.textContent = value ? "ON" : "OFF";
      if (label) label.textContent = value ? "MATIKAN" : "NYALAKAN";
    });
    if (status) status.textContent = state.connected ? `EMQX TERHUBUNG · ${state.deviceId.toUpperCase()}` : "EMQX TERPUTUS";
    if (health) health.textContent = state.connected ? (state.deviceOnline ? "ESP32 ONLINE" : "MENUNGGU STATUS ESP32") : "MQTT OFFLINE";
    if (note) note.textContent = state.connected ? (state.deviceOnline ? `ESP32 ${state.deviceId.toUpperCase()} terdeteksi online melalui EMQX. Status relay mengikuti pesan MQTT terakhir.` : "Broker terhubung. Menunggu status online dari ESP32.") : "Dashboard belum tersambung ke EMQX. Tekan AKUN MQTT untuk mengatur akun perangkat.";
    const loc = $("deviceLocation"); if (loc) loc.textContent = `Perangkat aktif: ${state.deviceName || state.deviceId.toUpperCase()}${state.location ? " · " + state.location : ""} · MQTT TLS`;
  }
  cards.forEach(card => {
    const button = card.querySelector(".toggle-button"); if (!button) return;
    button.addEventListener("click", async () => {
      if (busy || !last || !last.connected) return;
      const ch = Number(card.dataset.channel), current = last.relay[ch] === 1;
      busy = true; paint(last);
      if (note) note.textContent = `Mengirim ${current ? "OFF" : "ON"} ke ${names[ch]}...`;
      try { await window.NoviaMQTT.relay(ch, !current); if (note) note.textContent = `Perintah ${!current ? "ON" : "OFF"} untuk ${names[ch]} diterima ESP32.`; }
      catch (e) { if (note) note.textContent = `Perintah belum terkonfirmasi: ${e.message}`; }
      finally { busy = false; paint(window.NoviaMQTT.snapshot()); }
    });
  });
  window.NoviaMQTT?.onChange(paint);
  if (refresh) refresh.addEventListener("click", () => window.NoviaMQTT?.refresh());
  console.info("NOVIA HOME · EMQX MQTT dashboard active");
});
