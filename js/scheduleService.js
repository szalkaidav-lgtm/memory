const STORAGE_KEY = "emlekezteto_schedule_v2";

// Vészhelyzeti tartalék, ha sem net, sem korábban mentett JSON nincs
const EMERGENCY_FALLBACK = {
  clubClosedDates: [],
  clubClosedOverride: {
    theme: "theme-wait",
    icon: "home",
    headline: "MA NINCS KLUB",
    subtext: "Ma itthon pihensz. Minden rendben van."
  },
  disabledDates: [],
  disabledOverride: {
    theme: "theme-wait",
    icon: "rest",
    headline: "MINDEN RENDBEN VAN",
    subtext: "Ma pihenőnap van."
  },
  days: {
    alap: [
      { id: "ejszaka", start: "20:00", end: "04:00", theme: "theme-night", icon: "moon", headline: "ALUDJ NYUGODTAN", subtext: "Éjszaka van, mindenki alszik." },
      { id: "kora_reggel", start: "04:00", end: "07:00", theme: "theme-wait", icon: "rest", headline: "JÓ REGGELT", subtext: "Most nincs gyógyszer. Minden rendben van." },
      { id: "reggeli_gyogyszer", start: "07:00", end: "08:30", theme: "theme-meds", icon: "pillCheck", headline: "REGGELI GYÓGYSZER", subtext: "Nézd meg a rekeszt! Ha benne van, vedd be." },
      { id: "nappal", start: "08:30", end: "20:00", theme: "theme-wait", icon: "rest", headline: "MOST NINCS GYÓGYSZER", subtext: "Minden rendben van." }
    ]
  }
};

function isValidSchedule(data) {
  return Boolean(data && typeof data === "object" && data.days && typeof data.days === "object");
}

function loadCachedSchedule() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidSchedule(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function saveCachedSchedule(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn("Schedule cache mentése sikertelen:", e);
  }
}

export class ScheduleService {
  constructor() {
    this.currentSchedule = loadCachedSchedule() || EMERGENCY_FALLBACK;
  }

  getSchedule() {
    return this.currentSchedule;
  }

  async syncFromServer() {
    try {
      const response = await fetch(`./schedule.json?t=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) return false;

      const data = await response.json();
      if (!isValidSchedule(data)) {
        console.warn("Hibás szerkezetű schedule.json, marad az előző érvényes menetrend.");
        return false;
      }

      const prevStr = JSON.stringify(this.currentSchedule);
      const nextStr = JSON.stringify(data);
      if (prevStr !== nextStr) {
        this.currentSchedule = data;
        saveCachedSchedule(data);
        return true; // Történt változás
      }
      return false;
    } catch {
      // Offline vagy hálózati hiba: csendben marad a meglévő menetrend
      return false;
    }
  }
}