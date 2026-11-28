import { ENABLE_ACK_BUTTON } from './config.js';

function parseTimeToMinutes(timeValue) {
  if (typeof timeValue === "number") return Math.round(timeValue * 60);
  const [hStr, mStr = "0"] = String(timeValue).split(":");
  return Number(hStr) * 60 + Number(mStr);
}

function isTimeInWindow(totalMinutes, startStr, endStr) {
  const startMin = parseTimeToMinutes(startStr);
  const endMin = parseTimeToMinutes(endStr);
  if (startMin < endMin) {
    return totalMinutes >= startMin && totalMinutes < endMin;
  }
  return totalMinutes >= startMin || totalMinutes < endMin;
}

function getAckStorageKey(dateKey, windowId) {
  return `med_ack_${dateKey}_${windowId}`;
}

export function markWindowAsAcknowledged(dateKey, windowId) {
  try {
    localStorage.setItem(getAckStorageKey(dateKey, windowId), "true");
  } catch (e) {
    console.warn("Nem menthető a nyugtázás:", e);
  }
}

function isWindowAcknowledged(dateKey, windowId, ackEnabled) {
  if (!ackEnabled) return false;
  try {
    return localStorage.getItem(getAckStorageKey(dateKey, windowId)) === "true";
  } catch {
    return false;
  }
}

export function getCurrentScheduleState(timeInfo, scheduleData) {
  const days = scheduleData.days || {};
  const dayWindows = days[timeInfo.dayKey] || days.hetfo || days.alap || [];

  const match = dayWindows.find(win =>
    isTimeInWindow(timeInfo.totalMinutes, win.start, win.end)
  );

  // Ha a schedule.json-ban be van állítva, az dönt; különben a config.js
  const ackEnabled = scheduleData.enableAckButton !== undefined
    ? Boolean(scheduleData.enableAckButton)
    : ENABLE_ACK_BUTTON;

  const ackOv = scheduleData.ackOverride || {};

  // 1. Naptári teljes napos szüneteltetés (kivéve éjszaka)
  const isDisabledToday = Array.isArray(scheduleData.disabledDates) &&
    scheduleData.disabledDates.includes(timeInfo.dateKey);

  if (isDisabledToday && (!match || match.theme !== "theme-night")) {
    const ov = scheduleData.disabledOverride || {};
    return {
      id: "disabled_day",
      theme: ov.theme || "theme-wait",
      icon: ov.icon || "clock",
      headline: ov.headline || "MINDEN RENDBEN VAN",
      subtext: ov.subtext || "Ma pihenőnap van.",
      showAckButton: false
    };
  }

  if (!match) {
    return {
      id: "fallback",
      theme: "theme-wait",
      icon: "clock",
      headline: "MOST NINCS GYÓGYSZER",
      subtext: "Minden rendben van.",
      showAckButton: false
    };
  }

  // 2. "Klub zárva" naptári kivétel
  const isClubClosedToday = Array.isArray(scheduleData.clubClosedDates) &&
    scheduleData.clubClosedDates.includes(timeInfo.dateKey);

  if (isClubClosedToday && (match.isClubWindow || match.theme === "theme-club")) {
    const ov = scheduleData.clubClosedOverride || {};
    return {
      id: "club_closed_today",
      theme: ov.theme || "theme-wait",
      icon: ov.icon || "house",
      headline: ov.headline || "MA NINCS KLUB",
      subtext: ov.subtext || "Ma itthon pihensz. Minden rendben van.",
      showAckButton: false
    };
  }

  // 3. Gombnyomás utáni képernyő (testreszabható az Editorból)
  if (match.canAcknowledge && isWindowAcknowledged(timeInfo.dateKey, match.id, ackEnabled)) {
    return {
      id: `${match.id}_acked`,
      theme: ackOv.theme || "theme-wait",
      icon: ackOv.icon || "circle-check",
      headline: ackOv.headline || "GYÓGYSZER BEVÉVE",
      subtext: ackOv.subtext || "Minden rendben van.",
      showAckButton: false
    };
  }

  return {
    ...match,
    ackButtonText: ackOv.buttonText || "MÁR BEVETTEM",
    showAckButton: Boolean(ackEnabled && match.canAcknowledge)
  };
}
