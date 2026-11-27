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

const testController = createTestController(
  () => updateScreen(),
  async () => {
    await scheduleService.syncFromServer();
    updateScreen();
  }
);

const ui = new UIRenderer(() => {
  if (currentTimeInfo && currentScheduleState) {
    markWindowAsAcknowledged(currentTimeInfo.dateKey, currentScheduleState.id);
    updateScreen();
  }
});

const telemetry = new TelemetryService(() =>
  currentScheduleState ? currentScheduleState.id : "init"
);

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

function init() {
  initKioskGuard();
  registerOfflineWorker();
  testController.init();
  updateScreen();

  // Induláskor csendben lekéri a friss schedule.json-t, majd rendszeresen ellenőrzi
  syncSchedule();
  setInterval(updateScreen, REFRESH_INTERVAL_MS);
  setInterval(syncSchedule, SCHEDULE_SYNC_INTERVAL_MS);

  // Ha nincs tesztmódban, elindítja a Google Táblázat állapot-naplózást
  if (!testController.isActive()) {
    telemetry.start();
  }
}

init();