/* Popups around a level: before it, during it, and when it is lost. */
import { html, Glyph, Popup, Button, Pic, Bar, Close, Ribbon, Hold, Toggles, Gems, Hearts, Shields, t, tap, useStore } from "../ui/kit.js";
import { useState, useEffect } from "../../vendor/htm-preact.js";
import { config } from "../core/config.js";
import { save, change, isInfinite, limitLeft, useLimit } from "../core/save.js";
import { open, close, swap, go } from "../core/ui.js";
import { play, start, use, addTime, giveUp, dropStreak, leave, levelDef } from "../game/play.js";
import { pay, watch } from "./flow.js";
import { sound } from "../core/sound.js";

export const TONE = { normal: "blue", hard: "purple", super: "red" };
export const canPlay = () => isInfinite() || save.lives > 0;
const Top = ({ shields }) =>
  html`<div class="pop-status">${shields && html`<${Shields} onClick=${() => {}}/>`}<${Gems}/><${Hearts}/></div>`;
export { Top as Status };

export function BoosterPick({ id, on, onClick }) {
  const b = config.boosters[id],
    n = save.boosters[id],
    locked = save.level < b.unlock;
  return html`<button class=${`pick ${on ? "on" : ""} ${locked ? "locked" : ""}`} aria-pressed=${on} aria-label=${id} onClick=${tap(onClick)}><${Pic} n=${on ? "bsel" : "bunsel"} w="88" cls="pick-bg"/><${Pic} n=${locked ? "lock_b" : b.art} h=${locked ? 34 : 52}/>${locked ? html`<b class="t-extrabold-12 lv">Lvl ${b.unlock}</b>` : html`<span class="count t-extrabold-14">${on ? html`<${Pic} n="check" w="24"/>` : n || "+"}</span>`}</button>`;
}
export function Pre({ level }) {
  useStore();
  const def = levelDef(level),
    tone = TONE[def.diff],
    [picks, set] = useState([]),
    safe = level > 5;
  const toggle = (id) => () => {
    const b = config.boosters[id];
    if (save.level < b.unlock) return sound.no();
    if (!save.boosters[id]) return open("powerup", { id });
    set(picks.includes(id) ? picks.filter((x) => x !== id) : [...picks, id]);
  };
  const go = () => {
    if (!canPlay()) return open("lives");
    change((s) =>
      picks.forEach((p) => {
        s.boosters[p]--;
      }),
    );
    close();
    sound.travel();
    setTimeout(() => start(level, picks), 160);
  };
  return html`<${Popup} title=${t("Level {n}", { n: level })} tone=${tone} ribbon=${true} cls="pre" top=${html`<div class="pre-top">${def.diff === "hard" && [0, 1, 2, 3].map((i) => html`<${Pic} n="skull" h=${i % 2 ? 50 : 74} cls=${"sk sk" + i}/>`)}${def.diff === "super" && html`<${Pic} n="flames" w="250" cls="fl"/>`}<${Pic} n="corgi_peek" h="150" cls="peek"/></div>`}
    head=${html`${def.diff !== "normal" && html`<p class="t-extrabold-18 brown">${t(def.diff === "hard" ? "Hard Level" : "Super Hard Level")}</p>`}
      ${safe ? html`<div class="safe-card"><${Pic} n="safe_l" h="78"/><div><b class="t-extrabold-18 out">Treasure Streak</b><${Bar} value=${Math.min(3, save.safe)} max="3" w="124" h="26" tone="gold"/></div><button class="info" aria-label="About Treasure Streak" onClick=${tap(() => open("safe"))}><${Pic} n="info" w="28"/><${Glyph} d="M12 11v6M12 7v.1" w="20"/></button></div>` : html`<p class="t-bold-16 brown pad">Put three of the same item on one shelf.</p>`}`}>
    <h3 class="t-extrabold-20 brown">${t("Select Boosters")}</h3>
    <div class="picks">${["super", "alarm"].map((id) => html`<${BoosterPick} id=${id} on=${picks.includes(id)} onClick=${toggle(id)}/>`)}</div>
    <${Button} kind=${def.diff === "hard" ? "purple" : def.diff === "super" ? "red" : "gold"} size="xl" onClick=${go}>${t("PLAY")}<//><//>`;
}
export const Safe =
  () => html`<${Popup} title="Treasure Streak" tone="purple" ribbon=${true}><${Pic} n="safe_l" h="130"/><p class="t-bold-16 brown">Win levels in a row to fill the safe. Each win adds time to your next level.</p>
  <div class="safe-steps">${[1, 2, 3].map((i) => html`<div class=${save.safe >= i ? "on" : ""}><b class="t-extrabold-20">${i}</b><span class="t-extrabold-16">+${config.safeSeconds[i]} s</span></div>`)}</div><${Button} onClick=${() => close()}>${t("Continue")}<//><//>`;

const lose = (name) => () => swap("sure", { back: name });
export function TimeUp() {
  useStore();
  const left = limitLeft("time", 3),
    cont = () => {
      addTime(config.continueSeconds);
      sound.reveal();
      close();
    };
  return html`<${Top}/><${Popup} title=${t("TIME IS UP!")} cls="corner" top=${html`<${Pic} n="corgi_worry" h="104"/>`} onClose=${lose("timeup")} foot=${html`<${Hold}/>`}>
    <${Pic} n="b_alarm" h="104" cls="shake"/><p class="t-extrabold-24 brown">Get <em>+${config.continueSeconds}</em> sec!</p>
    <div class="row"><${Button} onClick=${() => pay(config.continuePrice, cont)}><${Pic} n="gem" h="34"/>${config.continuePrice}<//>${
      left > 0 &&
      html`<${Button} kind="green" ad onClick=${() =>
        watch(() => {
          useLimit("time");
          cont();
        })}>${t("Free")}<//>`
    }</div><//>`;
}
export function NoMoves() {
  useStore();
  const n = save.boosters.shuffle,
    b = config.boosters.shuffle;
  const go = () => {
      close();
      setTimeout(() => use("shuffle"), 220);
    },
    left = limitLeft("shuffle", 3);
  return html`<${Top}/><${Popup} title=${t("NO MORE MOVES")} cls="corner" top=${html`<${Pic} n="corgi_worry" h="104"/>`} onClose=${lose("nomoves")} foot=${html`<${Hold}/>`}>
    <${Pic} n="b_shuffle" h="104" cls="turn"/><p class="t-extrabold-18 brown">${t("Shuffle the board to keep playing")}</p>
    <div class="row">${
      n > 0
        ? html`<${Button} onClick=${go}>${t("Shuffle")} x${n}<//>`
        : html`<${Button} onClick=${() =>
            pay(b.price, () => {
              change((s) => s.boosters.shuffle++);
              go();
            })}><${Pic} n="gem" h="34"/>${b.price}<//>`
    }${
      n < 1 &&
      left > 0 &&
      html`<${Button} kind="green" ad onClick=${() =>
        watch(() => {
          useLimit("shuffle");
          change((s) => s.boosters.shuffle++);
          go();
        })}>${t("Free")}<//>`
    }</div><//>`;
}
export function Sure({ back, restart }) {
  useStore();
  const fresh = play.n === save.level;
  const yes = () => {
    close();
    giveUp(restart);
  };
  return html`<${Top}/><${Popup} title=${t("ARE YOU SURE?")} cls="corner" top=${html`<${Pic} n="corgi_cry" h="104"/>`} onClose=${() => swap(back)} foot=${html`<${Hold}/>`}
    head=${html`<p class="t-bold-16 brown pad">${t("You will lose your achievements!")}</p>`}>
    <div class="losses"><div><${Pic} n="h_heart_off" h="62"/><b class="t-extrabold-16">-1 life</b></div>${fresh && save.safe > 0 && html`<div><${Pic} n="safe_l" h="62"/><b class="t-extrabold-16">${save.safe}/3</b></div>`}${fresh && save.streak > 0 && save.level >= config.unlock.streak && html`<div><${Pic} n="lose_streak" h="62"/><b class="t-extrabold-16">${save.streak}</b></div>`}</div>
    <div class="row"><${Button} kind="red" onClick=${yes}>${t("Yes")}<//><${Button} kind="green" onClick=${() => swap(back)}>${t("No")}<//></div><//>`;
}
export function Pause() {
  useStore();
  const out = (restart) => () => {
    if (play.moved) swap("sure", { back: "pause", restart });
    else {
      const n = play.n,
        p = play.picks;
      change((s) =>
        p.forEach((x) => {
          s.boosters[x]++;
        }),
      );
      leave();
      if (restart) start(n);
      else go("home");
    }
  };
  return html`<${Top}/><${Popup} title=${t("PAUSE")} head=${html`<${Toggles}/>`} foot=${html`<${Hold}/>`}>
    <div class="stack"><${Button} onClick=${() => close()}>${t("Continue")}<//><${Button} onClick=${out(false)}>${t("Home")}<//><${Button} kind="red" onClick=${out(true)}>${t("Restart")}<//></div><//>`;
}
export function PowerUp({ id }) {
  useStore();
  const b = config.boosters[id],
    got = () => {
      change((s) => {
        s.boosters[id] += b.count;
      });
      sound.chest();
      close();
    };
  return html`<${Top}/><${Popup} title="POWER UP!" cls="corner" top=${html`<${Pic} n="corgi_tongue" h="112"/>`}><${Pic} n=${b.art} h="118" cls="float"/><p class="t-extrabold-18 brown">${b.text}</p>
    <${Button} onClick=${() => pay(b.price, got)}><${Pic} n="gem" h="34"/>${b.price}<//><//>`;
}
const NEWS = {
  bfly: ["Butterflies", "bfly_cluster", "Tap the butterflies to see what they hide, and collect them for the Butterfly Chest."],
  dispenser: ["Dispenser", null, "It gives one item at a time. The number shows how many are left."],
  ice: ["Frozen shelf", "ice2", "Every match nearby or far melts the ice by one. At zero the shelf is free."],
  gold: ["Golden Hourglass", "gtimer", "Tap it to add 15 seconds to the clock."],
  cage: ["Caged item", "cage1", "The item cannot move until you make the number of matches on its lock."],
};
export function News({ id, then }) {
  const b = config.boosters[id],
    n = NEWS[id],
    name = n
      ? n[0]
      : { magnet: "Magnet", hourglass: "Hourglass", shuffle: "Shuffle", wand: "Magic Wand", super: "Super Magnet", alarm: "Alarm Clock" }[
          id
        ];
  return html`<div class="scene"><${Ribbon}>${name}<//><p class="t-extrabold-18 white">${b ? "New booster unlocked!" : "Something new!"}</p><div class="glow"><${Pic} n="flare_gold" w="330" cls="flare"/>${id === "dispenser" ? html`<div class="disp-art"><i></i><i></i><i></i><b class="t-extrabold-24">3</b></div>` : html`<${Pic} n=${b ? b.art : n[1]} h="150" cls="float"/>`}</div><p class="t-extrabold-18 white wide">${b ? b.text : n[2]}</p><${Button} size="xl" onClick=${() => {
    close();
    if (then) setTimeout(then, 200);
  }}>${t("Continue")}<//></div>`;
}
export function LastChance({ home }) {
  useStore();
  const left = limitLeft("shield", 2),
    streak = save.streak;
  const keep = (n) => () => {
    change((s) => {
      s.shields = Math.min(3, s.shields + n) - 1;
    });
    close();
    home();
    open("protected");
  };
  return html`<${Top} shields/><div class="scene last"><${Close} onClick=${() => {
    dropStreak();
    close();
    home();
  }}/><${Ribbon} tone="blue">Last Chance!<//><div class="lastart"><${Pic} n="wing" w="104" cls="wl"/><${Pic} n="wing" w="104" cls="wr"/><${Pic} n=${streakArt()} h="116"/><span class="lose"><${Pic} n="lose_streak" h="62"/><b class="t-extrabold-20 out">${streak}</b></span></div>
    <p class="t-extrabold-18 white wide">Protect your reward and keep your streak of ${streak}.</p>
    <div class="row"><${Button} onClick=${() => pay(config.shields.price, keep(3))}><${Pic} n="shield_pop" h="42"/><small class="t-extrabold-18">+3</small><${Pic} n="gem" h="30"/>${config.shields.price}<//>${
      left > 0 &&
      html`<${Button} kind="green" ad onClick=${() =>
        watch(() => {
          useLimit("shield");
          keep(1)();
        })}><${Pic} n="shield_pop" h="42"/><small class="t-extrabold-18">+1</small>${t("Free")}<//>`
    }</div></div>`;
}
export const streakArt = () =>
  save.streakTaken < 1 && save.streak < config.streakStep
    ? "carton"
    : `c${Math.floor(Math.min(19, save.streakTaken) / 4) + 1}${"abcd"[Math.min(19, save.streakTaken) % 4]}`;
export function Protected() {
  useEffect(() => {
    sound.chest();
    const i = setTimeout(() => close("protected"), 3500);
    return () => clearTimeout(i);
  }, []);
  return html`<div class="scene" onClick=${() => close("protected")}><h2 class="t-extrabold-36 white">Protected!</h2><div class="glow"><${Pic} n="flare_gold" w="380" cls="flare"/><${Pic} n="shield_l" h="230" cls="float"/></div><p class="t-extrabold-18 white wide">A shield kept your streak of ${save.streak}. ${save.shields} left.</p><p class="t-extrabold-18 white">Tap to continue</p></div>`;
}
export function Ad({ then }) {
  const [n, set] = useState(4);
  useEffect(() => {
    const i = setInterval(() => set((x) => x - 1), 1000);
    return () => clearInterval(i);
  }, []);
  return html`<div class="adview"><span class="t-extrabold-16">${n > 0 ? `Reward in ${n}` : "Reward ready"}</span><${Pic} n="corgi_hat" h="250" cls="float"/><h2 class="t-extrabold-28">Ad break</h2><p class="t-bold-16">A video ad plays here in the released game.</p><${Button} kind="green" disabled=${n > 0} onClick=${() => {
    close("ad");
    then();
  }}>${n > 0 ? n : t("Continue")}<//></div>`;
}
