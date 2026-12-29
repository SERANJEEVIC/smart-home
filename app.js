const $ = (id) => document.getElementById(id);
const state = { base: localStorage.getItem("forest_controller_url") || "", connected: false, timer: null };

function setPill(mode, text) {
  const el = $("connectionPill");
  el.className = "pill " + mode;
  el.innerHTML = `<i></i>${text}`;
}
function cleanBase(value) {
  return value.trim().replace(/\/+$/, "");
}
function safeText(value, fallback = "—") {
  return value === undefined || value === null || value === "" ? fallback : String(value);
}
function formatClock() {
  const now = new Date();
  $("todayLabel").textContent = now.toLocaleDateString(undefined, {weekday:"short", day:"numeric", month:"short"});
  $("clockLabel").textContent = now.toLocaleTimeString(undefined, {hour:"2-digit", minute:"2-digit"});
}
function showMessage(message, bad = false) {
  $("connectionMessage").textContent = message;
  $("connectionMessage").style.color = bad ? "#9b3c35" : "";
}
async function api(path) {
  if (!state.base) throw new Error("Enter your secure controller URL first.");
  const url = state.base + path;
  const response = await fetch(url, { method:"GET", cache:"no-store", credentials:"omit", redirect:"error", headers:{"Accept":"application/json"} });
  if (!response.ok) throw new Error(`Controller returned HTTP ${response.status}`);
  return response.json();
}
function renderButtons(buttons) {
  const list = $("deviceList");
  if (!Array.isArray(buttons) || !buttons.length) {
    list.innerHTML = `<div class="empty"><span class="empty-icon">⌂</span><strong>No devices configured</strong><p>Your ESP32 did not report any configured relay devices.</p></div>`;
    return;
  }
  list.innerHTML = buttons.map(b => {
    const isOn = !!b.state;
    const label = b.pending ? "Pending" : (isOn ? "ON" : "OFF");
    const klass = b.pending ? "pending" : (isOn ? "on" : "off");
    const type = Number(b.gpio) < 0 ? "Network device" : `GPIO ${safeText(b.gpio)}`;
    return `<article class="device-card"><div class="device-main"><span class="device-icon">⌁</span><div><div class="device-name">${escapeHtml(safeText(b.name,"Unnamed device"))}</div><div class="device-meta">ID ${escapeHtml(safeText(b.id))} · ${escapeHtml(type)}</div></div></div><span class="state ${klass}">${label}</span></article>`;
  }).join("");
}
function escapeHtml(v) { return String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function renderScenes(scenes) {
  const el = $("sceneList");
  if (!Array.isArray(scenes) || !scenes.length) { el.innerHTML = `<div class="empty compact">No scenes configured.</div>`; return; }
  el.innerHTML = scenes.map(s => `<article class="scene-card"><strong>✧ ${escapeHtml(s.name || "Scene")}</strong><p>Scene ${escapeHtml(s.id)} · execution is disabled in this release</p></article>`).join("");
}
function renderLogs(data) {
  const entries = Array.isArray(data) ? data : (data.logs || data.entries || []);
  if (!entries.length) { $("activityList").innerHTML = `<p class="muted">No recent activity reported.</p>`; return; }
  $("activityList").innerHTML = entries.slice(-8).reverse().map(x => {
    const name = x.name || x.device || "Controller event";
    const detail = x.state === true ? "Turned ON" : x.state === false ? "Turned OFF" : (x.src || "Event");
    return `<div class="activity-row"><strong>${escapeHtml(name)} · ${escapeHtml(detail)}</strong><span>${x.ts ? new Date(Number(x.ts)*1000).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}) : ""}</span></div>`;
  }).join("");
}
async function refresh() {
  if (!state.base) { setPill("neutral","Not connected"); showMessage("Set a secure controller URL to begin."); return; }
  setPill("neutral","Connecting…");
  try {
    const [status, buttons, scenes, slaves, logs] = await Promise.all([
      api("/api/status"), api("/api/buttons"), api("/api/scenes/list"), api("/api/espnow/slaves"), api("/api/log")
    ]);
    state.connected = true;
    setPill("online","Controller connected");
    $("deviceCount").textContent = safeText(status.btns, buttons.buttons?.length ?? "—");
    $("onCount").textContent = safeText(status.on);
    $("slaveCount").textContent = safeText(status.slaves);
    $("slaveOnline").textContent = `${safeText(status.slavesOnline,0)} online · ESP-NOW ${status.espnow ? "ready" : "not ready"}`;
    $("controllerTime").textContent = safeText(status.time);
    $("controllerDate").textContent = safeText(status.date);
    $("firmwareVersion").textContent = "v" + safeText(status.version, "41.0 (reported by source)");
    $("controllerIp").textContent = safeText(status.ip);
    $("wifiState").textContent = status.ap ? "Setup AP" : "Connected";
    $("mqttState").textContent = status.mqtt ? "Connected" : "Disconnected";
    $("firebaseState").textContent = status.firebase ? "Enabled" : "Disabled";
    $("alexaState").textContent = status.alexa ? "Enabled" : "Disabled";
    renderButtons(buttons.buttons || []);
    renderScenes(scenes.scenes || []);
    renderLogs(logs);
    $("lastUpdated").textContent = "Updated " + new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
    showMessage("Live status received. Device controls are intentionally read-only until the ESP32 security patch is installed.");
  } catch (err) {
    state.connected = false;
    setPill("offline","Unavailable");
    showMessage(err.message.includes("Failed to fetch") ? "Browser could not reach the controller. If this PWA is open on GitHub Pages, HTTPS-to-HTTP mixed content may be blocked. A secure local gateway is required." : err.message, true);
  }
}
$("controllerUrl").value = state.base;
$("saveUrlBtn").addEventListener("click", () => {
  const value = cleanBase($("controllerUrl").value);
  if (value && !/^https:\/\//i.test(value)) {
    showMessage("For this GitHub Pages PWA, use an HTTPS gateway URL. Direct HTTP ESP32 access is blocked by browser mixed-content protection.", true);
    return;
  }
  state.base = value;
  localStorage.setItem("forest_controller_url", value);
  showMessage(value ? "Secure controller URL saved on this device." : "Controller URL cleared.");
  refresh();
});
$("refreshBtn").addEventListener("click", refresh);
$("testBtn").addEventListener("click", refresh);
formatClock();
setInterval(formatClock, 30000);
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(()=>{}));
if (state.base) refresh();
