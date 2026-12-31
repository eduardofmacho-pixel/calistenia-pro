window._gm = null;
window._g = { on: false, mode: "walk", sec: 0, km: 0, last: null, path: [], tid: null, wid: null };

window.openGpsMode = function(m) {
  var modes = {
    walk: { t: "🚶 CAMINATA GPS", s: "Paso aeróbico · Quema constante", c: "#10b981", bg: "rgba(16,185,129,0.2)", k: 0.72, met: 4.0, bk: false },
    jog:  { t: "🏃‍♂️ TROTE GPS", s: "Resistencia cardiovascular · Ritmo medio", c: "#38bdf8", bg: "rgba(56,189,248,0.2)", k: 0.90, met: 6.8, bk: false },
    run:  { t: "⚡ CARRERA GPS", s: "Alta intensidad · Potencia y velocidad", c: "#f97316", bg: "rgba(249,115,22,0.2)", k: 1.05, met: 9.5, bk: false },
    bike: { t: "🚴 CICLISMO GPS", s: "Velocidad media · Ruta en bicicleta", c: "#a855f7", bg: "rgba(168,85,247,0.2)", k: 0.48, met: 7.5, bk: true }
  };
  var cfg = modes[m] || modes.walk;
  window._gm = cfg;
  window._g = { on: false, mode: m, sec: 0, km: 0, last: null, path: [], tid: null, wid: null };

  var p = document.getElementById("gps-player");
  if (!p) return;
  p.style.display = "flex";

  var bd = document.getElementById("gps-mode-badge");
  bd.textContent = cfg.t; bd.style.color = cfg.c; bd.style.background = cfg.bg;
  document.getElementById("gps-mode-sub").textContent = cfg.s;

  var bt = document.getElementById("btn-gps-toggle");
  bt.style.background = cfg.c; bt.style.color = cfg.bk ? "#fff" : "#000"; bt.textContent = "INICIAR RUTA";

  document.getElementById("gps-primary-metric-lbl").textContent = cfg.bk ? "VEL. MEDIA" : "RITMO";
  document.getElementById("gps-primary-metric-unit").textContent = cfg.bk ? " km/h" : " /km";
  document.getElementById("gps-dist-val").textContent = "0.00";
  document.getElementById("gps-time-val").textContent = "00:00";
  document.getElementById("gps-pace-val").textContent = cfg.bk ? "0.0" : "--:--";
  document.getElementById("gps-kcal-val").textContent = "0";
  document.getElementById("gps-speed-val").textContent = "0.0";

  if (!window._lmap && window.L) {
    window._lmap = L.map("gps-map", { zoomControl: false }).setView([10.056, -84.433], 16);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19 }).addTo(window._lmap);
    window._lline = L.polyline([], { color: cfg.c, weight: 5 }).addTo(window._lmap);
    window._lpin = L.circleMarker([10.056, -84.433], { radius: 8, color: "#fff", fillColor: cfg.c, fillOpacity: 1 }).addTo(window._lmap);
  } else if (window._lline && window._lpin) {
    window._lline.setStyle({ color: cfg.c }); window._lline.setLatLngs([]);
    window._lpin.setStyle({ fillColor: cfg.c });
  }
  setTimeout(function() { if (window._lmap) window._lmap.invalidateSize(); }, 150);

  if (navigator.geolocation) {
    document.getElementById("gps-signal-badge").textContent = "Buscando GPS...";
    if (window._previewWid) navigator.geolocation.clearWatch(window._previewWid);
    window._previewWid = navigator.geolocation.watchPosition(function(pos) {
      var ll = [pos.coords.latitude, pos.coords.longitude];
      document.getElementById("gps-signal-badge").textContent = "GPS ±" + Math.round(pos.coords.accuracy) + "m";
      if (window._lpin) window._lpin.setLatLng(ll);
      if (window._lmap) window._lmap.setView(ll, 17);
    }, function(err) {
      document.getElementById("gps-signal-badge").textContent = "Permiso GPS req.";
      if (window.showToast) showToast("Activa Ubicación en Chrome/Ajustes");
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 });
  }
};

document.addEventListener("click", function(e) {
  var id = e.target.id;
  if (id === "btn-close-gps") {
    if (window._previewWid) { navigator.geolocation.clearWatch(window._previewWid); window._previewWid = null; }
    clearInterval(window._g.tid);
    if (window._g.wid) navigator.geolocation.clearWatch(window._g.wid);
    document.getElementById("gps-player").style.display = "none";
  }
  if (id === "btn-gps-toggle") {
    if (window._previewWid) { navigator.geolocation.clearWatch(window._previewWid); window._previewWid = null; }
    var g = window._g, cfg = window._gm, bt = e.target;
    if (g.on) {
      g.on = false; clearInterval(g.tid);
      if (g.wid) navigator.geolocation.clearWatch(g.wid);
      bt.textContent = "REANUDAR"; return;
    }
    g.on = true; bt.textContent = "PAUSAR";
    g.tid = setInterval(function() {
      g.sec++;
      var mm = String(Math.floor(g.sec / 60)).padStart(2, "0");
      var ss = String(g.sec % 60).padStart(2, "0");
      document.getElementById("gps-time-val").textContent = mm + ":" + ss;
      var w = window.getCurrentWeight ? window.getCurrentWeight() : 75;
      document.getElementById("gps-kcal-val").textContent = Math.round(Math.max(g.km * w * cfg.k, cfg.met * w * (g.sec / 3600)));
      if (cfg.bk) {
        document.getElementById("gps-pace-val").textContent = (g.sec > 0 ? (g.km / (g.sec / 3600)) : 0).toFixed(1);
      } else if (g.km >= 0.02) {
        var sp = g.sec / g.km;
        document.getElementById("gps-pace-val").textContent = Math.floor(sp / 60) + ":" + String(Math.round(sp % 60)).padStart(2, "0");
      }
    }, 1000);
    if (navigator.geolocation) {
      g.wid = navigator.geolocation.watchPosition(function(pos) {
        var la = pos.coords.latitude, lo = pos.coords.longitude, ac = pos.coords.accuracy;
        document.getElementById("gps-signal-badge").textContent = "GPS ±" + Math.round(ac) + "m";
        if (ac > 50) return;
        var ll = [la, lo];
        if (g.last) {
          var R = 6371, dA = (la - g.last[0]) * Math.PI / 180, dO = (lo - g.last[1]) * Math.PI / 180;
          var x = Math.sin(dA/2)*Math.sin(dA/2) + Math.cos(g.last[0]*Math.PI/180)*Math.cos(la*Math.PI/180)*Math.sin(dO/2)*Math.sin(dO/2);
          var d = R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
          if (d >= 0.004 && d < 0.25) {
            g.km += d;
            document.getElementById("gps-dist-val").textContent = g.km.toFixed(2);
            document.getElementById("gps-speed-val").textContent = (pos.coords.speed > 0 ? pos.coords.speed * 3.6 : d * 1800).toFixed(1);
            g.path.push(ll);
            if (window._lline) window._lline.setLatLngs(g.path);
          }
        } else { g.path.push(ll); }
        g.last = ll;
        if (window._lpin) window._lpin.setLatLng(ll);
        if (window._lmap) window._lmap.panTo(ll);
      }, null, { enableHighAccuracy: true, maximumAge: 0 });
    }
  }
  if (id === "btn-gps-finish") {
    var g = window._g, cfg = window._gm;
    clearInterval(g.tid);
    if (g.wid) navigator.geolocation.clearWatch(g.wid);
    var kc = Number(document.getElementById("gps-kcal-val").textContent) || 10;
    if (window.state) {
      window.state.workouts.unshift({
        date: window.getTodayISO(), title: cfg.t + " · " + g.km.toFixed(2) + " km",
        durationSec: Math.max(15, g.sec), calories: kc, avgHR: null, maxHR: null,
        hrSource: "GPS", distanceKm: Number(g.km.toFixed(2)), gpsPath: g.path, routeColor: cfg.c
      });
      window.saveState(); window.renderTrain();
    }
    document.getElementById("gps-player").style.display = "none";
    if (window.showToast) window.showToast("Guardado: " + g.km.toFixed(2) + " km");
  }
});
