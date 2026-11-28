const DAYS = [
  { key: "hetfo", label: "Hétfő" },
  { key: "kedd", label: "Kedd" },
  { key: "szerda", label: "Szerda" },
  { key: "csutortok", label: "Csütörtök" },
  { key: "pentek", label: "Péntek" },
  { key: "szombat", label: "Szombat" },
  { key: "vasarnap", label: "Vasárnap" }
];

const THEMES = [
  { value: "theme-wait", label: "Nyugalom (Óránkénti kék)" },
  { value: "theme-meds", label: "Gyógyszeridő (Zöld)" },
  { value: "theme-club", label: "Klubnap (Türkiz)" },
  { value: "theme-evening", label: "Esti átmenet (Lágy sárga/lila)" },
  { value: "theme-night", label: "Éjszaka (Fekete/Borostyán)" }
];

const SUGGESTED_ICONS = [
  "clock", "circle-check", "pill", "users", "house",
  "sunrise", "sunset", "moon", "moon-star", "sun", "sun-dim",
  "hand", "glasses", "ear", "heart-handshake", "info", "coffee", "bed"
];

const GH_STORAGE_KEY = "emlekezteto_gh_settings";

let scheduleData = null;
let activeDayKey = "hetfo";

function escapeAttr(str) {
  return String(str ?? "").replace(/"/g, "&quot;");
}

function timeToMinutes(str) {
  const [h, m] = String(str || "00:00").split(":").map(Number);
  return h * 60 + m;
}

function sortWindowsChronologically(windows) {
  windows.sort((a, b) => {
    const diff = timeToMinutes(a.start) - timeToMinutes(b.start);
    return diff !== 0 ? diff : timeToMinutes(a.end) - timeToMinutes(b.end);
  });
}

function sortAllDays() {
  Object.values(scheduleData.days || {}).forEach(windows => {
    if (Array.isArray(windows)) sortWindowsChronologically(windows);
  });
}

function generateTimeOptions(selected) {
  let html = "";
  for (let h = 0; h < 24; h++) {
    for (const m of [0, 30]) {
      const val = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      html += `<option value="${val}" ${val === selected ? "selected" : ""}>${val}</option>`;
    }
  }
  return html;
}

function validateDayWindows(windows) {
  const missing = [];
  const overlaps = [];

  for (let slot = 0; slot < 48; slot++) {
    const min = slot * 30;
    let count = 0;
    for (const w of windows) {
      const s = timeToMinutes(w.start);
      const e = timeToMinutes(w.end);
      const inside = s < e ? (min >= s && min < e) : (min >= s || min < e);
      if (inside) count++;
    }
    const label = `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
    if (count === 0) missing.push(label);
    if (count > 1) overlaps.push(label);
  }

  const el = document.getElementById("validacio-jelzes");
  if (missing.length === 0 && overlaps.length === 0) {
    el.className = "validacio-jelzes ok";
    el.textContent = "A 24 órás napirend ezen a napon teljes és hibátlan (nincs lyuk és átfedés).";
  } else {
    el.className = "validacio-jelzes hiba";
    const parts = [];
    if (missing.length) parts.push(`Hiányzó idősáv: ${missing.join(", ")}`);
    if (overlaps.length) parts.push(`Átfedés van itt: ${overlaps.join(", ")}`);
    el.textContent = `Figyelem! ${parts.join(" | ")}`;
  }
}

function renderDayTabs() {
  const container = document.getElementById("nap-ful-sav");
  container.innerHTML = DAYS.map(d => `
    <button type="button" class="nap-ful ${d.key === activeDayKey ? "aktiv" : ""}" data-day="${d.key}">
      ${d.label}
    </button>
  `).join("");

  container.querySelectorAll(".nap-ful").forEach(btn => {
    btn.addEventListener("click", () => {
      activeDayKey = btn.dataset.day;
      renderAll();
    });
  });
}

function renderWindows() {
  const listEl = document.getElementById("sav-lista");
  const windows = scheduleData.days[activeDayKey] || [];
  validateDayWindows(windows);

  const datalistHtml = `
    <datalist id="lucide-javaslatok">
      ${SUGGESTED_ICONS.map(icon => `<option value="${icon}"></option>`).join("")}
    </datalist>
  `;

  const rowsHtml = windows.map((w, idx) => `
    <div class="sav-elem" data-idx="${idx}">
      <div class="mezo">
        <label>Kezdés</label>
        <select data-field="start">${generateTimeOptions(w.start)}</select>
      </div>
      <div class="mezo">
        <label>Vége</label>
        <select data-field="end">${generateTimeOptions(w.end)}</select>
      </div>
      <div class="mezo">
        <label>Színtéma</label>
        <select data-field="theme">
          ${THEMES.map(t => `<option value="${t.value}" ${t.value === w.theme ? "selected" : ""}>${t.label}</option>`).join("")}
        </select>
      </div>
      <div class="mezo">
        <label>Ikon neve (<a href="https://lucide.dev/icons/categories#accessibility" target="_blank">lista</a>)</label>
        <input type="text" list="lucide-javaslatok" data-field="icon" value="${escapeAttr(w.icon || "clock")}">
      </div>
      <div class="mezo szeles">
        <label>Főcím (nagy betű)</label>
        <input type="text" data-field="headline" value="${escapeAttr(w.headline)}">
      </div>
      <div class="mezo szeles">
        <label>Alcím (nyugtató mondat, jelen időben)</label>
        <input type="text" data-field="subtext" value="${escapeAttr(w.subtext)}">
      </div>
      <div class="mezo">
        <label><input type="checkbox" data-field="isClubWindow" ${w.isClubWindow ? "checked" : ""}> Klubos sáv</label>
        <label><input type="checkbox" data-field="canAcknowledge" ${w.canAcknowledge ? "checked" : ""}> Bevettem gomb</label>
      </div>
      <div>
        <button type="button" class="gomb torles" data-delete="${idx}">Törlés</button>
      </div>
    </div>
  `).join("");

  listEl.innerHTML = datalistHtml + rowsHtml;

  listEl.querySelectorAll(".sav-elem").forEach(row => {
    const idx = Number(row.dataset.idx);
    row.querySelectorAll("[data-field]").forEach(input => {
      input.addEventListener("change", () => {
        const field = input.dataset.field;
        windows[idx][field] = input.type === "checkbox" ? input.checked : input.value.trim();
        if (field === "theme" && input.value === "theme-club") {
          windows[idx].isClubWindow = true;
        }
        validateDayWindows(windows);
      });
    });

    row.querySelector("[data-delete]").addEventListener("click", () => {
      windows.splice(idx, 1);
      renderWindows();
    });
  });
}

function renderAckSettings() {
  const ov = scheduleData.ackOverride;
  document.getElementById("ack-global-enable").checked = Boolean(scheduleData.enableAckButton);
  document.getElementById("ack-btn-text").value = ov.buttonText || "MÁR BEVETTEM";

  const themeSelect = document.getElementById("ack-theme");
  themeSelect.innerHTML = THEMES.map(t =>
    `<option value="${t.value}" ${t.value === (ov.theme || "theme-wait") ? "selected" : ""}>${t.label}</option>`
  ).join("");

  document.getElementById("ack-icon").value = ov.icon || "circle-check";
  document.getElementById("ack-headline").value = ov.headline || "GYÓGYSZER BEVÉVE";
  document.getElementById("ack-subtext").value = ov.subtext || "Minden rendben van.";
}

function renderDateLists() {
  const renderList = (ulId, datesArray) => {
    const ul = document.getElementById(ulId);
    ul.innerHTML = datesArray.sort().map(d => `
      <li>${d} <button type="button" class="gomb torles" data-remove-date="${d}">×</button></li>
    `).join("");

    ul.querySelectorAll("[data-remove-date]").forEach(btn => {
      btn.addEventListener("click", () => {
        const idx = datesArray.indexOf(btn.dataset.removeDate);
        if (idx > -1) datesArray.splice(idx, 1);
        renderDateLists();
      });
    });
  };

  renderList("klub-zarva-lista", scheduleData.clubClosedDates);
  renderList("szunet-lista", scheduleData.disabledDates);
}

function renderAll() {
  renderDayTabs();
  renderWindows();
  renderAckSettings();
  renderDateLists();
}

function toUtf8Base64(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = "";
  bytes.forEach(b => { binary += String.fromCharCode(b); });
  return btoa(binary);
}

async function fetchLatestSha(owner, repo, branch, token) {
  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/schedule.json?ref=${branch}`;
  const getRes = await fetch(apiUrl, {
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json"
    }
  });
  if (!getRes.ok) throw new Error(`Lekérési hiba (${getRes.status})`);
  const fileInfo = await getRes.json();
  return fileInfo.sha;
}

async function putScheduleFile(owner, repo, branch, token, jsonText, sha) {
  return fetch(`https://api.github.com/repos/${owner}/${repo}/contents/schedule.json`, {
    method: "PUT",
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      message: "Napirend frissítése a gondozói szerkesztőből",
      content: toUtf8Base64(jsonText),
      sha,
      branch
    })
  });
}

async function saveToGitHub() {
  const owner = document.getElementById("gh-owner").value.trim();
  const repo = document.getElementById("gh-repo").value.trim();
  const branch = document.getElementById("gh-branch").value.trim() || "main";
  const token = document.getElementById("gh-token").value.trim();
  const statusEl = document.getElementById("gh-allapot");
  const saveBtn = document.getElementById("gh-mentes-gomb");

  if (!owner || !repo || !token) {
    statusEl.textContent = "Kérlek töltsd ki a felhasználónevet, repó nevet és a tokent!";
    return;
  }

  sortAllDays();
  renderWindows();

  localStorage.setItem(GH_STORAGE_KEY, JSON.stringify({ owner, repo, branch, token }));
  saveBtn.disabled = true;
  statusEl.textContent = "Mentés folyamatban...";

  try {
    const jsonText = JSON.stringify(scheduleData, null, 2);
    let sha = await fetchLatestSha(owner, repo, branch, token);
    let putRes = await putScheduleFile(owner, repo, branch, token, jsonText, sha);

    if (putRes.status === 409) {
      await new Promise(r => setTimeout(r, 500));
      sha = await fetchLatestSha(owner, repo, branch, token);
      putRes = await putScheduleFile(owner, repo, branch, token, jsonText, sha);
    }

    if (!putRes.ok) throw new Error(`Mentési hiba (${putRes.status})`);
    statusEl.textContent = "Sikeres mentés a GitHubra! (A GitHub Pages ~1 perc alatt frissül.)";
  } catch (err) {
    statusEl.textContent = `Hiba történt: ${err.message}`;
  } finally {
    saveBtn.disabled = false;
  }
}

async function init() {
  try {
    const res = await fetch(`./schedule.json?t=${Date.now()}`, { cache: "no-store" });
    scheduleData = await res.json();
  } catch {
    alert("Nem sikerült betölteni a schedule.json fájlt.");
    return;
  }

  scheduleData.clubClosedDates = scheduleData.clubClosedDates || [];
  scheduleData.disabledDates = scheduleData.disabledDates || [];
  scheduleData.ackOverride = scheduleData.ackOverride || {
    buttonText: "MÁR BEVETTEM",
    theme: "theme-wait",
    icon: "circle-check",
    headline: "GYÓGYSZER BEVÉVE",
    subtext: "Minden rendben van."
  };

  // Betöltéskor automatikusan időrendbe rendezi az összes napot
  sortAllDays();

  try {
    const savedGh = JSON.parse(localStorage.getItem(GH_STORAGE_KEY) || "{}");
    if (savedGh.owner) document.getElementById("gh-owner").value = savedGh.owner;
    if (savedGh.repo) document.getElementById("gh-repo").value = savedGh.repo;
    if (savedGh.branch) document.getElementById("gh-branch").value = savedGh.branch;
    if (savedGh.token) document.getElementById("gh-token").value = savedGh.token;
  } catch {}

  document.getElementById("uj-sav-gomb").addEventListener("click", () => {
    scheduleData.days[activeDayKey].push({
      id: `sav_${Date.now()}`,
      start: "09:00",
      end: "10:00",
      theme: "theme-wait",
      icon: "clock",
      headline: "MOST NINCS GYÓGYSZER",
      subtext: "Minden rendben van."
    });
    renderWindows();
  });

  document.getElementById("rendezes-gomb").addEventListener("click", () => {
    sortWindowsChronologically(scheduleData.days[activeDayKey]);
    renderWindows();
  });

  document.getElementById("masolas-hetkoznap-gomb").addEventListener("click", () => {
    sortWindowsChronologically(scheduleData.days[activeDayKey]);
    const source = scheduleData.days[activeDayKey];
    ["hetfo", "kedd", "szerda", "csutortok", "pentek"].forEach(k => {
      scheduleData.days[k] = JSON.parse(JSON.stringify(source));
    });
    alert("Az aktuális nap beosztása átmásolva Hétfőtől Péntekig!");
  });

  // Nyugtázó gomb és nyomás utáni kép eseménykezelői
  document.getElementById("ack-global-enable").addEventListener("change", (e) => {
    scheduleData.enableAckButton = e.target.checked;
  });
  document.getElementById("ack-btn-text").addEventListener("change", (e) => {
    scheduleData.ackOverride.buttonText = e.target.value.trim() || "MÁR BEVETTEM";
  });
  document.getElementById("ack-theme").addEventListener("change", (e) => {
    scheduleData.ackOverride.theme = e.target.value;
  });
  document.getElementById("ack-icon").addEventListener("change", (e) => {
    scheduleData.ackOverride.icon = e.target.value.trim() || "circle-check";
  });
  document.getElementById("ack-headline").addEventListener("change", (e) => {
    scheduleData.ackOverride.headline = e.target.value.trim();
  });
  document.getElementById("ack-subtext").addEventListener("change", (e) => {
    scheduleData.ackOverride.subtext = e.target.value.trim();
  });

  document.getElementById("klub-zarva-hozzaad").addEventListener("click", () => {
    const val = document.getElementById("klub-zarva-datum").value;
    if (val && !scheduleData.clubClosedDates.includes(val)) {
      scheduleData.clubClosedDates.push(val);
      renderDateLists();
    }
  });

  document.getElementById("szunet-hozzaad").addEventListener("click", () => {
    const val = document.getElementById("szunet-datum").value;
    if (val && !scheduleData.disabledDates.includes(val)) {
      scheduleData.disabledDates.push(val);
      renderDateLists();
    }
  });

  document.getElementById("letoltes-gomb").addEventListener("click", () => {
    sortAllDays();
    renderWindows();
    const blob = new Blob([JSON.stringify(scheduleData, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "schedule.json";
    a.click();
  });

  document.getElementById("masolas-gomb").addEventListener("click", async () => {
    sortAllDays();
    renderWindows();
    try {
      await navigator.clipboard.writeText(JSON.stringify(scheduleData, null, 2));
      alert("A kész schedule.json vágólapra másolva!");
    } catch {
      alert("A vágólapra másolás sikertelen, használd a letöltés gombot.");
    }
  });

  document.getElementById("gh-mentes-gomb").addEventListener("click", saveToGitHub);

  renderAll();
}

init();
