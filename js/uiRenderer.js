const ICONS = {
  moon: `
    <svg viewBox="0 0 24 24" fill="currentColor">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>`,
  rest: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <polyline points="12 6 12 12 16 14"/>
    </svg>`,
  pillCheck: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
      <polyline points="22 4 12 14.01 9 11.01"/>
    </svg>`,
  club: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>`,
  home: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>`,
  evening: `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
      <path d="M17 18a5 5 0 0 0-10 0"/>
      <line x1="12" y1="9" x2="12" y2="2"/>
      <line x1="4.22" y1="10.22" x2="5.64" y2="11.64"/>
      <line x1="1" y1="18" x2="3" y2="18"/>
      <line x1="21" y1="18" x2="23" y2="18"/>
      <line x1="18.36" y1="11.64" x2="19.78" y2="10.22"/>
      <line x1="23" y1="22" x2="1" y2="22"/>
      <polyline points="16 5 12 9 8 5"/>
    </svg>`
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

  render(timeInfo, scheduleState) {
    const renderKey = `${timeInfo.dateKey}-${timeInfo.hour24}-${timeInfo.halfHourSlot}-${scheduleState.id}-${scheduleState.headline}-${scheduleState.theme}-${scheduleState.showAckButton}`;
    if (this.lastRenderKey === renderKey) return;
    this.lastRenderKey = renderKey;

    this.dayEl.textContent = timeInfo.dayName;
    this.timeEl.textContent = timeInfo.formattedTime;
    this.iconEl.innerHTML = ICONS[scheduleState.icon] || ICONS.rest;
    this.headlineEl.textContent = scheduleState.headline;
    this.subtextEl.textContent = scheduleState.subtext;

    this.ackBtnEl.classList.toggle("rejtett", !scheduleState.showAckButton);

    // Színek és óránkénti árnyalatok 100%-ban CSS-ből vezérelve:
    document.body.className = scheduleState.theme;
    document.body.dataset.hour = String(timeInfo.hour24);
  }
}