import { html, Pic, Glyph, tap, mmss, Hand, t } from "../ui/kit.js";
import { useEffect, useRef } from "../../vendor/htm-preact.js";
import { config } from "../core/config.js";
import { save, change, still, onSave } from "../core/save.js";
import { open, onUi } from "../core/ui.js";
import { play, mount, onPlay, use, tellPlay } from "../game/play.js";
import { TONE } from "../popups/level.js";
import { onStage } from "../core/stage.js";
import { useStore } from "../ui/kit.js";
import { sound } from "../core/sound.js";

const BOOST = ["magnet", "wand", "hourglass", "shuffle"];
export function Game() {
  useStore(onPlay, onSave, onUi);
  const root = useRef();
  useEffect(() => {
    mount(root.current);
    if (!still) {
      const run = play.run;
      setTimeout(() => {
        if (play.run === run) teach();
      }, 700);
    }
    return onStage(() => play.board && play.board.layout());
  }, []);
  if (!play.engine) return null;
  const tone = TONE[play.def.diff],
    T = play.tutorial,
    last = play.time !== null && play.time <= 10;
  return html`<div class=${`game ${tone}`} style=${`background-image:url(art/bg/g${play.chapter + 1}.webp)`}>
    <header class="hud"><button class="pausebtn" aria-label="Pause" onClick=${tap(() => {
      if (!play.over) open("pause");
    })}><${Pic} n=${"pause_" + tone} w="36"/><${Glyph} d="M9 7v10M15 7v10"/></button>
      ${(play.def.bfly || play.bfly > 0) && html`<div class="hud-bfly"><${Pic} n="butterfly" h="36"/><b class="t-extrabold-18">${play.bfly}</b></div>`}
      <div class="flag" style=${`background-image:url(art/ui/flag_${tone}.webp)`}><small class="t-extrabold-14">Lv. ${play.n}</small><b class=${`hud-time t-extrabold-24 ${last ? "last" : ""} ${play.frozen > 0 ? "frozen" : ""}`}>${play.time === null ? "∞" : mmss(play.time)}</b></div>
      <div class="hud-stars"><${Pic} n="star" h="42"/><b class="t-extrabold-18">${play.stars}</b></div></header>
    <div class="board" ref=${root}></div>
    ${play.frozen > 0 && html`<div class="freeze"><b class="t-extrabold-36 out">${Math.ceil(play.frozen)}</b></div>`}
    ${last && !play.over && play.frozen <= 0 && html`<div class="hurry"></div>`}
    ${play.cheer && html`<div class="cheer t-extrabold-48" key=${play.cheer.key}>${t(play.cheer.text)}</div>`}
    ${T && html`<${Teach} T=${T}/>`}
    <footer class="tools">${BOOST.map((id) => html`<${Tool} id=${id} tone=${tone}/>`)}</footer></div>`;
}
function Tool({ id, tone }) {
  const b = config.boosters[id],
    lv = Math.max(save.level, play.n),
    lock = lv < b.unlock,
    n = save.boosters[id],
    free = play.tutorial && play.tutorial.free === id;
  const go = () => {
    if (lock) return open("locked", { text: `This booster opens at level ${b.unlock}.` });
    if (play.over) return;
    if (free) {
      play.tutorial = null;
      use(id, true);
      return tellPlay();
    }
    if (n < 1) return open("powerup", { id });
    if (!use(id)) sound.no();
  };
  return html`<button class=${`tool ${free ? "free" : ""} ${lock ? "locked" : ""}`} aria-label=${id} onClick=${tap(go)} style=${`background-image:url(art/ui/bbtn_${tone}.webp)`}><${Pic} n=${lock ? "lock_" + id : b.art} h=${lock ? 42 : 48}/>${lock ? html`<b class="t-extrabold-11 lv">Lvl ${b.unlock}</b>` : free ? html`<b class="t-extrabold-12 fr">FREE</b>` : n > 0 ? html`<b class="count t-extrabold-14">${n}</b>` : html`<b class="count add t-extrabold-20">+</b>`}</button>`;
}
/* ---- Tutorials ---- */
const seen = (k) =>
  change((s) => {
    s.seen[k] = 1;
  });
function teach() {
  if (!play.on) return;
  const id = Object.keys(config.boosters).find((k) => config.boosters[k].unlock === play.n && !save.seen["b" + k]);
  const def = play.def,
    news = [
      ["bfly", def.bfly],
      ["dispenser", def.rows.some((r) => r.includes("d"))],
      ["ice", def.ice],
      ["gold", def.gold],
      ["cage", def.cage],
    ].find(([k, on]) => on && !save.seen["n" + k]);
  if (news && !still) {
    seen("n" + news[0]);
    return open("news", { id: news[0], then: teach });
  }
  if (id && id !== "super" && id !== "alarm") {
    seen("b" + id);
    return open("news", {
      id,
      then: () => {
        play.tutorial = { free: id, text: "Tap to use it. This one is free!", at: "tool", i: BOOST.indexOf(id), pause: true };
        tellPlay();
      },
    });
  }
  if (play.n === 1 && !save.seen.drag) return guide("Drag three of the same item onto one shelf.", "drag");
  if (play.n === 2 && !save.seen.tapmove) return guide("You can also tap an item, then tap a shelf.", "tapmove");
}
function guide(text, key) {
  const step = () => {
    const m = play.board && play.board.hint();
    play.tutorial =
      m && !play.over
        ? {
            text,
            ...m,
            tapping: key === "tapmove",
            onMove: () => {
              play.tutorial = null;
              tellPlay();
              const run = play.run;
              if (play.matches < 1 && !play.engine.won())
                setTimeout(() => {
                  if (play.on && play.run === run) step();
                }, 650);
              else seen(key);
            },
          }
        : null;
    tellPlay();
  };
  step();
}
export { guide, teach };
function Teach({ T }) {
  const dx = T.to ? T.to[0] - T.from[0] : 0,
    dy = T.to ? T.to[1] - T.from[1] : 0;
  return html`<div class="teach">${T.from && html`<div class=${`hand ${T.tapping ? "taps" : ""}`} style=${`left:${T.from[0] - 14}px;top:${T.from[1] - 2}px;--dx:${dx}px;--dy:${dy}px`}><${Hand}/></div>`}${T.at === "tool" && html`<div class="hand press" style=${`left:${42 + T.i * 85}px;bottom:18px`}><${Hand}/></div>`}<p class=${`bubble t-extrabold-18 ${T.at === "tool" ? "low" : ""}`}>${T.text}</p></div>`;
}
