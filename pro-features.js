window.addEventListener("load", function() {
  var hMap = null, selWk = null;

  function ensureModal() {
    if (document.getElementById("strava-hist-modal")) return;
    var m = document.createElement("div");
    m.id = "strava-hist-modal";
    m.style.cssText = "display:none;position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.88);align-items:center;justify-content:center;padding:14px;";
    m.innerHTML = '<div style="width:100%;max-width:400px;background:#141b23;border:1px solid #24303e;border-radius:20px;padding:14px;display:flex;flex-direction:column;gap:10px"><div style="display:flex;justify-content:space-between;align-items:center"><h3 id="shm-title" style="color:#fff;font-size:13px;font-weight:900">Ruta</h3><button id="shm-close" type="button" style="background:#1b2530;color:#94a3b8;border:none;border-radius:8px;width:28px;height:28px;font-weight:900">✕</button></div><div id="shm-map" style="width:100%;height:190px;border-radius:14px;background:#0b0f14"></div><div id="shm-stats" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;background:#0b0f14;border-radius:12px;padding:8px;font-size:11px"></div><div id="shm-elev-box" style="background:#0b0f14;border-radius:12px;padding:8px"><span style="font-size:9px;color:#94a3b8;font-weight:800;display:block;margin-bottom:4px">⛰️ PERFIL DE ELEVACIÓN</span><div id="shm-elev-bars" style="display:flex;align-items:flex-end;gap:2px;height:38px"></div></div><button id="shm-gpx" type="button" style="height:40px;border-radius:12px;background:rgba(249,115,22,0.2);border:1px solid rgba(249,115,22,0.45);color:#fdba74;font-weight:900;font-size:11px;text-transform:uppercase">📥 Descargar .GPX (Strava)</button></div>';
    document.body.appendChild(m);
  }

  function rw() {
    ensureModal();
    var h = document.getElementById("history-sessions-list");
    if (!h || !window.state || !Array.isArray(window.state.workouts)) return;
    var n = new Date(), s7 = new Date(n.getFullYear(), n.getMonth(), n.getDate() - 6).toISOString().slice(0, 10);
    var wl = window.state.workouts.filter(function(w) { return (w.date || "") >= s7; });
    var tk = 0, tc = 0, cs = 0, gs = 0;
    wl.forEach(function(w) {
      tc += Number(w.calories || 0);
      if (Number(w.distanceKm || 0) > 0 || (w.title && w.title.indexOf("GPS") !== -1)) { tk += Number(w.distanceKm || 0); gs++; }
      else cs++;
    });
    var maxKm = 0;
    window.state.workouts.forEach(function(w) { if (Number(w.distanceKm || 0) > maxKm) maxKm = Number(w.distanceKm || 0); });
    var c = document.getElementById("pro-weekly-card");
    if (!c) {
      c = document.createElement("div");
      c.id = "pro-weekly-card";
      c.style.cssText = "background:#141b23;border:1px solid #24303e;border-radius:16px;padding:12px;margin-bottom:12px;";
      h.parentNode.insertBefore(c, h);
    }
    c.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span style="font-size:11px;font-weight:900;color:#6ee7b7;text-transform:uppercase">📊 Resumen 7 Días · 🏅 Récord: ' + maxKm.toFixed(2) + ' km</span><div style="display:flex;gap:4px"><button id="btn-edit-profile" type="button" onclick="window.openProfileModal(true)" style="background:#1b2530;border:1px solid #334155;color:#6ee7b7;border-radius:8px;padding:3px 8px;font-size:10px;font-weight:700">⚙️ Perfil</button><button id="btn-quick-backup" type="button" style="background:#1b2530;border:1px solid #334155;color:#cbd5e1;border-radius:8px;padding:3px 8px;font-size:10px;font-weight:700">💾 Respaldo</button></div></div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center"><div style="background:#0b0f14;border-radius:10px;padding:6px"><span style="font-size:9px;color:#94a3b8;display:block">DISTANCIA GPS</span><strong style="font-size:13px;color:#38bdf8">' + tk.toFixed(2) + ' km</strong></div><div style="background:#0b0f14;border-radius:10px;padding:6px"><span style="font-size:9px;color:#94a3b8;display:block">SESIONES</span><strong style="font-size:13px;color:#fff">' + cs + ' Cal / ' + gs + ' GPS</strong></div><div style="background:#0b0f14;border-radius:10px;padding:6px"><span style="font-size:9px;color:#94a3b8;display:block">CALORÍAS 7D</span><strong style="font-size:13px;color:#fcd34d">' + Math.round(tc) + ' kcal</strong></div></div>';
  }

  setTimeout(rw, 400);
  var or = window.renderTrain;
  if (typeof or === "function") {
    window.renderTrain = function() { or.apply(this, arguments); rw(); };
  }

  // Modal Perfil / Bienvenida con Estatura + IMC sugerido
  window.openProfileModal = function(force) { if (!force && localStorage.getItem("calistenia_onboarded_v1") === "1") return; if (document.getElementById("welcome-onboarding-modal")) return;
    var curW = (window.state && window.state.weights && window.state.weights.length) ? window.state.weights[0].weight : 80;
    var goalW = (window.state && window.state.goalWeight) ? window.state.goalWeight : 75;
    var curH = (window.state && window.state.heightCm) ? window.state.heightCm : 172;

    var ov = document.createElement("div");
    ov.id = "welcome-onboarding-modal";
    ov.style.cssText = "position:fixed;inset:0;z-index:10000;background:rgba(11,15,20,0.96);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:16px;";
    ov.innerHTML =
      '<div style="width:100%;max-width:390px;background:#141b23;border:1px solid #10b981;border-radius:24px;padding:20px;box-shadow:0 24px 48px rgba(0,0,0,0.75)">' +
        '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">' +
          '<div style="width:42px;height:42px;border-radius:14px;background:rgba(16,185,129,0.18);border:1px solid rgba(16,185,129,0.4);display:flex;align-items:center;justify-content:center;font-size:20px">⚡</div>' +
          '<div><h2 style="color:#fff;font-size:18px;font-weight:900;line-height:1.1">Bienvenido a Calistenia Pro</h2><span style="font-size:11px;color:#6ee7b7;font-weight:700">Configura tu perfil inicial</span></div>' +
        '</div>' +
        '<div style="background:#0b0f14;border:1px solid #24303e;border-radius:14px;padding:10px 12px;margin-bottom:12px">' +
          '<p style="color:#6ee7b7;font-size:10px;font-weight:900;margin-bottom:3px">🔒 100% PRIVADO Y LOCAL EN TU TELÉFONO</p>' +
          '<p style="color:#94a3b8;font-size:11px;line-height:1.4">Tus entrenamientos, rutas GPS, ritmo cardíaco y peso se guardan <strong>exclusivamente en este dispositivo</strong>.</p>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px">' +
          '<div><label style="font-size:9px;color:#94a3b8;font-weight:800;display:block;margin-bottom:4px">ESTATURA (CM)</label><input id="ob-cur-h" type="number" value="' + curH + '" style="width:100%;height:40px;border-radius:10px;background:#0b0f14;border:1px solid #334155;color:#38bdf8;font-weight:900;text-align:center;font-size:15px"></div>' +
          '<div><label style="font-size:9px;color:#94a3b8;font-weight:800;display:block;margin-bottom:4px">PESO ACTUAL</label><input id="ob-cur-w" type="number" step="0.1" value="' + curW + '" style="width:100%;height:40px;border-radius:10px;background:#0b0f14;border:1px solid #334155;color:#fff;font-weight:900;text-align:center;font-size:15px"></div>' +
          '<div><label style="font-size:9px;color:#94a3b8;font-weight:800;display:block;margin-bottom:4px">PESO META</label><input id="ob-goal-w" type="number" step="0.1" value="' + goalW + '" style="width:100%;height:40px;border-radius:10px;background:#0b0f14;border:1px solid #334155;color:#6ee7b7;font-weight:900;text-align:center;font-size:15px"></div>' +
        '</div>' +
        '<div id="ob-imc-box" style="background:#0b0f14;border:1px solid #1e293b;border-radius:14px;padding:10px 12px;margin-bottom:14px;font-size:11px"></div>' +
        '<button id="btn-finish-onboarding" type="button" style="width:100%;height:46px;border-radius:14px;background:#10b981;color:#000;border:none;font-weight:900;font-size:13px;letter-spacing:0.5px;cursor:pointer">ENTENDIDO, COMENZAR 🚀</button>' +
      '</div>';
    document.body.appendChild(ov);

    function updateObImc() {
      var hCm = parseFloat(document.getElementById("ob-cur-h").value) || 0;
      var wKg = parseFloat(document.getElementById("ob-cur-w").value) || 0;
      var gKg = parseFloat(document.getElementById("ob-goal-w").value) || 0;
      var box = document.getElementById("ob-imc-box");
      if (!box) return;
      if (hCm < 100 || hCm > 250 || wKg < 30) {
        box.innerHTML = '<span style="color:#94a3b8">Ingresa tu estatura y peso para calcular tu IMC.</span>';
        return;
      }
      var hM = hCm / 100;
      var imcCur = wKg / (hM * hM);
      var imcGoal = gKg > 0 ? (gKg / (hM * hM)) : imcCur;
      var minH = (18.5 * hM * hM).toFixed(1), maxH = (24.9 * hM * hM).toFixed(1), midH = (22.0 * hM * hM).toFixed(1);
      var cat = imcCur < 18.5 ? "Bajo peso" : (imcCur < 25 ? "Saludable" : (imcCur < 30 ? "Sobrepeso" : "Obesidad"));
      var col = imcCur < 18.5 ? "#38bdf8" : (imcCur < 25 ? "#10b981" : (imcCur < 30 ? "#fbbf24" : "#fb7185"));
      box.innerHTML =
        '<div style="display:flex;justify-content:space-between;margin-bottom:6px"><span>IMC Actual: <strong style="color:' + col + '">' + imcCur.toFixed(1) + ' (' + cat + ')</strong></span><span>IMC Meta: <strong style="color:#6ee7b7">' + imcGoal.toFixed(1) + '</strong></span></div>' +
        '<div style="color:#94a3b8;font-size:10px;border-top:1px solid #1e293b;padding-top:6px">💡 Rango saludable (IMC 18.5–24.9): <strong style="color:#fff">' + minH + ' – ' + maxH + ' kg</strong> (Ref. IMC 22: <strong style="color:#6ee7b7">' + midH + ' kg</strong>)</div>';
    }
    ["ob-cur-h", "ob-cur-w", "ob-goal-w"].forEach(function(id) { document.getElementById(id)?.addEventListener("input", updateObImc); });
    updateObImc();
  }
});

document.addEventListener("click", function(e) {
  if (e.target && e.target.closest("#btn-finish-onboarding")) {
    var ch = parseFloat(document.getElementById("ob-cur-h")?.value);
    var cw = parseFloat(document.getElementById("ob-cur-w")?.value);

    var gw = parseFloat(document.getElementById("ob-goal-w")?.value);
    if (window.state) {
      if (ch >= 100 && ch <= 250) window.state.heightCm = ch;
      if (gw > 30 && gw < 250) window.state.goalWeight = gw;
      if (cw > 30 && cw < 250 && Array.isArray(window.state.weights)) {
        var today = window.getTodayISO ? window.getTodayISO() : new Date().toISOString().slice(0, 10);
        if (window.state.weights.length === 0) window.state.weights.push({ date: today, weight: cw });
        else window.state.weights[0].weight = cw;
      }
      if (typeof window.saveState === "function") window.saveState();
      if (typeof window.renderAll === "function") window.renderAll();
    }
    localStorage.setItem("calistenia_onboarded_v1", "1");
    document.getElementById("welcome-onboarding-modal")?.remove();
    if (window.showToast) showToast("¡Perfil y meta guardados!");
  }
  if (e.target && e.target.id === "btn-quick-backup") {
    var b = new Blob([JSON.stringify(window.state || {}, null, 2)], { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = "respaldo-calistenia-" + (window.getTodayISO ? window.getTodayISO() : "backup") + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    if (window.showToast) showToast("Copia de seguridad descargada");
  }
});


window.addEventListener("load", function() {
  function attachTopPerfilBtn() {
    if (document.getElementById("btn-home-perfil")) return;
    var els = document.querySelectorAll("p, div, span");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.children.length <= 2 && el.textContent && el.textContent.indexOf("Meta") !== -1 && el.textContent.indexOf("kg") !== -1 && el.textContent.length < 40) {
        var b = document.createElement("button");
        b.id = "btn-home-perfil";
        b.type = "button";
        b.textContent = "⚙️ Perfil";
        b.style.cssText = "margin-left:8px;padding:3px 9px;border-radius:999px;background:#1b2530;border:1px solid #10b981;color:#6ee7b7;font-size:11px;font-weight:800;cursor:pointer;vertical-align:middle;";
        b.onclick = function() { if (window.openProfileModal) window.openProfileModal(true); };
        el.appendChild(b);
        break;
      }
    }
  }
  setTimeout(attachTopPerfilBtn, 300);
  var origRA = window.renderAll;
  if (typeof origRA === "function") {
    window.renderAll = function() { origRA.apply(this, arguments); attachTopPerfilBtn(); };
  }
});

window.addEventListener("load", function() {
  function injectGoalProgressBar() {
    var pBtn = document.getElementById("btn-home-perfil");
    if (!pBtn || document.getElementById("pro-goal-bar-wrap")) return;
    var parentCard = pBtn.closest("div");
    if (!parentCard) return;

    var curW = (window.state && window.state.weights && window.state.weights.length) ? Number(window.state.weights[0].weight) : 83;
    var startW = (window.state && window.state.weights && window.state.weights.length) ? Number(window.state.weights[window.state.weights.length - 1].weight) : Math.max(curW, 85);
    var goalW = (window.state && window.state.goalWeight) ? Number(window.state.goalWeight) : 75;

    var totalDiff = Math.abs(startW - goalW);
    var doneDiff = Math.abs(startW - curW);
    var pct = totalDiff > 0 ? Math.min(100, Math.max(8, Math.round((doneDiff / totalDiff) * 100))) : 100;

    var wrap = document.createElement("div");
    wrap.id = "pro-goal-bar-wrap";
    wrap.innerHTML = '<div id="pro-goal-bar-fill" style="width:' + pct + '%"></div>';
    parentCard.appendChild(wrap);
  }
  setTimeout(injectGoalProgressBar, 350);
  var origRender = window.renderAll;
  if (typeof origRender === "function") {
    window.renderAll = function() {
      origRender.apply(this, arguments);
      document.getElementById("pro-goal-bar-wrap")?.remove();
      injectGoalProgressBar();
    };
  }
});
window.addEventListener("load", function() {
  function transformToDynamicDashboard() {
    if (document.getElementById("pro-dynamic-applied")) return;
    var marker = document.createElement("div");
    marker.id = "pro-dynamic-applied";
    marker.style.display = "none";
    document.body.appendChild(marker);

    // 1. Limpiar encabezado superior dejando solo Logo, Racha y boton Actualizar
    var header = document.querySelector("header");
    if (header) {
      header.querySelectorAll("button, span, div").forEach(function(el) {
        var t = (el.textContent || "").trim();
        if (t === "Banda" || t === "Spotify" || t === "Banda_Ocultar") {
          el.style.display = "none";
        }
      });
    }

    // 2. Arreglar bloque de Peso + Meta con Anillo Circular Animado y boton Perfil alineado
    var oldBar = document.getElementById("pro-goal-bar-wrap");
    if (oldBar) oldBar.remove();
    var pBtn = document.getElementById("btn-home-perfil");
    if (pBtn && pBtn.parentElement) {
      var row = pBtn.parentElement;
      row.style.display = "flex";
      row.style.alignItems = "center";
      row.style.justifyContent = "space-between";
      row.style.gap = "10px";
      row.style.marginTop = "4px";
      pBtn.style.marginLeft = "auto";
      pBtn.style.padding = "6px 12px";
      pBtn.style.background = "rgba(16,185,129,0.15)";
      pBtn.textContent = "⚙️ Perfil / IMC";
    }

    // 3. Convertir las cajas grandes de Banda Cardiaca y Spotify en Pildoras Interactivas Colapsables
    var cards = Array.from(document.querySelectorAll("main section, main > div > div"));
    var hrCard = null, spCard = null;
    cards.forEach(function(c) {
      var txt = (c.textContent || "");
      if (!hrCard && txt.indexOf("Banda desconectada") !== -1 && c.offsetHeight > 100 && c.offsetHeight < 320) hrCard = c;
      if (!spCard && txt.indexOf("Conectar Spotify") !== -1 && c.offsetHeight > 60 && c.offsetHeight < 220) spCard = c;
    });

    if (hrCard && spCard && !document.getElementById("pro-quick-pills")) {
      var pills = document.createElement("div");
      pills.id = "pro-quick-pills";
      pills.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;";
      pills.innerHTML =
        '<button id="pill-toggle-hr" type="button" style="height:44px;border-radius:16px;background:rgba(20,27,35,0.9);border:1px solid rgba(251,113,133,0.35);color:#fda4af;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;gap:6px">❤️ Banda BLE ▾</button>' +
        '<button id="pill-toggle-sp" type="button" style="height:44px;border-radius:16px;background:rgba(20,27,35,0.9);border:1px solid rgba(16,185,129,0.35);color:#6ee7b7;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;gap:6px">🎵 Spotify ▾</button>';

      hrCard.parentNode.insertBefore(pills, hrCard);
      hrCard.style.display = "none";
      spCard.style.display = "none";

      document.getElementById("pill-toggle-hr").addEventListener("click", function() {
        var open = hrCard.style.display !== "none";
        hrCard.style.display = open ? "none" : "block";
        spCard.style.display = "none";
      });
      document.getElementById("pill-toggle-sp").addEventListener("click", function() {
        var open = spCard.style.display !== "none";
        spCard.style.display = open ? "none" : "block";
        hrCard.style.display = "none";
      });
    }
  }

  setTimeout(transformToDynamicDashboard, 420);
});

window.addEventListener("load", function() {
  setTimeout(function() {
    if (document.getElementById("pro-minimal-pills")) return;
    var btnConn = document.getElementById("btn-ble-connect-real");
    var hrCard = btnConn ? btnConn.closest("section, div[class*='rounded']") : null;
    if (hrCard && hrCard.parentElement && hrCard.parentElement.tagName !== "MAIN") hrCard = hrCard.parentElement;

    var spCard = null;
    document.querySelectorAll("main section, main > div > div").forEach(function(el) {
      if (!spCard && (el.textContent || "").indexOf("Conectar Spotify") !== -1 && el.offsetHeight < 220) spCard = el;
    });

    if (hrCard && spCard) {
      var bar = document.createElement("div");
      bar.id = "pro-minimal-pills";
      bar.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;";
      bar.innerHTML =
        '<button id="pill-hr-min" type="button" style="height:42px;border-radius:16px;background:rgba(255,255,255,0.035);border:1px solid rgba(255,255,255,0.06);color:#fda4af;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px">❤️ Banda BLE ▾</button>' +
        '<button id="pill-sp-min" type="button" style="height:42px;border-radius:16px;background:rgba(255,255,255,0.035);border:1px solid rgba(255,255,255,0.06);color:#6ee7b7;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px">🎵 Spotify ▾</button>';

      hrCard.parentNode.insertBefore(bar, hrCard);
      hrCard.style.display = "none";
      spCard.style.display = "none";

      document.getElementById("pill-hr-min").onclick = function() {
        var isOpen = hrCard.style.display !== "none";
        hrCard.style.display = isOpen ? "none" : "block";
        spCard.style.display = "none";
      };
      document.getElementById("pill-sp-min").onclick = function() {
        var isOpen = spCard.style.display !== "none";
        spCard.style.display = isOpen ? "none" : "block";
        hrCard.style.display = "none";
      };
    }
  }, 450);
});

window.addEventListener("load", function() {
  setTimeout(function() {
    if (document.getElementById("pro-hero-menu-applied")) return;
    var gpsGrid = document.getElementById("gps-modes-grid");
    var trainCard = gpsGrid ? gpsGrid.closest("section, div[class*='rounded']") : null;
    if (trainCard && trainCard.parentElement && trainCard.parentElement.tagName !== "MAIN" && trainCard.parentElement.children.length === 1) {
      trainCard = trainCard.parentElement;
    }
    var mainEl = document.querySelector("main");
    var container = trainCard ? trainCard.parentElement : null;

    if (trainCard && container && container.firstElementChild !== trainCard) {
      var flag = document.createElement("div");
      flag.id = "pro-hero-menu-applied";
      flag.style.display = "none";
      document.body.appendChild(flag);

      // 1. Mover la tarjeta de los 5 deportes arriba del todo como Menu Principal
      container.insertBefore(trainCard, container.firstElementChild);

      // 2. Darle formato de Menu Principal Deportivo de 4 columnas abajo para GPS
      if (gpsGrid) {
        gpsGrid.style.cssText = "display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px;";
        var labels = [
          { ico: "🚶", txt: "Caminar" },
          { ico: "🏃‍♂️", txt: "Trotar" },
          { ico: "⚡", txt: "Correr" },
          { ico: "🚴", txt: "Ciclismo" }
        ];
        Array.from(gpsGrid.querySelectorAll("button")).forEach(function(b, idx) {
          var item = labels[idx] || { ico: "📍", txt: b.textContent };
          b.style.cssText = "height:64px;border-radius:16px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.07);color:#f1f5f9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:4px;cursor:pointer;";
          b.innerHTML = '<span style="font-size:20px;line-height:1">' + item.ico + '</span><span style="font-size:10px;font-weight:800;letter-spacing:0.3px">' + item.txt + '</span>';
        });
      }
    }
  }, 480);
});


window.addEventListener("load", function() {
  window.APP_VERSION = "v1.0";
  setTimeout(function() {
    if (document.getElementById("app-ver-tag")) return;
    document.querySelectorAll("p, span").forEach(function(el) {
      if (el.children.length === 0 && (el.textContent || "").trim() === "Control de Peso") {
        el.innerHTML = 'Control de Peso · <strong id="app-ver-tag" style="color:#6ee7b7;font-weight:800">' + window.APP_VERSION + '</strong>';
      }
    });
  }, 250);
});
