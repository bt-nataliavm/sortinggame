/* The installed game: offline play, and new versions. Only the published game has a service worker (tools/dist.mjs marks its page with
   a version), so while working on the game the files are always the ones on disk.

   A new version downloads in the background. It is put on when nobody would notice the reload: while the splash shows, or when the
   game is on the home screen and goes to the background. Never in a level or over a popup. */
import { ui } from "./ui.js";
import { still } from "./save.js";

const HOUR = 36e5;

export async function startPwa(splash) {
  if (!document.documentElement.dataset.version || still || !("serviceWorker" in navigator)) return;
  const sw = navigator.serviceWorker,
    quiet = () => splash.isConnected || (document.hidden && ui.screen === "home" && !ui.popups.length);
  let asked = false;
  sw.addEventListener("controllerchange", () => {
    if (asked && quiet()) location.reload();
    asked = false;
  });
  try {
    const reg = await sw.register("sw.js", { updateViaCache: "none" });
    const putOn = () => {
      if (!reg.waiting || !quiet()) return;
      asked = true;
      reg.waiting.postMessage("take over");
    };
    putOn();
    let checked = Date.now();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) putOn();
      else if (Date.now() - checked > HOUR) {
        checked = Date.now();
        reg.update().catch(() => {}); // offline
      }
    });
    // installed: ask the browser not to clear the progress when the phone is short of space
    if (matchMedia("(display-mode: standalone)").matches) await navigator.storage?.persist?.();
  } catch (e) {
    console.warn("No offline play:", e.message);
  }
}
