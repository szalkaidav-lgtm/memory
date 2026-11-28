export const APP_VERSION = "2.0";

export const DAYS_HU = [
  "Vasárnap", "Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat"
];

export const DAY_KEYS_BY_INDEX = [
  "vasarnap", "hetfo", "kedd", "szerda", "csutortok", "pentek", "szombat"
];

export const DAY_PERIODS = [
  { start: 0,  end: 4,  label: "ÉJSZAKA" },
  { start: 4,  end: 6,  label: "KORA REGGEL" },
  { start: 6,  end: 10, label: "REGGEL" },
  { start: 10, end: 12, label: "DÉLELŐTT" },
  { start: 12, end: 13, label: "DÉL" },
  { start: 13, end: 18, label: "DÉLUTÁN" },
  { start: 18, end: 20, label: "ESTE" },
  { start: 20, end: 24, label: "ÉJSZAKA" }
];

export const ENABLE_ACK_BUTTON = false;

export const TEST_MODE = {
  enabled: false,
  allowUrlParam: true
};

// Képernyő frissítése 10 mp-ként, távoli schedule.json ellenőrzése 15 percenként
export const REFRESH_INTERVAL_MS = 10000;
export const SCHEDULE_SYNC_INTERVAL_MS = 15 * 60 * 1000;

/**
 * GOOGLE TÁBLÁZAT ÁLLAPOT-NAPLÓZÁS (Opcionális)
 * Ha beállítottad a Google Apps Scriptet, írd be ide az URL-t, és állítsd enabled: true-ra.
 */
export const TELEMETRY_CONFIG = {
  enabled: true,
  endpointUrl: "https://script.google.com/macros/s/AKfycby-f8J05Atg7ZKIVgwKZ1WvLdyoxCWh6XcwB7kD29fO-GncwTHORNWNb2dLsz59akO3rg/exec",
  secretToken: "emlekezteto-2026", // Egyezzen meg a Google Scriptben lévő kulccsal
  intervalMs: 60 * 60 * 1000       // Óránként 1 jelzés
};
