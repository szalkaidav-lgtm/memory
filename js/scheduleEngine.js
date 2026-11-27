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

function isWindowAcknowledged(dateKey, windowId) {
  if (!ENABLE_ACK_BUTTON) return false;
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

  // 1. Naptári teljes napos szüneteltetés (kivéve az éjszakai alvást)
  const isDisabledToday = Array.isArray(scheduleData.disabledDates) &&
    scheduleData.disabledDates.includes(timeInfo.dateKey);

  if (isDisabledToday && (!match || match.theme !== "theme-night")) {
    const ov = scheduleData.disabledOverride || {};
    return {
      id: "disabled_day",
      theme: ov.theme || "theme-wait",
      icon: ov.icon || "rest",
      headline: ov.headline || "MINDEN RENDBEN VAN",
      subtext: ov.subtext || "Ma pihenőnap van.",
      showAckButton: false
    };
  }

  if (!match) {
    return {
      id: "fallback",
      theme: "theme-wait",
      icon: "rest",
      headline: "MOST NINCS GYÓGYSZER",
      subtext: "Minden rendben van.",
      showAckButton: false
    };
  }

  // 2. "Klub zárva" naptári kivétel ellenőrzése
  const isClubClosedToday = Array.isArray(scheduleData.clubClosedDates) &&
    scheduleData.clubClosedDates.includes(timeInfo.dateKey);

  if (isClubClosedToday && (match.isClubWindow || match.theme === "theme-club")) {
    const ov = scheduleData.clubClosedOverride || {};
    return {
      id: "club_closed_today",
      theme: ov.theme || "theme-wait",
      icon: ov.icon || "home",
      headline: ov.headline || "MA NINCS KLUB",
      subtext: ov.subtext || "Ma itthon pihensz. Minden rendben van.",
      showAckButton: false
    };
  }

  // 3. Opcionális gombnyomásos nyugtázás ellenőrzése
  if (match.canAcknowledge && isWindowAcknowledged(timeInfo.dateKey, match.id)) {
    return {
      id: `${match.id}_acked`,
      theme: "theme-wait",
      icon: "pillCheck",
      headline: "GYÓGYSZER BEVÉVE",
      subtext: "Minden rendben van.",
      showAckButton: false
    };
  }

  return {
    ...match,
    showAckButton: Boolean(ENABLE_ACK_BUTTON && match.canAcknowledge)
  };
}