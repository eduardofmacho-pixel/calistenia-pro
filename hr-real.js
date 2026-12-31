window.addEventListener("load", function() {
  if (window.hr && window.hr.simInterval) {
    clearInterval(window.hr.simInterval);
    window.hr.simInterval = null;
  }

  window.toggleSimulateHR = async function() {
    if (window.hr && window.hr.simInterval) {
      clearInterval(window.hr.simInterval);
      window.hr.simInterval = null;
    }

    // Si ya hay una banda conectada, mostrar su estado real en vivo
    if (window.hr && window.hr.bleDevice && window.hr.bleDevice.gatt && window.hr.bleDevice.gatt.connected) {
      if (window.showToast) showToast("Banda conectada en vivo: " + (window.hr.bpm || "--") + " bpm");
      return;
    }

    // Si no hay banda conectada, abrir buscador Bluetooth BLE real (cero simulacion)
    if (!navigator.bluetooth) {
      if (window.showToast) showToast("Tu navegador no soporta Bluetooth BLE");
      return;
    }

    try {
      if (window.showToast) showToast("Buscando banda cardíaca Bluetooth...");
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

      char.addEventListener("characteristicvaluechanged", function(e) {
        const val = e.target.value;
        const flags = val.getUint8(0);
        const bpm = (flags & 1) ? val.getUint16(1, true) : val.getUint8(1);
        window.hr.bpm = bpm;
        window.hr.source = "BLE Real";
        if (typeof window.updateHRUI === "function") window.updateHRUI();
        document.querySelectorAll("#gps-hr-live").forEach(el => el.textContent = bpm);
      });

      device.addEventListener("gattserverdisconnected", function() {
        window.hr.bpm = 0;
        if (typeof window.updateHRUI === "function") window.updateHRUI();
        if (window.showToast) showToast("Banda cardíaca desconectada");
      });

      if (typeof window.updateHRUI === "function") window.updateHRUI();
      if (window.showToast) showToast("Banda vinculada: " + (device.name || "Sensor FC"));
    } catch (err) {
      if (window.hr) { window.hr.bpm = 0; }
      if (typeof window.updateHRUI === "function") window.updateHRUI();
      if (window.showToast) showToast("No se vinculó ninguna banda");
    }
  };
});
