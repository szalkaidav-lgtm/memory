import { TEST_MODE } from './config.js';

export function createTestController({
  onTimeChange,
  onForceReloadSchedule,
  getDeviceId,
  setDeviceId,
  onSendTestLog
}) {
  const urlParams = new URLSearchParams(window.location.search);
  const activeByUrl = TEST_MODE.allowUrlParam && urlParams.get("teszt") === "1";
  const isEnabled = Boolean(TEST_MODE.enabled || activeByUrl);

  let simulatedDate = new Date();
  simulatedDate.setMinutes(simulatedDate.getMinutes() >= 30 ? 30 : 0, 0, 0);
  let autoPlayTimer = null;

  if (!isEnabled) {
    return {
      isActive: () => false,
      getSimulatedDate: () => new Date(),
      init: () => {}
    };
  }

  function stopAutoPlay(playBtn) {
    if (autoPlayTimer) {
      clearInterval(autoPlayTimer);
      autoPlayTimer = null;
      if (playBtn) playBtn.textContent = "▶ 24 órás lejátszás";
    }
  }

  function clearAckStorage() {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith("med_ack_"))
        .forEach((k) => localStorage.removeItem(k));
    } catch {}
  }

  function getHalfHourSlot(date) {
    return date.getHours() * 2 + (date.getMinutes() >= 30 ? 1 : 0);
  }

  function formatDateInput(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatStatus(date) {
    const days = ["Vasárnap", "Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat"];
    const h = String(date.getHours()).padStart(2, "0");
    const m = String(date.getMinutes()).padStart(2, "0");
    return `TESZT • ${formatDateInput(date)} (${days[date.getDay()]}), ${h}:${m}`;
  }

  function init() {
    const currentId = getDeviceId ? getDeviceId() : "ESZK-TESZT";
    const panel = document.createElement("aside");
    panel.className = "teszt-panel";
    panel.innerHTML = `
      <div class="teszt-fejlec">
        <span class="teszt-jelveny" id="teszt-statusz">${formatStatus(simulatedDate)}</span>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" class="teszt-gomb" id="teszt-json-frissit">JSON frissítése</button>
          <button type="button" class="teszt-gomb" id="teszt-min-gomb">Elrejtés / Mutatás</button>
        </div>
      </div>
      <div class="teszt-tartalom">
        <div class="teszt-sor">
          <input type="date" id="teszt-datum" class="teszt-gomb" value="${formatDateInput(simulatedDate)}">
          <button type="button" class="teszt-gomb" id="teszt-elozo-fel">-30 perc</button>
          <input type="range" min="0" max="47" value="${getHalfHourSlot(simulatedDate)}" class="teszt-csuszka" id="teszt-csuszka">
          <button type="button" class="teszt-gomb" id="teszt-kov-fel">+30 perc</button>
          <button type="button" class="teszt-gomb kiemelt" id="teszt-play">▶ 24 órás lejátszás</button>
        </div>
        <div class="teszt-sor">
          <button type="button" class="teszt-gomb" data-h="23" data-m="0">23:00</button>
          <button type="button" class="teszt-gomb" data-h="4" data-m="0">04:00</button>
          <button type="button" class="teszt-gomb" data-h="7" data-m="0">07:00</button>
          <button type="button" class="teszt-gomb" data-h="8" data-m="0">08:00</button>
          <button type="button" class="teszt-gomb" data-h="12" data-m="0">12:00</button>
          <button type="button" class="teszt-gomb" data-h="19" data-m="0">19:00</button>
          <button type="button" class="teszt-gomb veszely" id="teszt-ack-torles">Nyugtázás törlése</button>
          <button type="button" class="teszt-gomb" id="teszt-valos">Valós idő</button>
        </div>
        <div class="teszt-sor" style="border-top:1px solid rgba(255,255,255,0.15); padding-top:8px;">
          <label style="font-size:0.85rem;">Eszköz ID:
            <input type="text" id="teszt-eszk-id" class="teszt-gomb" style="width:140px;" value="${currentId}">
          </label>
          <button type="button" class="teszt-gomb kiemelt" id="teszt-log-kuldes">Google Log tesztküldése</button>
          <span id="teszt-log-visszajelzes" style="font-size:0.85rem; color:#93c5fd;"></span>
        </div>
      </div>
    `;
    document.body.appendChild(panel);

    const statusEl = panel.querySelector("#teszt-statusz");
    const sliderEl = panel.querySelector("#teszt-csuszka");
    const dateEl = panel.querySelector("#teszt-datum");
    const playBtn = panel.querySelector("#teszt-play");
    const devIdInput = panel.querySelector("#teszt-eszk-id");
    const logFeedbackEl = panel.querySelector("#teszt-log-visszajelzes");

    const syncUI = () => {
      sliderEl.value = getHalfHourSlot(simulatedDate);
      dateEl.value = formatDateInput(simulatedDate);
      statusEl.textContent = formatStatus(simulatedDate);
      onTimeChange();
    };

    panel.querySelector("#teszt-min-gomb").addEventListener("click", () => {
      panel.classList.toggle("minimalizalt");
    });

    panel.querySelector("#teszt-json-frissit").addEventListener("click", async () => {
      if (typeof onForceReloadSchedule === "function") {
        await onForceReloadSchedule();
        syncUI();
      }
    });

    dateEl.addEventListener("change", (e) => {
      if (!e.target.value) return;
      stopAutoPlay(playBtn);
      const [y, m, d] = e.target.value.split("-").map(Number);
      simulatedDate.setFullYear(y, m - 1, d);
      syncUI();
    });

    panel.querySelector("#teszt-elozo-fel").addEventListener("click", () => {
      stopAutoPlay(playBtn);
      simulatedDate.setMinutes(simulatedDate.getMinutes() - 30);
      syncUI();
    });

    panel.querySelector("#teszt-kov-fel").addEventListener("click", () => {
      stopAutoPlay(playBtn);
      simulatedDate.setMinutes(simulatedDate.getMinutes() + 30);
      syncUI();
    });

    sliderEl.addEventListener("input", (e) => {
      stopAutoPlay(playBtn);
      const slot = Number(e.target.value);
      simulatedDate.setHours(Math.floor(slot / 2), (slot % 2) * 30, 0, 0);
      syncUI();
    });

    panel.querySelectorAll("[data-h]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopAutoPlay(playBtn);
        simulatedDate.setHours(Number(btn.dataset.h), Number(btn.dataset.m), 0, 0);
        syncUI();
      });
    });

    playBtn.addEventListener("click", () => {
      if (autoPlayTimer) {
        stopAutoPlay(playBtn);
      } else {
        playBtn.textContent = "⏸ Megállítás";
        autoPlayTimer = setInterval(() => {
          simulatedDate.setMinutes(simulatedDate.getMinutes() + 30);
          syncUI();
        }, 1200);
      }
    });

    panel.querySelector("#teszt-ack-torles").addEventListener("click", () => {
      clearAckStorage();
      syncUI();
    });

    panel.querySelector("#teszt-valos").addEventListener("click", () => {
      stopAutoPlay(playBtn);
      simulatedDate = new Date();
      syncUI();
    });

    devIdInput.addEventListener("change", () => {
      if (setDeviceId) setDeviceId(devIdInput.value);
    });

    panel.querySelector("#teszt-log-kuldes").addEventListener("click", async () => {
      if (setDeviceId) setDeviceId(devIdInput.value);
      logFeedbackEl.textContent = "Küldés...";
      if (onSendTestLog) {
        const res = await onSendTestLog();
        logFeedbackEl.textContent = res.message;
      }
    });
  }

  return {
    isActive: () => true,
    getSimulatedDate: () => new Date(simulatedDate.getTime()),
    init
  };
}
