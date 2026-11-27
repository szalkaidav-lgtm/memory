import { TELEMETRY_CONFIG, APP_VERSION } from './config.js';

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
  }

  async sendHeartbeat() {
    if (!TELEMETRY_CONFIG.enabled || !TELEMETRY_CONFIG.endpointUrl) return;
    if (!navigator.onLine) return;

    const battery = await getBatteryInfo();
    const payload = {
      secret: TELEMETRY_CONFIG.secretToken,
      timestamp: new Date().toLocaleString("hu-HU"),
      status: "ONLINE",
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
    } catch (e) {
      console.warn("Állapotjelzés sikertelen:", e);
    }
  }

  start() {
    if (!TELEMETRY_CONFIG.enabled || !TELEMETRY_CONFIG.endpointUrl) return;
    setTimeout(() => this.sendHeartbeat(), 5000);
    setInterval(() => this.sendHeartbeat(), TELEMETRY_CONFIG.intervalMs);
  }
}