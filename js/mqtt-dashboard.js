/* NOVIA HOME EMQX WebSocket transport. Credentials stay in this browser tab. */
(() => {
  "use strict";
  const HOST = "zfff819f.aka.ap-southeast-1.emqxsl.com";
  const PORT = 8084;
  const ROOT = "novia";
  const SESSION_KEY = "novia-emqx-session-v1";
  const DEVICE_NAMES = ["Lampu Depan", "Lampu Tengah", "Lampu Kamar", "Kipas Angin"];
  let client = null, deviceId = "esp1", connected = false;
  let relay = [0, 0, 0, 0], automation = null, deviceOnline = false;
  const pending = new Map(), listeners = new Set();
  const $ = id => document.getElementById(id);
  const topic = suffix => `${ROOT}/${deviceId}/${suffix}`;
  const emit = () => listeners.forEach(fn => { try { fn(snapshot()); } catch (e) { console.error(e); } });
  const snapshot = () => ({ connected, deviceId, relay: relay.slice(), automation, deviceOnline });
  const setMessage = (message, error = false) => {
    const el = $("mqttConnectMessage");
    if (el) { el.textContent = message; el.style.color = error ? "#ff9b8f" : "#7bd9c3"; }
  };
  function configUI() {
    if ($("mqttConfigOverlay")) return;
    const style = document.createElement("style");
    style.textContent = `#mqttConfigOverlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(3,10,17,.91);backdrop-filter:blur(12px)}#mqttConfigOverlay[hidden]{display:none}.mqtt-config-card{width:min(100%,440px);max-height:92vh;overflow:auto;padding:24px;border:1px solid #345064;border-radius:20px;background:#102131;color:#edf6fb;box-shadow:0 22px 70px #0008}.mqtt-config-card h2{margin:0 0 8px}.mqtt-config-card p{color:#b5c6d2;line-height:1.5}.mqtt-config-card label{display:block;margin:12px 0 5px;font-size:13px}.mqtt-config-card input,.mqtt-config-card select{width:100%;box-sizing:border-box;padding:12px;border:1px solid #40596b;border-radius:10px;background:#091722;color:#fff;font:inherit}.mqtt-config-card button{width:100%;margin-top:16px;padding:13px;border:0;border-radius:10px;background:#11b5ce;color:#06202a;font-weight:800;font:inherit}.mqtt-config-card .secondary{background:transparent;border:1px solid #456176;color:#d8e8f1}.mqtt-config-card small{color:#9eb1bf}`;
    document.head.appendChild(style);
    const wrap = document.createElement("section"); wrap.id = "mqttConfigOverlay";
    wrap.innerHTML = `<div class="mqtt-config-card" role="dialog" aria-modal="true"><small>NOVIA HOME · EMQX SECURE CONNECTION</small><h2>Hubungkan dashboard</h2><p>Masukkan akun MQTT perangkat dari EMQX. Kredensial hanya disimpan sementara di tab browser ini dan tidak dikirim ke server NOVIA.</p><form id="mqttConfigForm"><label for="mqttDeviceId">Perangkat</label><select id="mqttDeviceId"><option value="esp1">ESP1</option><option value="esp2">ESP2</option><option value="esp3">ESP3</option><option value="esp4">ESP4</option></select><label for="mqttUsername">Username MQTT</label><input id="mqttUsername" autocomplete="username" required maxlength="128"><label for="mqttPassword">Password MQTT</label><input id="mqttPassword" type="password" autocomplete="current-password" required maxlength="256"><small>Broker: ${HOST} · WSS TLS ${PORT} · Path /mqtt</small><button id="mqttConnectButton" type="submit">HUBUNGKAN</button><button id="mqttCancelButton" class="secondary" type="button">TUTUP</button><div id="mqttConnectMessage" role="status" aria-live="polite"></div></form></div>`;
    document.body.appendChild(wrap);
    $("mqttCancelButton").addEventListener("click", () => { if (connected) wrap.hidden = true; });
    $("mqttConfigForm").addEventListener("submit", async e => {
      e.preventDefault();
      const btn = $("mqttConnectButton"); btn.disabled = true; btn.textContent = "MENGHUBUNGKAN...";
      const cfg = { deviceId: $("mqttDeviceId").value, username: $("mqttUsername").value.trim(), password: $("mqttPassword").value };
      try { await connect(cfg); sessionStorage.setItem(SESSION_KEY, JSON.stringify(cfg)); wrap.hidden = true; setMessage("Terhubung ke EMQX · " + deviceId); }
      catch (err) { setMessage(err.message || "Koneksi MQTT gagal.", true); }
      finally { btn.disabled = false; btn.textContent = "HUBUNGKAN"; }
    });
  }
  function connect(cfg) {
    return new Promise((resolve, reject) => {
      if (!window.mqtt) return reject(new Error("Library MQTT belum termuat. Periksa internet lalu muat ulang dashboard."));
      if (!cfg || !/^esp[1-4]$/.test(cfg.deviceId) || !cfg.username || !cfg.password) return reject(new Error("Device ID atau kredensial MQTT tidak valid."));
      if (client) { try { client.end(true); } catch (_) {} }
      connected = false; deviceId = cfg.deviceId; deviceOnline = false; relay = [0,0,0,0]; automation = null; emit();
      const clientId = "novia-web-" + deviceId + "-" + Math.random().toString(16).slice(2, 10);
      const c = window.mqtt.connect(`wss://${HOST}:${PORT}/mqtt`, { username: cfg.username, password: cfg.password, clientId, clean: true, connectTimeout: 10000, reconnectPeriod: 3000, keepalive: 30, resubscribe: true });
      client = c;
      let settled = false;
      const timer = window.setTimeout(() => { if (!settled) { settled = true; reject(new Error("Timeout menghubungkan EMQX. Periksa username/password dan izin ACL.")); } }, 12000);
      c.on("connect", () => {
        connected = true; c.subscribe([topic("state/#")], { qos: 0 }, err => {
          if (err) { if (!settled) { settled = true; clearTimeout(timer); reject(new Error("Gagal subscribe topic state.")); } return; }
          emit(); if (!settled) { settled = true; clearTimeout(timer); resolve(); }
        });
      });
      c.on("reconnect", () => { connected = false; emit(); setMessage("Menyambungkan ulang ke EMQX..."); });
      c.on("close", () => { connected = false; deviceOnline = false; emit(); });
      c.on("offline", () => { connected = false; emit(); });
      c.on("error", err => { console.warn("EMQX:", err); if (!settled) { settled = true; clearTimeout(timer); reject(new Error("EMQX menolak koneksi. Periksa akun dan ACL untuk " + deviceId + ".")); } });
      c.on("message", (t, bytes) => onMessage(t, bytes));
    });
  }
  function onMessage(t, bytes) {
    let data; try { data = JSON.parse(bytes.toString()); } catch (_) { return; }
    if (t === topic("state/relay")) {
      if (Array.isArray(data.channels)) data.channels.forEach((v,i) => { if (i<4) relay[i] = Number(v.relay ?? v.state ?? v) ? 1 : 0; });
      ["ch1","ch2","ch3","ch4"].forEach((k,i) => { if (data[k] !== undefined) relay[i] = Number(data[k]) ? 1 : 0; });
      if (data.channel >= 1 && data.channel <= 4 && data.state !== undefined) relay[data.channel-1] = data.state ? 1 : 0;
      emit();
    } else if (t === topic("state/status")) { deviceOnline = data.online === true; emit(); }
    else if (t === topic("state/automation")) { automation = data; emit(); }
    else if (t === topic("state/ack")) {
      const waiter = pending.get(data.requestId); if (waiter) { pending.delete(data.requestId); clearTimeout(waiter.timer); data.ok ? waiter.resolve(data) : waiter.reject(new Error(data.message || "Perintah ditolak perangkat.")); }
    }
  }
  function command(action, payload) {
    return new Promise((resolve, reject) => {
      if (!client || !client.connected) return reject(new Error("Dashboard belum terhubung ke EMQX."));
      const requestId = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
      const body = JSON.stringify({ ...payload, requestId });
      const timer = setTimeout(() => { pending.delete(requestId); reject(new Error("Perangkat belum mengirim ACK. Pastikan ESP online dan ACL mengizinkan topic command.")); }, 10000);
      pending.set(requestId, { resolve, reject, timer });
      client.publish(topic(`cmd/${action}`), body, { qos: 0, retain: false }, err => { if (err) { clearTimeout(timer); pending.delete(requestId); reject(new Error("Gagal mengirim perintah MQTT.")); } });
    });
  }
  const api = {
    onChange(fn) { listeners.add(fn); fn(snapshot()); return () => listeners.delete(fn); },
    snapshot,
    connect,
    openConfig() { configUI(); $("mqttConfigOverlay").hidden = false; },
    disconnect() { if (client) client.end(true); client = null; connected = false; sessionStorage.removeItem(SESSION_KEY); emit(); configUI(); $("mqttConfigOverlay").hidden = false; },
    relay(channel, state) { return command("relay", { channel: channel + 1, state: !!state }); },
    timer(channel, action, target = false, durationMs = 0) { return command("timer", { channel: channel + 1, action, target, durationMs }); },
    schedule(channel, enabled, onMinute, offMinute) { return command("schedule", { channel: channel + 1, enabled: !!enabled, onMinute, offMinute }); },
    refresh() { if (client && client.connected) { client.subscribe(topic("state/#")); } }
  };
  window.NoviaMQTT = api;
  document.addEventListener("DOMContentLoaded", () => {
    configUI();
    const btn = document.createElement("button"); btn.id = "noviaMqttSettings"; btn.type = "button"; btn.className = "novia-logout"; btn.textContent = "AKUN MQTT";
    const host = document.querySelector(".sidebar-bottom") || document.querySelector(".topbar"); if (host) host.appendChild(btn);
    btn.addEventListener("click", () => api.openConfig());
    let cfg = null; try { cfg = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); } catch (_) {}
    if (cfg) connect(cfg).then(() => { $("mqttConfigOverlay").hidden = true; }).catch(err => { setMessage(err.message, true); api.openConfig(); });
    else api.openConfig();
  });
})();
