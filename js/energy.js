/* Approximate energy tracker from relay ON duration and user-configured watts. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const names=["Lampu Depan","Lampu Tengah","Lampu Kamar","Kipas Angin"];
  let state=null, lastTick=Date.now(), data=null;
  const key=id=>`novia-energy-v1-${id}`;
  const blank=()=>({tariff:605,channels:names.map(()=>({watts:10,seconds:0}))});
  function load(id){try{const v=JSON.parse(localStorage.getItem(key(id))||"null");if(v&&Array.isArray(v.channels)){while(v.channels.length<4)v.channels.push({watts:10,seconds:0});return v;}}catch(_){}return blank();}
  function save(){if(state?.deviceId&&data)localStorage.setItem(key(state.deviceId),JSON.stringify(data));}
  function money(n){return new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);}
  function number(n,d=3){return new Intl.NumberFormat("id-ID",{minimumFractionDigits:d,maximumFractionDigits:d}).format(n);}
  function render(){if(!data||!state)return;
    const rows=$("energyRows");if(rows){rows.replaceChildren();let totalKwh=0,totalCost=0,activeWatts=0;
      data.channels.forEach((ch,i)=>{const on=Number(state.relay[i])===1;const kwh=(Number(ch.seconds)||0)*Math.max(0,Number(ch.watts)||0)/3600000;const cost=kwh*(Number(data.tariff)||0);totalKwh+=kwh;totalCost+=cost;if(on)activeWatts+=Number(ch.watts)||0;
        const tr=document.createElement("tr");[names[i],`${ch.watts} W`,on?"ON":"OFF",`${number(kwh)} kWh`,money(cost)].forEach((value)=>{const td=document.createElement("td");td.textContent=value;tr.append(td);});rows.append(tr);
      });
      $("energyTotalKwh").textContent=`${number(totalKwh)} kWh`;$("energyTotalCost").textContent=money(totalCost);$("energyActiveWatts").textContent=`${activeWatts} W`;
    }
    $("energyTariff").value=data.tariff;
    const ch=Number($("energyChannel").value||0);$("energyWatts").value=data.channels[ch].watts;
    const label=$("energyStatus");if(label)label.textContent=`Data estimasi lokal untuk ${state.deviceId.toUpperCase()}. Tarif Rp${data.tariff}/kWh.`;
  }
  function sync(next){const now=Date.now();if(!next?.deviceId)return;
    if(!state||state.deviceId!==next.deviceId){state=next;data=load(next.deviceId);lastTick=now;render();return;}
    const elapsed=Math.max(0,Math.min(now-lastTick,24*60*60*1000));
    if(state.connected && state.deviceOnline){state.relay.forEach((v,i)=>{if(Number(v)===1)data.channels[i].seconds+=elapsed/1000;});}
    state=next;lastTick=now;save();render();
  }
  document.addEventListener("DOMContentLoaded",()=>{
    $("saveEnergySettings")?.addEventListener("click",()=>{if(!data||!state)return;const tariff=Number($("energyTariff").value),ch=Number($("energyChannel").value),watts=Number($("energyWatts").value);if(!Number.isFinite(tariff)||tariff<0||!Number.isFinite(watts)||watts<0||watts>10000){$("energyStatus").textContent="Masukkan tarif dan daya yang valid.";return;}data.tariff=tariff;data.channels[ch].watts=watts;save();render();});
    $("energyChannel")?.addEventListener("change",()=>{if(data)$("energyWatts").value=data.channels[Number($("energyChannel").value)].watts;});
    $("resetEnergy")?.addEventListener("click",()=>{if(!state||!data)return;if(!confirm(`Reset akumulasi energi untuk ${state.deviceId.toUpperCase()}?`))return;data.channels.forEach(ch=>ch.seconds=0);save();render();});
    window.NoviaMQTT?.onChange(sync);window.setInterval(()=>{if(state)sync({...state,relay:state.relay.slice()});},10000);
  });
})();
