/* MQTT-derived system monitoring and local activity history. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const KEY = "novia-mqtt-history-v1";
  let last = null, previous = null, lastUpdate = 0;
  const read = () => { try { const v=JSON.parse(localStorage.getItem(KEY)||"[]"); return Array.isArray(v)?v:[]; } catch (_) { return []; } };
  const write = items => localStorage.setItem(KEY, JSON.stringify(items.slice(0,80)));
  const stamp = value => new Date(value).toLocaleString("id-ID", { dateStyle:"short", timeStyle:"medium" });
  function log(message, device) { const items=read(); items.unshift({ at:Date.now(), message, device }); write(items); renderHistory(); }
  function health(id, state, text) { const el=$(id); if(!el)return; el.dataset.health=state; const strong=el.querySelector("strong"); if(strong)strong.textContent=text; }
  function renderHistory() {
    const list=$("connectionHistoryList"); if(!list)return; const items=read(); list.replaceChildren();
    if(!items.length){const li=document.createElement("li");li.className="history-empty";li.textContent="Belum ada aktivitas tersimpan.";list.append(li);}
    items.forEach(item=>{const li=document.createElement("li");const b=document.createElement("strong");b.textContent=item.message;const small=document.createElement("small");small.textContent=`${item.device||"NOVIA HOME"} · ${stamp(item.at)}`;li.append(b,small);list.append(li);});
    if($("historyCount"))$("historyCount").textContent=`${items.length} kejadian tersimpan`;
  }
  function paint(state) {
    lastUpdate=Date.now();
    health("browserHealth", navigator.onLine?"online":"offline", navigator.onLine?"ONLINE":"OFFLINE");
    health("apiHealth", state.connected?"online":"offline", state.connected?"EMQX TERHUBUNG":"EMQX TERPUTUS");
    health("deviceHealth", state.deviceOnline?"online":"offline", state.deviceOnline?"ESP32 ONLINE":"ESP32 OFFLINE / BELUM TERDETEKSI");
    if($("lastSyncText"))$("lastSyncText").textContent=stamp(lastUpdate);
    if($("latencyText"))$("latencyText").textContent="MQTT push";
    if($("failureCountText"))$("failureCountText").textContent=state.connected?"0":"—";
    const seenKey=`novia-last-seen-${state.deviceId}`;
    if(state.deviceOnline){localStorage.setItem(seenKey,String(Date.now()));}
    const seen=Number(localStorage.getItem(seenKey)||0);
    if($("deviceLastSeenText"))$("deviceLastSeenText").textContent=seen?stamp(seen):"Belum tersedia";
    if($("deviceHealthNote"))$("deviceHealthNote").textContent=`${state.deviceName||state.deviceId} · ${state.location||"Lokasi belum diatur"}. Status online berasal dari pesan presence MQTT ESP32.`;
    const summaries=document.querySelectorAll("#panelMonitor .summary-card");
    if(summaries[0]){const strong=summaries[0].querySelector("strong");const note=summaries[0].querySelector(".summary-note");if(strong)strong.textContent=state.connected?"EMQX WSS TLS ONLINE":"EMQX TERPUTUS";if(note)note.textContent="Koneksi browser ke broker";}
    if(summaries[1]){const strong=summaries[1].querySelector("strong");const note=summaries[1].querySelector(".summary-note");if(strong)strong.textContent=state.deviceOnline?"ESP32 ONLINE":"ESP32 OFFLINE";if(note)note.textContent=`${state.deviceId.toUpperCase()} · 4 channel`}
    if(previous){
      if(previous.connected!==state.connected)log(state.connected?"Dashboard terhubung ke EMQX":"Koneksi EMQX terputus",state.deviceId);
      if(previous.deviceOnline!==state.deviceOnline)log(state.deviceOnline?"ESP32 online":"ESP32 offline",state.deviceId);
      state.relay.forEach((v,i)=>{if(previous.deviceId===state.deviceId && previous.relay[i]!==v)log(`CH${i+1} berubah ${v?"ON":"OFF"}`,state.deviceId);});
      if(previous.deviceId!==state.deviceId)log(`Beralih ke ${state.deviceId.toUpperCase()}`,state.deviceId);
    } else if(state.connected) log("Dashboard tersambung",state.deviceId);
    previous={...state,relay:state.relay.slice()};last=state;
  }
  document.addEventListener("DOMContentLoaded",()=>{
    window.NoviaMQTT?.onChange(paint); renderHistory();
    window.addEventListener("online",()=>{health("browserHealth","online","ONLINE");log("Jaringan browser online",last?.deviceId);});
    window.addEventListener("offline",()=>{health("browserHealth","offline","OFFLINE");log("Jaringan browser offline",last?.deviceId);});
    $("clearConnectionHistory")?.addEventListener("click",()=>{write([]);renderHistory();});
    $("refreshStatus")?.addEventListener("click",()=>{window.NoviaMQTT?.refresh();if(last)paint(last);});
  });
})();
