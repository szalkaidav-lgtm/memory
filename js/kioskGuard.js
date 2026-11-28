let wakeLock = null;
let pixelShiftTimer = null;

// Láthatatlan, ±6 pixeles körpálya az OLED beégés ellen
const OLED_SHIFT_STEPS = [
  [0, 0],
  [4, 2],
  [6, 0],
  [4, -3],
  [0, -4],
  [-4, -3],
  [-6, 0],
  [-4, 2]
];

async function requestWakeLock() {
  if (!("wakeLock" in navigator)) return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
  } catch (err) {
    console.warn("Wake Lock nem aktiválható:", err.message);
  }
}

function startOledPixelShift() {
  if (pixelShiftTimer) return;
  let stepIndex = 0;

  pixelShiftTimer = setInterval(() => {
    stepIndex = (stepIndex + 1) % OLED_SHIFT_STEPS.length;
    const [x, y] = OLED_SHIFT_STEPS[stepIndex];
    document.documentElement.style.setProperty("--oled-x", `${x}px`);
    document.documentElement.style.setProperty("--oled-y", `${y}px`);
  }, 3 * 60 * 1000); // 3 percenként lép 1 pici pozíciót
}

export function initKioskGuard() {
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  requestWakeLock();
  startOledPixelShift();

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      requestWakeLock();
    }
  });
  // Vissza gomb elnyelése böngészőn belül (első véletlen nyomásnál megfogja)
  window.history.pushState({ kiosk: true }, "", window.location.href);
  window.addEventListener("popstate", () => {
    window.history.pushState({ kiosk: true }, "", window.location.href);
  });
  
}
