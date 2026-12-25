/* The app: the stage, the screen, the popups over it, and what opens it: ?frame=<id> a fixed picture, ?level=<n> a level. */
import { render } from "../vendor/htm-preact.js";
import { html, useStore } from "./ui/kit.js";
import { startStage, onStage } from "./core/stage.js";
import { ui, open, close, go, onUi } from "./core/ui.js";
import { save, change, params, growLives, still } from "./core/save.js";
import { mountVfx } from "./game/vfx.js";
import { music } from "./core/music.js";
import { startPwa } from "./core/pwa.js";
import { play, start } from "./game/play.js";
import { Home } from "./screens/home.js";
import { NoAds } from "./screens/shop.js";
import { Chapters } from "./screens/collections.js";
import { Game } from "./screens/game.js";
import { Win } from "./screens/win.js";
import * as L from "./popups/level.js";
import * as settings from "./popups/settings.js";
import * as supplies from "./popups/supplies.js";
import * as chests from "./popups/chests.js";
import * as daily from "./popups/daily.js";
import * as cards from "./popups/cards.js";
import { showFrame, FRAMES } from "./frames.js";

const SCREENS = { home: Home, game: Game, win: Win };
const POPUPS = {
  pre: L.Pre,
  safe: L.Safe,
  timeup: L.TimeUp,
  nomoves: L.NoMoves,
  sure: L.Sure,
  pause: L.Pause,
  powerup: L.PowerUp,
  news: L.News,
  lastchance: L.LastChance,
  protected: L.Protected,
  ad: L.Ad,
  settings: settings.Settings,
  resetgame: settings.Reset,
  languages: settings.Languages,
  text: settings.Text,
  support: settings.Support,
  rate: settings.Rate,
  lives: supplies.Lives,
  shields: supplies.ShieldsPop,
  gems: supplies.GemsPop,
  buy: supplies.Buy,
  starchest: chests.StarChest,
  bflychest: chests.BflyChest,
  reward: chests.RewardView,
  streak: chests.StreakLadder,
  chapter: chests.Chapter,
  daily: daily.Daily,
  tasks: daily.Tasks,
  wheel: daily.Wheel,
  cardset: cards.CardSet,
  pack: cards.Pack,
  locked: settings.Locked,
  noads: NoAds,
  chapters: Chapters,
};
function App() {
  useStore();
  const Screen = SCREENS[ui.screen];
  return html`<main class="screen" key=${ui.screen + (ui.screen === "game" ? play.engine && play.n + "-" + play.run : "")} inert=${ui.popups.some((p) => !p.leaving)}><${Screen}/></main>
    ${ui.popups.map((p) => {
      const P = POPUPS[p.name];
      return html`<div class=${`layer ${p.leaving ? "leaving" : ""} l-${p.name}`} key=${p.key}><${P} ...${p.props}/></div>`;
    })}`;
}
const stage = document.getElementById("stage");
startStage(document.getElementById("app"), stage);
const size = () => stage.classList.toggle("short", stage.offsetHeight < 780);
size();
onStage(size);
mountVfx(document.getElementById("vfx"));
if (still) stage.classList.add("still");
growLives();
if (!still) setInterval(growLives, 5000);
const theme = () => music.play(ui.screen === "game" ? "game" : "home");
theme();
onUi(theme);
const lv = +params.get("level");
if (still) showFrame(params.get("frame"));
else if (lv >= 1 && lv <= 50) {
  if (save.level < lv)
    change((s) => {
      s.level = lv;
    });
  start(lv);
}
render(html`<${App}/>`, document.getElementById("ui"));
addEventListener("keydown", (e) => {
  // Escape closes the popup on top, or pauses the level
  if (e.key !== "Escape") return;
  const top = [...document.querySelectorAll("#ui .layer:not(.leaving)")].pop();
  if (top) {
    const x = top.querySelector(".close");
    if (x) x.click();
  } else if (ui.screen === "game" && play.on && !play.over) open("pause");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && ui.screen === "game" && play.on && !play.over && !ui.popups.length && !still) open("pause");
});
document.addEventListener("contextmenu", (e) => e.preventDefault());
const splash = document.getElementById("splash");
startPwa(splash);
const ready = () => {
  splash.classList.add("gone");
  setTimeout(() => splash.remove(), 500);
  document.body.dataset.ready = 1;
};
Promise.race([
  Promise.all([
    document.fonts.load('800 20px "Baloo 2"'),
    new Promise((r) => (document.readyState === "complete" ? r() : addEventListener("load", r))),
  ]),
  new Promise((r) => setTimeout(r, 6000)),
]).then(() => setTimeout(ready, still ? 0 : 500));
window.game = { ui, save, play, open, close, go, start, change, FRAMES }; // for tests and the console
