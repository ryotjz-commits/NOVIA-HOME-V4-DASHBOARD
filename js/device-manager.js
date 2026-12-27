/* Session-scoped multi-ESP registry. Credentials never leave this browser tab. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  document.addEventListener("DOMContentLoaded", () => {
    const button = $("addDeviceButton");
    if (!button) return;
    button.addEventListener("click", async () => {
      const status = $("deviceManagerStatus");
      const cfg = {
        deviceId: $("newDeviceId").value,
        name: $("newDeviceName").value.trim(),
        location: $("newDeviceLocation").value.trim(),
        username: $("newDeviceUsername").value.trim(),
        password: $("newDevicePassword").value
      };
      if (!cfg.username || !cfg.password) { status.textContent = "Masukkan username dan password MQTT untuk perangkat ini."; status.className = "automation-status error"; return; }
      button.disabled = true; button.textContent = "MENGHUBUNGKAN...";
      try {
        await window.NoviaMQTT.addDevice(cfg);
        status.textContent = `${cfg.name || cfg.deviceId.toUpperCase()} berhasil didaftarkan dan terhubung ke EMQX.`;
        status.className = "automation-status success";
        $("newDevicePassword").value = "";
        window.NoviaMQTT.renderDevices();
      } catch (error) {
        status.textContent = `Gagal menambahkan perangkat: ${error.message}`;
        status.className = "automation-status error";
      } finally { button.disabled = false; button.textContent = "TAMBAH & HUBUNGKAN"; }
    });
    window.NoviaMQTT?.renderDevices();
  });
})();
