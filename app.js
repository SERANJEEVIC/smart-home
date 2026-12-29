/* Forest Home PWA
 * Hardware contract used by this frontend:
 * GET  {base}/api/status
 * POST {base}/api/command  JSON: {"device":"light_living","state":"ON"}
 * POST {base}/api/command  JSON: {"device":"pump","state":"ON"}
 * GET /api/status should return:
 * { "overhead_percent":32, "sump_percent":41, "pump":{"state":"OFF","mode":"AUTO"},
 *   "devices":[{"id":"light_living","name":"Living room light","type":"light","state":"OFF"}] }
 */
const DEFAULTS={localUrl:"http://espwater.local",remoteUrl:"",mode:"auto",apiKey:""};
const DEMO={
 overhead_percent:32,sump_percent:41,pump:{state:"OFF",mode:"AUTO"},
 devices:[
  {id:"light_living",name:"Living room light",type:"light",state:"OFF"},
  {id:"fan_bedroom",name:"Bedroom fan",type:"fan",state:"ON"},
  {id:"light_kitchen",name:"Kitchen light",type:"light",state:"OFF"},
  {id:"water_node",name:"Water monitor",type:"sensor",state:"ONLINE"}
 ]
};
let settings={...DEFAULTS}, currentStatus=structuredClone(DEMO), activeBase=null, toastTimer;
const $=id=>document.getElementById(id);
const iconFor=t=>({light:"☼",fan:"✣",sensor:"◉",switch:"⏻"}[t]||"⌁");
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600)}
function cleanBase(v){return (v||"").trim().replace(/\/+$/,"")}
async function loadSettings(){try{const v=await getKV("settings");if(v)settings={...DEFAULTS,...v}}catch{}}
function saveKV(k,v){return new Promise((resolve,reject)=>{const req=indexedDB.open("forest-home",1);req.onupgradeneeded=()=>req.result.createObjectStore("kv");req.onsuccess=()=>{const db=req.result,tx=db.transaction("kv","readwrite");tx.objectStore("kv").put(v,k);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)};req.onerror=()=>reject(req.error)})}
function getKV(k){return new Promise((resolve,reject)=>{const req=indexedDB.open("forest-home",1);req.onupgradeneeded=()=>req.result.createObjectStore("kv");req.onsuccess=()=>{const tx=req.result.transaction("kv","readonly"),r=tx.objectStore("kv").get(k);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)};req.onerror=()=>reject(req.error)})}
function headers(){const h={"Content-Type":"application/json"};if(settings.apiKey)h.Authorization="Bearer "+settings.apiKey;return h}
async function requestStatus(base){const r=await fetch(cleanBase(base)+"/api/status",{headers:headers(),cache:"no-store",signal:AbortSignal.timeout(3500)});if(!r.ok)throw Error("HTTP "+r.status);return await r.json()}
async function discover(){const order=settings.mode==="local"?["local"]:settings.mode==="remote"?["remote"]:["local","remote"];for(const path of order){const base=path==="local"?settings.localUrl:settings.remoteUrl;if(!base)continue;try{const data=await requestStatus(base);activeBase=base;setConnection(path,true);return data}catch{}}activeBase=null;setConnection("offline",false);return null}
function setConnection(path,ok){$("connectionDot").className="status-dot "+(ok?"online":"offline");$("connectionText").textContent=path==="local"?"Connected · Local Wi-Fi":path==="remote"?"Connected · Remote": "No controller connection";$("modePill").textContent=path==="local"?"LOCAL":path==="remote"?"REMOTE":"OFFLINE"}
function render(data){if(!data)return;currentStatus={...currentStatus,...data};const oh=Number(data.overhead_percent),su=Number(data.sump_percent);if(Number.isFinite(oh)){$("overheadPercent").textContent=Math.round(oh)+"%";$("overheadFill").style.height=Math.max(0,Math.min(100,oh))+"%";$("overheadState").textContent=oh>=90?"Nearly full":oh<=15?"Low level":"Steady"}if(Number.isFinite(su)){$("sumpPercent").textContent=Math.round(su)+"%";$("sumpFill").style.height=Math.max(0,Math.min(100,su))+"%";$("sumpState").textContent=su<=15?"Low level":"Steady"}
 const pump=data.pump||{};const on=String(pump.state||"OFF").toUpperCase()==="ON";$("pumpSwitch").classList.toggle("on",on);$("pumpSwitch").setAttribute("aria-pressed",String(on));$("pumpMode").textContent=pump.mode||"AUTO";$("pumpMessage").textContent=pump.message||(on?"Pump is running":"Pump is stopped");
 const list=Array.isArray(data.devices)?data.devices:DEMO.devices;$("deviceList").innerHTML="";list.forEach(d=>{const on=String(d.state).toUpperCase()==="ON";const row=document.createElement("div");row.className="device-row";const ic=document.createElement("div");ic.className="device-icon";ic.textContent=iconFor(d.type);const meta=document.createElement("div");meta.className="device-meta";const strong=document.createElement("strong");strong.textContent=d.name||d.id;const small=document.createElement("small");small.textContent=d.type==="sensor"?"Sensor / monitor":"ESP device";meta.append(strong,small);const state=document.createElement("span");state.className="device-state";state.textContent=d.state;row.append(ic,meta,state);if(d.type!=="sensor"){const b=document.createElement("button");b.className="device-toggle "+(on?"on":"");b.textContent=on?"ON":"OFF";b.addEventListener("click",()=>sendCommand(d.id,on?"OFF":"ON"));row.append(b)}$("deviceList").append(row)});
 $("noticeText").textContent=data.notice||"Home monitoring is active. Safety rules run on the controller."}
async function sendCommand(device,state){if(!activeBase){toast("Controller offline. Command not sent.");return}if(device==="pump"&&state==="ON"&&!confirm("Request pump ON? The ESP32 must still enforce tank and sump safety interlocks."))return;try{const r=await fetch(activeBase+"/api/command",{method:"POST",headers:headers(),body:JSON.stringify({device,state}),signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error("HTTP "+r.status);const result=await r.json().catch(()=>({}));if(result.ok===false)throw Error(result.message||"Command rejected");toast("Command accepted · checking device state");await refresh()}catch(e){toast("Command failed: "+e.message)}}
async function refresh(){const data=await discover();if(data){render(data);await saveKV("lastStatus",data).catch(()=>{});return}const cached=await getKV("lastStatus").catch(()=>null);if(cached){render(cached);$("noticeText").textContent="Showing last saved status · controller currently unreachable"}else render(DEMO)}
function openSettings(){ $("localUrl").value=settings.localUrl;$("remoteUrl").value=settings.remoteUrl;$("connectionMode").value=settings.mode;$("apiKey").value=settings.apiKey;$("settingsDialog").showModal()}
$("settingsShortcut").addEventListener("click",openSettings);document.querySelectorAll('[data-view="settings"]').forEach(b=>b.addEventListener("click",openSettings));
$("settingsForm").addEventListener("submit",async e=>{if(e.submitter?.id!=="saveSettings")return;e.preventDefault();settings={localUrl:cleanBase($("localUrl").value),remoteUrl:cleanBase($("remoteUrl").value),mode:$("connectionMode").value,apiKey:$("apiKey").value};await saveKV("settings",settings);$("settingsDialog").close();toast("Settings saved");refresh()});
$("refreshBtn").addEventListener("click",refresh);$("pumpSwitch").addEventListener("click",()=>sendCommand("pump",String(currentStatus.pump?.state||"OFF").toUpperCase()==="ON"?"OFF":"ON"));
document.querySelectorAll(".nav-item").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x===b));const v=b.dataset.view;if(v==="home")window.scrollTo({top:0,behavior:"smooth"});else if(v==="water"||v==="devices")document.querySelector(v==="water"?".tank-grid":".device-list").scrollIntoView({behavior:"smooth",block:"center"});else if(v==="settings")openSettings();else toast(v+" screen is planned for the next build")}));
document.querySelectorAll(".tile").forEach(b=>b.addEventListener("click",()=>b.dataset.view==="settings"?openSettings():toast(b.dataset.view+" screen is planned for the next build")));
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
(async()=>{await loadSettings();const cached=await getKV("lastStatus").catch(()=>null);if(cached)render(cached);else render(DEMO);await refresh();setInterval(refresh,15000)})();
