window.addEventListener("load", function() {
  var sdkScript = document.createElement("script");
  sdkScript.src = "https://scdn.co";
  document.body.appendChild(sdkScript);

  window._spDeviceId = null;
  window._spPlayer = null;

  window.onSpotifyWebPlaybackSDKReady = function() {
    var token = localStorage.getItem("sp_access_token") || (window.spotify && window.spotify.token);
    if (!token) return;

    var player = new Spotify.Player({
      name: "Calistenia Pro (Xiaomi)",
      getOAuthToken: function(cb) {
        var t = localStorage.getItem("sp_access_token") || (window.spotify && window.spotify.token);
        cb(t);
      },
      volume: 0.85
    });

    player.addListener("ready", function(data) {
      window._spDeviceId = data.device_id;
      if (window.spotify) window.spotify.deviceId = data.device_id;
      // Transferir automaticamente el audio a Calistenia Pro sin abrir la app Spotify
      fetch("https://spotify.com", {
        method: "PUT",
        headers: {
          "Authorization": "Bearer " + token,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ device_ids: [data.device_id], play: false })
      }).catch(function(){});
      if (window.showToast) showToast("Audio Spotify listo dentro de Calistenia Pro");
    });

    player.addListener("player_state_changed", function(st) {
      if (!st || !st.track_window || !st.track_window.current_track) return;
      var tr = st.track_window.current_track;
      var art = tr.artists.map(function(a) { return a.name; }).join(", ");
      var img = (tr.album && tr.album.images && tr.album.images[0]) ? tr.album.images[0].url : "";
      document.querySelectorAll("#sp-track-title, #mini-sp-title").forEach(function(el) { el.textContent = tr.name; });
      document.querySelectorAll("#sp-track-artist, #mini-sp-artist").forEach(function(el) { el.textContent = art; });
      if (img) document.querySelectorAll("#sp-album-art, #mini-sp-art").forEach(function(el) { el.src = img; });
      document.querySelectorAll("#sp-play-btn, #mini-sp-play").forEach(function(el) { el.textContent = st.paused ? "▶" : "⏸"; });
    });

    player.connect();
    window._spPlayer = player;
  };

  // Interceptar controles Play/Pause/Next/Prev para usar el reproductor interno si esta listo
  document.addEventListener("click", function(e) {
    if (!window._spPlayer) return;
    var btn = e.target.closest("#sp-play-btn, #mini-sp-play, #sp-next-btn, #mini-sp-next, #sp-prev-btn");
    if (!btn) return;
    if (btn.id === "sp-play-btn" || btn.id === "mini-sp-play") {
      e.stopImmediatePropagation();
      window._spPlayer.togglePlay();
    } else if (btn.id === "sp-next-btn" || btn.id === "mini-sp-next") {
      e.stopImmediatePropagation();
      window._spPlayer.nextTrack();
    } else if (btn.id === "sp-prev-btn") {
      e.stopImmediatePropagation();
      window._spPlayer.previousTrack();
    }
  }, true);
});
