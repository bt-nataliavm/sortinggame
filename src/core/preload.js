/* Pictures loaded ahead of time, so the next level and its popups appear whole. */
import { chapterOf } from "./config.js";
import { build } from "../game/build.js";
import { levelDef } from "../game/play.js";

const COMMON =
  "rib_blue rib_purple rib_red close info ads check bsel bunsel safe_l corgi_peek corgi_worry corgi_cry corgi_tongue flare_gold b_super b_alarm b_magnet b_wand b_hourglass b_shuffle star gem bfly_cluster bfly_one butterfly gtimer cage1 ice1 ice2 ice3 ice4 celeb_bg";
const seen = new Set();
function load(path) {
  if (seen.has(path)) return;
  seen.add(path);
  new Image().src = `art/${path}.webp`;
}
export function preloadLevel(n) {
  const def = levelDef(n),
    place = chapterOf(n) + 1,
    tone = { normal: "blue", hard: "purple", super: "red" }[def.diff];
  [`bg/g${place}`, `ui/slot${place}`, `ui/flag_${tone}`, `ui/pause_${tone}`, `ui/bbtn_${tone}`].forEach(load);
  for (const sh of build(def).shelves)
    for (const c of (sh.stack || sh.layers.flat()).filter(Boolean)) if (!c.gold) load(`items/i${Math.floor(c.k / 40)}`);
  COMMON.split(" ").forEach((name) => load(`ui/${name}`));
}
