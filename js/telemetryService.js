import { TELEMETRY_CONFIG, APP_VERSION } from './config.js';

const DEVICE_ID_KEY = "emlekezteto_device_id";

function getOrCreateDeviceId() {
  try {
    const urlId = new URLSearchParams(window.location.search).get("id");
    if (urlId && urlId.trim()) {
      localStorage.setItem(DEVICE_ID_KEY, urlId.trim());
      return urlId.trim();
    }
    let stored = localStorage.getItem(DEVICE_ID_KEY);
    if (!stored) {
      const rand = Math.random().toString(16).substring(2, 6).toUpperCase();
      stored = `ESZK-${rand}`;
      localStorage.setItem(DEVICE_ID_KEY, stored);
    }
    return stored;
  } catch {
    return "ESZK-ISMERETLEN";
  }
}

async function getBatteryInfo() {
  if (!("getBattery" in navigator)) {
    return { level: "N/A", charging: "N/A" };
  }
  try {
    const battery = await navigator.getBattery();
    return {
      level: `${Math.round(battery.level * 100)}%`,
      charging: battery.charging ? "Töltőn" : "Akkuról"
    };
  } catch {
    return { level: "N/A", charging: "N/A" };
  }
}

export class TelemetryService {
  constructor(getActiveStateId) {
    this.getActiveStateId = getActiveStateId;
    this.deviceId = getOrCreateDeviceId();
  }

  getDeviceId() {
    return this.deviceId;
  }

  setDeviceId(newId) {
    const clean = String(newId || "").trim();
    if (!clean) return;
    this.deviceId = clean;
    try {
      localStorage.setItem(DEVICE_ID_KEY, clean);
    } catch {}
  }

  async sendHeartbeat(isTest = false) {
    if (!TELEMETRY_CONFIG.endpointUrl) {
      return { ok: false, message: "Hiányzik az endpointUrl a config.js-ből!" };
    }
    if (!isTest && !TELEMETRY_CONFIG.enabled) {
      return { ok: false, message: "A telemetria ki van kapcsolva." };
    }
    if (!navigator.onLine) {
      return { ok: false, message: "Nincs internetkapcsolat." };
    }

    const battery = await getBatteryInfo();
    const payload = {
      secret: TELEMETRY_CONFIG.secretToken,
      timestamp: new Date().toLocaleString("hu-HU"),
      deviceId: this.deviceId,
      status: isTest ? "TESZT" : "ONLINE",
      batteryLevel: battery.level,
      charging: battery.charging,
      activeState: this.getActiveStateId() || "unknown",
      appVersion: APP_VERSION
    };

    try {
      await fetch(TELEMETRY_CONFIG.endpointUrl, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      return { ok: true, message: `Elküldve (${this.deviceId})! Nézd meg a Google Táblázatot.` };
    } catch (e) {
      return { ok: false, message: `Hálózati hiba: ${e.message}` };
    }
  }

  start() {
    if (!TELEMETRY_CONFIG.enabled || !TELEMETRY_CONFIG.endpointUrl) return;
    setTimeout(() => this.sendHeartbeat(false), 5000);
    setInterval(() => this.sendHeartbeat(false), TELEMETRY_CONFIG.intervalMs);
  }
}
