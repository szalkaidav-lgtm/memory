// Régi belső nevek automatikus fordítása Lucide nevekre
const ICON_ALIASES = {
  rest: "clock",
  pillCheck: "circle-check",
  club: "users",
  home: "house",
  evening: "sunrise"
};

// Offline / elgépelés esetére beépített tartalék ikonok
const FALLBACK_ICONS = {
  moon: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
  "circle-check": `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`
};

export class UIRenderer {
  constructor(onAcknowledge) {
    this.dayEl = document.getElementById("nap-kiiras");
    this.timeEl = document.getElementById("ido-kiiras");
    this.iconEl = document.getElementById("ikon-kiiras");
    this.headlineEl = document.getElementById("uzenet-focim");
    this.subtextEl = document.getElementById("uzenet-alcim");
    this.ackBtnEl = document.getElementById("nyugtazo-gomb");
    this.lastRenderKey = "";

    this.ackBtnEl.addEventListener("click", () => {
      if (typeof onAcknowledge === "function") onAcknowledge();
    });
  }

  renderIcon(rawIconName) {
    const iconName = ICON_ALIASES[rawIconName] || rawIconName || "clock";

    if (window.lucide && typeof window.lucide.createIcons === "function") {
      this.iconEl.innerHTML = `<i data-lucide="${iconName}"></i>`;
      window.lucide.createIcons({
        attrs: { "stroke-width": "2.4" }
      });
      // Ha sikeresen létrejött az SVG, készen vagyunk
      if (this.iconEl.querySelector("svg")) return;
    }

    // Ha offline vagy hibás az ikonnev: tartalék SVG
    this.iconEl.innerHTML = FALLBACK_ICONS[iconName] || FALLBACK_ICONS.clock;
  }

render(timeInfo, scheduleState) {
    const btnText = scheduleState.ackButtonText || "MÁR BEVETTEM";
    const renderKey = `${timeInfo.dateKey}-${timeInfo.hour24}-${timeInfo.halfHourSlot}-${scheduleState.id}-${scheduleState.icon}-${scheduleState.headline}-${scheduleState.theme}-${scheduleState.showAckButton}-${btnText}`;
    if (this.lastRenderKey === renderKey) return;
    this.lastRenderKey = renderKey;

    this.dayEl.textContent = timeInfo.dayName;
    this.timeEl.textContent = timeInfo.formattedTime;
    this.renderIcon(scheduleState.icon);
    this.headlineEl.textContent = scheduleState.headline;
    this.subtextEl.textContent = scheduleState.subtext;

    this.ackBtnEl.textContent = btnText;
    this.ackBtnEl.classList.toggle("rejtett", !scheduleState.showAckButton);

    document.body.className = scheduleState.theme;
    document.body.dataset.hour = String(timeInfo.hour24);
  }

}
