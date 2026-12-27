/* NOVIA HOME automation controls over EMQX; automation executes locally on ESP32. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const names = ["Lampu Depan", "Lampu Tengah", "Lampu Kamar", "Kipas Angin"];
  let current = null, tick = null, automationReceivedAt = 0;
  const fmt = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${String(Math.floor(s/3600)).padStart(2,"0")}:${String(Math.floor(s%3600/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`; };
  const setStatus = (id, text, type="") => { const el=$(id); if(el){el.textContent=text;el.className="automation-status "+type;} };
  const minute = value => { const [h,m]=String(value).split(":").map(Number); return h*60+m; };
  const timeText = value => `${String(Math.floor(value/60)).padStart(2,"0")}:${String(value%60).padStart(2,"0")}`;
  function render() {
    const panel=$("timerCountdown"); if (!panel) return; if (!current?.automation?.channels) { panel.hidden=true; return; }
    const channel=Number($("timerChannel")?.value || 0), c=current.automation.channels.find(x=>Number(x.channel)===channel+1);
    if(!c || !c.timerActive){panel.hidden=true;return;}
    panel.hidden=false;
    const base=Number(c.remainingMs)||0;
    const remain=c.timerPaused?base:Math.max(0,base-(Date.now()-automationReceivedAt));
    const time=$("timerCountdownValue"); if(time)time.textContent=fmt(remain);
    const badge=$("timerCountdownBadge"); if(badge)badge.textContent=c.timerPaused?"DITAHAN":"AKTIF";
    const dev=$("timerDeviceName"); if(dev)dev.textContent=names[channel];
    const label=$("timerRemainingLabel"); if(label)label.textContent=c.timerPaused?"Timer dijeda":"Sisa menuju aksi timer";
  }
  function renderSchedules(data) {
    const box=$("scheduleList"); if(!box)return; box.replaceChildren();
    const channels=data?.channels || [];
    channels.forEach(c=>{
      const wrap=document.createElement("div");wrap.className="schedule-item";
      const title=document.createElement("strong");title.textContent=names[Number(c.channel)-1]||`CH${c.channel}`;
      const state=document.createElement("span");state.className="schedule-state"+(c.scheduleEnabled?"":" off");state.textContent=c.scheduleEnabled?"AKTIF":"NONAKTIF";
      const line=document.createElement("div");line.className="schedule-item-time";line.textContent=`${timeText(Number(c.scheduleOn)||0)} ON → ${timeText(Number(c.scheduleOff)||0)} OFF · Setiap hari`;
      wrap.append(title,state,line);box.appendChild(wrap);
    });
  }
  function sync(state){current=state;if(state.automation){automationReceivedAt=Date.now();renderSchedules(state.automation);}render();}
  async function startTimer(){
    const ch=Number($("timerChannel")?.value), mins=Number($("timerMinutes")?.value), btn=$("startTimer");
    if(!Number.isInteger(ch)||ch<0||ch>3||!Number.isInteger(mins)||mins<1||mins>10080){setStatus("timerStatus","Durasi timer harus 1–10.080 menit (maksimal 7 hari).","error");return;}
    if(!current?.connected){setStatus("timerStatus","Hubungkan dashboard ke EMQX terlebih dahulu.","error");return;}
    btn.disabled=true;
    let relayWasTurnedOn=false;
    try{
      await window.NoviaMQTT.relay(ch,true); relayWasTurnedOn=true;
      await window.NoviaMQTT.timer(ch,"start",false,mins*60000);
      setStatus("timerStatus",`${names[ch]} ON. Timer akan mematikan relay dalam ${mins} menit. Timer berjalan di ESP32 sehingga tetap aktif saat internet terputus.`,"success");
    }catch(e){
      let message=e.message;
      if(relayWasTurnedOn){try{await window.NoviaMQTT.relay(ch,false);message+=" Relay dikembalikan ke OFF karena timer tidak terkonfirmasi.";}catch(_){message+=" PERINGATAN: relay mungkin masih ON.";}}
      setStatus("timerStatus","Gagal mengatur timer: "+message,"error");
    }
    finally{btn.disabled=false;}
  }
  async function cancelTimer(){
    const ch=Number($("timerChannel")?.value),btn=$("cancelTimer");btn.disabled=true;
    try{await window.NoviaMQTT.timer(ch,"cancel");setStatus("timerStatus",`Timer ${names[ch]} dibatalkan. Status relay tidak diubah.`,"success");}
    catch(e){setStatus("timerStatus","Gagal membatalkan timer: "+e.message,"error");}
    finally{btn.disabled=false;}
  }
  async function saveSchedule(){
    const ch=Number($("scheduleChannel")?.value), on=$("scheduleOn")?.value, off=$("scheduleOff")?.value, enabled=$("scheduleEnabled")?.checked;
    if(!Number.isInteger(ch)||ch<0||ch>3||!on||!off||on===off){setStatus("scheduleStatus","Periksa perangkat dan jam ON/OFF.","error");return;}
    if(!current?.connected){setStatus("scheduleStatus","Hubungkan dashboard ke EMQX terlebih dahulu.","error");return;}
    const btn=$("saveSchedule");btn.disabled=true;
    try{await window.NoviaMQTT.schedule(ch,enabled,minute(on),minute(off));setStatus("scheduleStatus",`Jadwal harian ${names[ch]} berhasil dikirim dan dikonfirmasi ESP32.`,"success");}
    catch(e){setStatus("scheduleStatus","Gagal menyimpan jadwal: "+e.message,"error");}
    finally{btn.disabled=false;}
  }
  document.addEventListener("DOMContentLoaded",()=>{
    $("startTimer")?.addEventListener("click",startTimer);
    $("cancelTimer")?.addEventListener("click",cancelTimer);
    $("saveSchedule")?.addEventListener("click",saveSchedule);
    $("timerChannel")?.addEventListener("change",render);
    // Firmware contract menyimpan jadwal harian saja, bukan weekday mask.
    const weekday=document.querySelector(".weekday-grid"); if(weekday){weekday.hidden=true;const note=document.createElement("p");note.className="automation-hint";note.textContent="Jadwal berlaku setiap hari. Pengaturan hari tertentu belum didukung oleh firmware MQTT saat ini.";weekday.parentNode.insertBefore(note,weekday);}
    window.NoviaMQTT?.onChange(sync);
    tick=window.setInterval(render,1000);
  });
})();
