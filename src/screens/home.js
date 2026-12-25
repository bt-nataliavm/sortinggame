import { html, Pic, Bar, Button, Gems, Shields, Hearts, t, tap, useStore } from "../ui/kit.js";
import { useEffect } from "../../vendor/htm-preact.js";
import { config, CHAPTERS, chapterOf } from "../core/config.js";
import { save, still, today, dayTasks, TASKS } from "../core/save.js";
import { ui, open, tab } from "../core/ui.js";
import { homeNext, starGoal, bflyGoal } from "../popups/flow.js";
import { streakArt } from "../popups/level.js";
import { levelDef } from "../game/play.js";
import { Shop } from "./shop.js";
import { Collections } from "./collections.js";
import { sound } from "../core/sound.js";
import { preloadLevel } from "../core/preload.js";
import { sparkle } from "../game/vfx.js";

export function Nav() {
  return html`<nav class="navbar">${[
    ["shop", "nav_shop", "Shop"],
    ["home", "nav_home", "Home"],
    ["coll", "nav_coll", "Collections"],
  ].map(
    ([id, art, label]) =>
      html`<button class=${ui.tab === id ? "on" : ""} aria-label=${label} aria-current=${ui.tab === id} onClick=${tap(() => {
        if (ui.tab !== id) tab(id);
      })}><${Pic} n=${ui.tab === id ? art + "_on" : art} h=${ui.tab === id ? 52 : 40}/>${id === "coll" && Object.keys(save.newCards).length > 0 && html`<i class="dot"></i>`}</button>`,
  )}</nav>`;
}
export function Home() {
  useStore();
  useEffect(() => {
    homeNext();
    if (!still) setTimeout(() => preloadLevel(save.level), 400);
  }, []);
  return html`<div class="home">${ui.tab === "shop" ? html`<${Shop}/>` : ui.tab === "coll" ? html`<${Collections}/>` : html`<${Room}/>`}<${Nav}/></div>`;
}
/* The boards for "Next": the picture, its width, and the middle of its board in % of the picture (post and shadow are off to one side). */
const SIGNS = [
  ["sign", 84, 59.6, 42],
  ["sg4", 96, 61.5, 40],
  ["sg3", 96, 66, 46],
  ["sg2", 96, 64, 45],
  ["sg1", 96, 63, 46],
  ["sg1", 96, 63, 46],
];
const Side = ({ art, label, lock, dot, h = 46, onClick }) =>
  html`<button class=${"side " + (lock ? "locked" : "")} aria-label=${label} onClick=${tap(lock ? () => open("locked", { text: `${label} opens at level ${lock}.` }) : onClick)}><span class="side-disc"><${Pic} n=${lock ? "lock_b" : art} h=${lock ? 30 : h}/></span><b class="t-extrabold-11">${lock ? `Lvl ${lock}` : label}</b>${dot && !lock && html`<i class="dot"></i>`}</button>`;
function Room() {
  const n = save.level,
    U = config.unlock,
    end = n > config.levels,
    ch = save.chapterGift ? save.chapterGift - 1 : chapterOf(n),
    per = config.perChapter,
    done = save.chapterGift || end ? per : (n - 1) % per;
  const lock = (k) => (n < U[k] ? U[k] : 0),
    diff = end ? "normal" : levelDef(n).diff,
    step = config.streakStep,
    T = dayTasks();
  const tasksDot = TASKS.some((k) => (T.got[k.id] || 0) >= k.goal && !T.claimed.includes(k.id)),
    chest = streakArt(),
    tier = chest === "carton" ? 0 : +chest[1],
    [sign, signW, signX, signY] = SIGNS[tier];
  return html`<div class="room" style=${`background-image:url(art/bg/h${ch + 1}.webp)`}>
    <div class="top"><button class="gear" aria-label=${t("SETTINGS")} onClick=${tap(() => open("settings"))}><${Pic} n="settings" w="42"/></button><${Shields}/><${Gems}/><${Hearts}/></div>
    <h1 class="t-extrabold-18 out chapname">Chapter ${ch + 1}: ${CHAPTERS[ch].name}</h1>
    <button class="chapbar" aria-label="Chapter progress" onClick=${tap(() => open("chapters"))}><${Bar} value=${done} max=${per} text=${`Level ${done}/${per}`} end="giftbox" w="306" h="34"/></button>
    <div class="left"><button aria-label=${t("Star Chest")} onClick=${tap(() => open("starchest"))}><${Pic} n="chest_star" w="72" cls=${save.stars >= starGoal() ? "wobble" : ""}/><${Bar} value=${save.stars} max=${starGoal()} icon="star" w="72" h="20"/></button>
      <button aria-label=${t("Butterfly Chest")} onClick=${tap(n < 6 ? () => open("locked", { text: "Butterflies appear at level 6." }) : () => open("bflychest"))} class=${n < 6 ? "locked" : ""}><${Pic} n=${n < 6 ? "lchest_bfly" : "chest_bfly"} w="68" cls=${save.bfly >= bflyGoal() ? "wobble" : ""}/>${n < 6 ? html`<span class="tag t-extrabold-11">Lvl 6</span>` : html`<${Bar} value=${save.bfly} max=${bflyGoal()} icon="butterfly" tone="pink" w="72" h="20"/>`}</button></div>
    <div class="right"><${Side} art="dg_box" label="Bonus" lock=${lock("daily")} dot=${save.daily.last !== today()} onClick=${() => open("daily")}/><${Side} art="wh_icon" label="Spin" lock=${lock("wheel")} dot=${save.wheel !== today()} onClick=${() => open("wheel")}/><${Side} art="dt_bg" label="Tasks" lock=${lock("tasks")} dot=${tasksDot} onClick=${() => open("tasks")}/>${!save.noAds && html`<${Side} art="sh_noads" label="No Ads" onClick=${() => open("noads")}/>`}</div>
    <div class="podium"><${Pic} n="podium" w="236"/>${tier > 0 && html`<${Pic} n=${["", "cp4", "cp3", "cp2", "cp1", "cp1"][tier]} w="132" cls="cloth"/>`}<button class=${tier ? "chest" : "chest box"} aria-label="Streak chest" onClick=${tap(lock("streak") ? () => open("locked", { text: "The Streak Chest opens at level 5." }) : () => open("streak"))}><${Pic} n=${chest} w=${chest === "carton" ? 178 : 160}/></button><div class="streak"><b class="t-extrabold-12 out">${t("Current Streak:")}</b><span class="t-extrabold-16"><${Pic} n="fire" h="28"/>${save.streak}</span></div></div>
    <button class="signpost" aria-label="Next chest" onClick=${tap(() => open(lock("streak") ? "locked" : "streak", { text: "The Streak Chest opens at level 5." }))}><${Pic} n=${sign} w=${signW}/><b class="t-extrabold-14 out" style=${`left:${signX}%;top:${signY}%`}>Next<br/>${Math.max(0, Math.min(step, save.streak - save.streakTaken * step))}/${step}</b></button>
    <button class="corgi" aria-label="Pet the corgi" onClick=${(e) => {
      sound.star();
      const r = e.currentTarget;
      r.animate(
        [
          { transform: "none" },
          { transform: "translateY(-16px) scale(.97,1.04)" },
          { transform: "scale(1.06,.93)" },
          { transform: "none" },
        ],
        { duration: 420 },
      );
      sparkle(75, document.getElementById("stage").offsetHeight - 330, 10, 50);
    }}><${Pic} n="corgi_stand" h="162"/></button>
    <div class="playbtn">${diff === "super" && html`<${Pic} n="flames" w="240" cls="kf"/>`}<${Button} size="xxl" kind=${diff === "hard" ? "purple" : diff === "super" ? "red" : "gold"} onClick=${() => (end ? open("chapters") : open("pre", { level: n }))}>${end ? "Play again" : t("Level {n}", { n })}<//>${diff !== "normal" && html`<span class=${`diff ${diff} t-extrabold-14`}>${t(diff === "hard" ? "Hard Level" : "Super Hard Level")}</span>`}</div>
  </div>`;
}
