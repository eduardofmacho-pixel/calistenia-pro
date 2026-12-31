(function() {
  function stopAnySim() {
    if (window.hr && window.hr.simInterval) { clearInterval(window.hr.simInterval); window.hr.simInterval = null; }
    if (window.hr) window.hr.simulating = false;
  }

  function updatePairButtons() {
    var connected = !!(window.hr && window.hr.bleDevice && window.hr.bleDevice.gatt && window.hr.bleDevice.gatt.connected);
    var bConn = document.getElementById("btn-ble-connect-real");
    var bDisc = document.getElementById("btn-ble-disconnect-real");
    if (bConn) {
      bConn.innerHTML = connected ? ("❤️ CONECTADA" + (window.hr.bpm > 0 ? " (" + window.hr.bpm + ")" : "")) : "❤️ VINCULAR BANDA";
    }
    if (bDisc) {
      bDisc.disabled = !connected;
      bDisc.style.opacity = connected ? "1" : "0.45";
      bDisc.style.cursor = connected ? "pointer" : "not-allowed";
    }
  }

  async function connectRealBLE() {
    stopAnySim();
    if (window.hr && window.hr.bleDevice && window.hr.bleDevice.gatt && window.hr.bleDevice.gatt.connected) {
      if (window.showToast) showToast("Banda ya conectada: " + (window.hr.bpm || "--") + " bpm");
      return;
    }
    if (!navigator.bluetooth) {
      if (window.showToast) showToast("Tu navegador no soporta Bluetooth BLE");
      return;
    }
    var bConn = document.getElementById("btn-ble-connect-real");
    try {
      if (bConn) bConn.innerHTML = "⏳ BUSCANDO...";
      const device = await navigator.bluetooth.requestDevice({
        filters: [{ services: ["heart_rate"] }],
        optionalServices: ["heart_rate"]
      });
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService("heart_rate");
      const char = await service.getCharacteristic("heart_rate_measurement");
      await char.startNotifications();

      if (!window.hr) window.hr = {};
      window.hr.bleDevice = device;
      window.hr.source = "BLE Real";
      updatePairButtons();

      char.addEventListener("characteristicvaluechanged", function(e) {
        const val = e.target.value;
        const flags = val.getUint8(0);
        const bpm = (flags & 1) ? val.getUint16(1, true) : val.getUint8(1);
        window.hr.bpm = bpm;
        window.hr.source = "BLE Real";
        if (typeof window.updateHRUI === "function") window.updateHRUI();
        document.querySelectorAll("#gps-hr-live").forEach(function(el) { el.textContent = bpm; });
        updatePairButtons();
      });

      device.addEventListener("gattserverdisconnected", function() {
        window.hr.bleDevice = null;
        window.hr.bpm = 0;
        updatePairButtons();
        if (typeof window.updateHRUI === "function") window.updateHRUI();
        document.querySelectorAll("#gps-hr-live").forEach(function(el) { el.textContent = "--"; });
        if (window.showToast) showToast("Banda cardíaca desvinculada");
      });

      if (window.showToast) showToast("Banda vinculada: " + (device.name || "Sensor FC"));
    } catch (err) {
      stopAnySim();
      if (window.hr) { window.hr.bleDevice = null; window.hr.bpm = 0; }
      updatePairButtons();
      if (window.showToast) showToast("No se vinculó ninguna banda");
    }
  }

  function disconnectRealBLE() {
    stopAnySim();
    if (window.hr && window.hr.bleDevice) {
      try { if (window.hr.bleDevice.gatt && window.hr.bleDevice.gatt.connected) window.hr.bleDevice.gatt.disconnect(); } catch (e) {}
      window.hr.bleDevice = null;
    }
    if (window.hr) window.hr.bpm = 0;
    updatePairButtons();
    if (typeof window.updateHRUI === "function") window.updateHRUI();
    document.querySelectorAll("#gps-hr-live").forEach(function(el) { el.textContent = "--"; });
    if (window.showToast) showToast("Banda desvinculada");
  }

  document.addEventListener("click", function(e) {
    if (e.target.closest("#btn-ble-connect-real")) { e.preventDefault(); e.stopImmediatePropagation(); connectRealBLE(); }
    if (e.target.closest("#btn-ble-disconnect-real")) { e.preventDefault(); e.stopImmediatePropagation(); disconnectRealBLE(); }
  }, true);

  window.addEventListener("load", function() {
    stopAnySim();
    var btns = Array.from(document.querySelectorAll("button")).filter(function(b) {
      var t = (b.textContent || "").toUpperCase();
      return b.id === "btn-sim-hr" || t.indexOf("CONECTAR BANDA") !== -1 || t.indexOf("VINCULAR BANDA") !== -1 || t.indexOf("FC EN VIVO") !== -1 || t.indexOf("DETENER SIM") !== -1;
    });
    if (btns.length >= 1) {
      var wrap = btns[0].parentElement;
      if (wrap) {
        wrap.style.display = "grid";
        wrap.style.gridTemplateColumns = "1fr 1fr";
        wrap.style.gap = "8px";
        wrap.innerHTML =
          '<button id="btn-ble-connect-real" type="button" style="height:42px;border-radius:12px;background:rgba(16,185,129,0.16);border:1px solid rgba(16,185,129,0.45);color:#6ee7b7;font-weight:900;font-size:11px;cursor:pointer">❤️ VINCULAR BANDA</button>' +
          '<button id="btn-ble-disconnect-real" type="button" disabled style="height:42px;border-radius:12px;background:rgba(244,63,94,0.14);border:1px solid rgba(244,63,94,0.4);color:#fda4af;font-weight:900;font-size:11px;opacity:0.45;cursor:not-allowed">❌ DESVINCULAR</button>';
      }
      updatePairButtons();
    }
  });
})();

  window.addEventListener("load", function() {
    setTimeout(function() {
      if (window.hr && (!window.hr.bleDevice || !window.hr.bleDevice.gatt || !window.hr.bleDevice.gatt.connected)) {
        if (window.hr.simInterval) { clearInterval(window.hr.simInterval); window.hr.simInterval = null; }
        window.hr.simulating = false;
        window.hr.bpm = 0;
        if (typeof window.updateHRUI === "function") window.updateHRUI();
        document.querySelectorAll("*").forEach(function(el) {
          if (el.children.length === 0 && el.textContent && el.textContent.indexOf("Simulando FC") !== -1) {
            el.textContent = "Banda desconectada";
          }
        });
      }
    }, 300);
  });

  // 1. Interceptar tambien el boton "Sim FC" dentro de Calistenia para que use Bluetooth BLE real
  document.addEventListener("click", function(e) {
    var b = e.target.closest("button");
    if (!b) return;
    var t = (b.textContent || "").trim().toUpperCase();
    if (t === "SIM FC" || t === "DETENER" || b.id === "btn-workout-sim-hr") {
      e.preventDefault();
      e.stopImmediatePropagation();
      var mainConn = document.getElementById("btn-ble-connect-real");
      if (mainConn) mainConn.click();
    }
  }, true);

  // 2. Sincronizar en tiempo real la tarjeta de Calistenia (Foto 3) con la principal (Foto 4)
  setInterval(function() {
    var connected = !!(window.hr && window.hr.bleDevice && window.hr.bleDevice.gatt && window.hr.bleDevice.gatt.connected);
    var bpm = (connected && window.hr && window.hr.bpm > 0) ? window.hr.bpm : 0;

    // Renombrar boton Sim FC dentro de Calistenia a "❤️ Banda" o "❤️ XXX BPM"
    document.querySelectorAll("button").forEach(function(b) {
      var t = (b.textContent || "").trim().toUpperCase();
      if (t === "SIM FC" || t === "DETENER" || b.id === "btn-workout-sim-hr" || b.dataset.isWorkoutBle === "1") {
        b.dataset.isWorkoutBle = "1";
        b.textContent = connected ? ("❤️ " + (bpm > 0 ? bpm + " BPM" : "Banda OK")) : "❤️ Banda";
        b.style.borderColor = connected ? "#10b981" : "#334155";
        b.style.color = connected ? "#6ee7b7" : "#cbd5e1";
      }
    });

    // Sincronizar texto de estado en ambos paneles
    document.querySelectorAll("*").forEach(function(el) {
      if (el.children.length === 0 && el.textContent) {
        var tx = el.textContent.trim();
        if (tx === "Sin banda conectada" || tx === "Banda desconectada" || tx === "Banda conectada en vivo") {
          el.textContent = connected ? "Banda conectada en vivo" : "Banda desconectada";
        }
      }
    });
  }, 800);

  setInterval(function() {
    var connected = !!(window.hr && window.hr.bleDevice && window.hr.bleDevice.gatt && window.hr.bleDevice.gatt.connected);
    if (!connected) {
      if (window.hr) {
        if (window.hr.simInterval) { clearInterval(window.hr.simInterval); window.hr.simInterval = null; }
        window.hr.simulating = false;
        window.hr.bpm = 0;
        window.hr.connected = false;
      }
      document.querySelectorAll("#workout-hr-bpm, #dash-hr-bpm").forEach(function(el) { el.textContent = "--"; });
      document.querySelectorAll("#workout-hr-zone, #dash-hr-zone").forEach(function(el) { el.textContent = "SIN FC"; el.className = "px-2 py-0.5 rounded-md bg-elevated text-[10px] font-bold text-slate-400"; });
      document.querySelectorAll("#workout-hr-status, #dash-hr-status").forEach(function(el) { el.textContent = "Banda desconectada"; });
      document.querySelectorAll("#workout-hr-icon, #dash-hr-icon").forEach(function(el) { el.style.color = "#64748b"; el.classList.remove("animate-pulse"); });
    }
  }, 400);

  setInterval(function() {
    document.querySelectorAll("button").forEach(function(b) {
      if (b.dataset.isWorkoutBle === "1" || b.id === "btn-workout-sim-hr") b.style.display = "none";
    });
  }, 400);

  function syncWorkoutHRCard() {
    var wBpm = document.getElementById("workout-hr-bpm");
    if (!wBpm) return;
    var wCard = wBpm.closest("div[class*='rounded-2xl'], div[class*='border']");
    if (!wCard) return;

    var maxHr = (window.hr && window.hr.maxHR) ? window.hr.maxHR : 175;
    var connected = !!(window.hr && window.hr.bleDevice && window.hr.bleDevice.gatt && window.hr.bleDevice.gatt.connected);
    var bpm = (connected && window.hr && window.hr.bpm > 0) ? window.hr.bpm : 0;

    // 1. Reemplazar el area inferior punteada por la barra Z1-Z5 identica a la Foto 2
    if (!document.getElementById("workout-zones-mirror")) {
      var dashedBox = wCard.querySelector("div:last-child");
      if (dashedBox && dashedBox !== wBpm.parentElement) {
        dashedBox.id = "workout-zones-mirror";
        dashedBox.style.cssText = "margin-top:10px;background:transparent;border:none;padding:0;";
        dashedBox.innerHTML =
          '<div style="display:flex;justify-content:space-between;font-size:10px;font-weight:800;color:#64748b;margin-bottom:4px">' +
            '<span>Z1</span><span>Z2</span><span>Z3</span><span>Z4</span><span style="color:#f43f5e">Z5</span>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;height:6px">' +
            '<div id="wz-1" style="background:rgba(56,189,248,0.2);border-radius:99px"></div>' +
            '<div id="wz-2" style="background:rgba(16,185,129,0.2);border-radius:99px"></div>' +
            '<div id="wz-3" style="background:rgba(250,204,21,0.2);border-radius:99px"></div>' +
            '<div id="wz-4" style="background:rgba(249,115,22,0.2);border-radius:99px"></div>' +
            '<div id="wz-5" style="background:rgba(244,63,94,0.2);border-radius:99px"></div>' +
          '</div>';
      }
    }

    // 2. Reemplazar "Alerta Z5" por "FC MÁX 175 lpm" identico a la Foto 2
    var rightSlot = wCard.querySelector("label, input[type='checkbox']")?.closest("div");
    if (rightSlot && !rightSlot.dataset.syncedMax) {
      rightSlot.dataset.syncedMax = "1";
      var badge = document.createElement("div"); badge.style.cssText = "text-align:right;margin-bottom:4px"; badge.innerHTML = '<span style="font-size:9px;font-weight:800;color:#64748b;display:block">FC MÁX</span><strong style="font-size:12px;color:#6ee7b7">' + maxHr + ' lpm</strong>'; rightSlot.insertBefore(badge, rightSlot.firstChild);
    }

    // 3. Iluminar la zona Z1-Z5 activa en tiempo real
    var pct = bpm > 0 ? (bpm / maxHr) : 0;
    var activeZ = pct >= 0.9 ? 5 : (pct >= 0.8 ? 4 : (pct >= 0.7 ? 3 : (pct >= 0.6 ? 2 : (bpm > 0 ? 1 : 0))));
    var colors = ["", "#38bdf8", "#10b981", "#facc15", "#f97316", "#f43f5e"];
    var dimColors = ["", "rgba(56,189,248,0.2)", "rgba(16,185,129,0.2)", "rgba(250,204,21,0.2)", "rgba(249,115,22,0.2)", "rgba(244,63,94,0.2)"];
    for (var z = 1; z <= 5; z++) {
      var bar = document.getElementById("wz-" + z);
      if (bar) bar.style.background = (z === activeZ) ? colors[z] : dimColors[z];
    }
  }

  setInterval(syncWorkoutHRCard, 400);

