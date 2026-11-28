import { REFRESH_INTERVAL_MS, SCHEDULE_SYNC_INTERVAL_MS } from './config.js';
import { getTimeInfo } from './timeService.js';
import { ScheduleService } from './scheduleService.js';
import { getCurrentScheduleState, markWindowAsAcknowledged } from './scheduleEngine.js';
import { UIRenderer } from './uiRenderer.js';
import { initKioskGuard } from './kioskGuard.js';
import { createTestController } from './testMode.js';
import { TelemetryService } from './telemetryService.js';

let currentTimeInfo = null;
let currentScheduleState = null;

const scheduleService = new ScheduleService();

const telemetry = new TelemetryService(() =>
  currentScheduleState ? currentScheduleState.id : "init"
);

const testController = createTestController({
  onTimeChange: () => updateScreen(),
  onForceReloadSchedule: async () => {
    await scheduleService.syncFromServer();
    updateScreen();
  },
  getDeviceId: () => telemetry.getDeviceId(),
  setDeviceId: (id) => telemetry.setDeviceId(id),
  onSendTestLog: () => telemetry.sendHeartbeat(true)
});

const ui = new UIRenderer(() => {
  if (currentTimeInfo && currentScheduleState) {
    markWindowAsAcknowledged(currentTimeInfo.dateKey, currentScheduleState.id);
    updateScreen();
  }
});

function updateScreen() {
  const now = testController.isActive()
    ? testController.getSimulatedDate()
    : new Date();

  currentTimeInfo = getTimeInfo(now);
  currentScheduleState = getCurrentScheduleState(
    currentTimeInfo,
    scheduleService.getSchedule()
  );
  ui.render(currentTimeInfo, currentScheduleState);
}

async function syncSchedule() {
  const changed = await scheduleService.syncFromServer();
  if (changed) {
    updateScreen();
  }
}

function registerOfflineWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch((err) => {
      console.warn("Service Worker regisztráció sikertelen:", err);
    });
  }
}

function forceVisualRecovery() {
  ui.lastRenderKey = "";
  updateScreen();
  document.body.style.opacity = "0.999";
  requestAnimationFrame(() => {
    document.body.style.opacity = "";
  });
}

function init() {
  initKioskGuard();
  registerOfflineWorker();
  testController.init();
  updateScreen();

  syncSchedule();
  setInterval(updateScreen, REFRESH_INTERVAL_MS);
  setInterval(syncSchedule, SCHEDULE_SYNC_INTERVAL_MS);

  if (!testController.isActive()) {
    telemetry.start();
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      forceVisualRecovery();
    }
  });
  window.addEventListener("pageshow", forceVisualRecovery);
}

init();
