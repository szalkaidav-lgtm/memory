import { DAYS_HU, DAY_KEYS_BY_INDEX, DAY_PERIODS } from './config.js';

function getPeriodLabel(hour24) {
  const found = DAY_PERIODS.find(p => hour24 >= p.start && hour24 < p.end);
  return found ? found.label : "";
}

function format12Hour(hour24) {
  const h = hour24 % 12;
  return h === 0 ? 12 : h;
}

function getDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTimeInfo(date = new Date()) {
  const dayIndex = date.getDay();
  const hour24 = date.getHours();
  const minute = date.getMinutes();
  const totalMinutes = hour24 * 60 + minute;
  const halfHourSlot = Math.floor(minute / 30);

  const dayName = DAYS_HU[dayIndex];
  const dayKey = DAY_KEYS_BY_INDEX[dayIndex];
  const periodLabel = getPeriodLabel(hour24);
  const hour12 = format12Hour(hour24);

  let formattedTime = `${periodLabel}, ${hour12} óra van`;
  if (hour24 === 12) {
    formattedTime = "DÉL van, 12 óra";
  } else if (hour24 === 0) {
    formattedTime = "ÉJFÉL van, 12 óra";
  }

  return {
    dateKey: getDateKey(date),
    dayIndex,
    dayKey,
    dayName,
    hour24,
    minute,
    totalMinutes,
    halfHourSlot,
    formattedTime
  };
}