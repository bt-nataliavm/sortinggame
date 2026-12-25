/* The app: the stage, the screen, the popups over it, and what opens it: ?frame=<id> a fixed picture, ?level=<n> a level. */
import { render } from "../vendor/htm-preact.js";
import { html, useStore } from "./ui/kit.js";
import { startStage, onStage } from "./core/stage.js";
import { ui, open, close, go } from "./core/ui.js";
import { save, change, params, growLives, still } from "./core/save.js";
import { mountVfx } from "./game/vfx.js";
import { music } from "./core/music.js";
import { play, start } from "./game/play.js";
import { Home } from "./screens/home.js";
import { NoAds } from "./screens/shop.js";
import { Chapters } from "./screens/collections.js";
import { Game } from "./screens/game.js";
import { Win } from "./screens/win.js";
import * as L from "./popups/level.js";
import * as M from "./popups/meta.js";
import { showFrame, FRAMES } from "./frames.js";

const SCREENS = { home: Home, game: Game, win: Win };
const POPUPS = { pre: L.Pre, safe: L.Safe, timeup: L.TimeUp, nomoves: L.NoMoves, sure: L.Sure, pause: L.Pause, powerup: L.PowerUp, news: L.News, lastchance: L.LastChance, protected: L.Protected, ad: L.Ad,
  settings: M.Settings, resetgame: M.Reset, languages: M.Languages, text: M.Text, support: M.Support, rate: M.Rate, lives: M.Lives, shields: M.ShieldsPop, gems: M.GemsPop, buy: M.Buy, starchest: M.StarChest, bflychest: M.BflyChest,
  reward: M.RewardView, streak: M.StreakLadder, chapter: M.Chapter, daily: M.Daily, tasks: M.Tasks, wheel: M.Wheel, cardset: M.CardSet, pack: M.Pack, locked: M.Locked, noads: NoAds, chapters: Chapters };
function App() {
  useStore();
  const Screen = SCREENS[ui.screen];
  return html`<main class="screen" key=${ui.screen + (ui.screen === "game" ? play.engine && play.n + "-" + play.timer0 : "")} inert=${ui.popups.some((p) => !p.leaving)}><${Screen}/></main>
    ${ui.popups.map((p) => { const P = POPUPS[p.name]; return html`<div class=${`layer ${p.leaving ? "leaving" : ""} l-${p.name}`} key=${p.key}><${P} ...${p.props}/></div>`; })}`;
}
const stage = document.getElementById("stage");
startStage(document.getElementById("app"), stage);
const size = () => stage.classList.toggle("short", stage.offsetHeight < 780); size(); onStage(size);
mountVfx(document.getElementById("vfx"));
if (still) stage.classList.add("still");
growLives(); if (!still) setInterval(growLives, 5000);
const lv = +params.get("level");
if (still) showFrame(params.get("frame")); else if (lv >= 1 && lv <= 50) { if (save.level < lv) change((s) => { s.level = lv; }); start(lv); }
render(html`<${App}/>`, document.getElementById("ui"));
addEventListener("keydown", (e) => { if (e.key === "Escape") { const b = [...document.querySelectorAll("#ui .layer:not(.leaving) .close")].pop(); if (b) b.click(); else if (ui.screen === "game" && !ui.popups.length) open("pause"); } });
document.addEventListener("visibilitychange", () => { if (document.hidden && ui.screen === "game" && play.on && !play.over && !ui.popups.length && !still) open("pause"); });
document.addEventListener("contextmenu", (e) => e.preventDefault());
const splash = document.getElementById("splash");
const ready = () => { splash.classList.add("gone"); setTimeout(() => splash.remove(), 500); document.body.dataset.ready = 1; };
Promise.race([Promise.all([document.fonts.load('800 20px "Baloo 2"'), new Promise((r) => (document.readyState === "complete" ? r() : addEventListener("load", r)))]), new Promise((r) => setTimeout(r, 6000))]).then(() => setTimeout(ready, still ? 0 : 500));
music;
window.game = { ui, save, play, open, close, go, start, change, FRAMES };   // for tests and the console
