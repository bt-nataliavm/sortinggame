/* Chests and rewards: the star, butterfly and streak chests, what comes out of one, and the trip to a new chapter. */
import { html, Popup, Button, Pic, Bar, Close, Ribbon, Reward, t, tap, useStore } from "../ui/kit.js";
import { useState, useEffect, useRef } from "../../vendor/htm-preact.js";
import { config, CHAPTERS } from "../core/config.js";
import { save, change, still } from "../core/save.js";
import { close } from "../core/ui.js";
import { give, parts, STREAK, BFLY, starReward } from "../core/rewards.js";
import { watch, reward, homeNext, claimStars, claimBfly, bflyGoal } from "./flow.js";
import { sound, buzz } from "../core/sound.js";
import { boom, confetti } from "../game/vfx.js";

export function StarChest() {
  useStore();
  const g = config.starChest,
    full = save.stars >= g;
  return html`<div class="scene"><${Close}/><${Ribbon}>${t("Star Chest")}<//><${Bar} value=${Math.min(save.stars, g)} text=${`${save.stars}/${g}`} max=${g} icon="star" w="180" h="34"/><div class="glow"><${Pic} n="flare_pink" w="340" cls="flare"/><${Pic} n="chest_star_l" h="260" cls=${full ? "wobble" : "float"}/></div><${Reward} r=${starReward(save.starStep)} size="46"/><p class="t-extrabold-18 white">Match items to collect stars!</p><${Button} size="xl" onClick=${() => {
    close();
    if (full) claimStars();
  }}>${full ? t("Claim") : t("Continue")}<//></div>`;
}
export function BflyChest() {
  useStore();
  const at = save.bflyStep % BFLY.length,
    g = bflyGoal(),
    full = save.bfly >= g,
    list = useRef();
  useEffect(() => {
    const n = list.current && list.current.querySelector(".now");
    if (n) list.current.scrollTop = n.offsetTop - 90;
  }, []);
  return html`<${Popup} title=${t("Butterfly Chest")} tone="blue" ribbon="purple" cls="bflypop" head=${html`<${Pic} n="pillow" w="170" cls="under"/><${Pic} n="chest_bfly" h="112" cls="float"/>`}>
    <div class="ladder" ref=${list}>${BFLY.map((r, i) => html`<div class=${`rung ${i < at ? "done" : i === at ? "now" : ""}`}>${i < at ? html`<${Pic} n="check" w="44"/>` : html`<${Reward} r=${r} size="46"/>`}${i === at ? html`<${Bar} value=${Math.min(g, save.bfly)} text=${`${save.bfly}/${g}`} max=${g} icon="butterfly" tone="pink" w="130" h="24"/>` : html`<span class="tag t-extrabold-14">Reward ${i + 1}</span>`}</div>`).reverse()}</div>
    ${
      full &&
      html`<${Button} kind="green" size="s" onClick=${() => {
        close();
        claimBfly();
      }}>${t("Claim")}<//>`
    }<//>`;
}
/** A chest opens and its things fly out in a ring. */
export function RewardView({ title, art, open: opened, reward: r, then }) {
  const [step, set] = useState(still ? 2 : art ? 0 : 1),
    [dbl, setDbl] = useState(false),
    ps = parts(r, dbl ? 2 : 1);
  useEffect(() => {
    if (still) return;
    if (!art) {
      sound.chest();
      boom();
      set(2);
      return;
    }
    const a = setTimeout(() => {
        sound.chest();
        buzz([30, 40, 30]);
        set(1);
        boom(0.62);
      }, 900),
      b = setTimeout(() => set(2), 1250);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);
  const end = () => {
    close("reward");
    setTimeout(then || homeNext, 200);
  };
  return html`<div class="scene rewardview"><${Ribbon}>${title}<//><div class=${`ring n${ps.length} ${step > 0 ? "out-now" : ""}`}><${Pic} n="flare_gold" w="360" cls="flare"/>${step > 0 && ps.map((p, i) => html`<div class="ring-item" key=${p.id} style=${`--i:${i}`}><div class="rw-pic"><${Pic} n=${p.art} h=${ps.length === 1 ? 140 : 88}/>${p.id === "infinite" && html`<em class="t-extrabold-36">∞</em>`}</div><b class="t-extrabold-20 out">${p.label}</b><small class="t-extrabold-14">${p.name}</small></div>`)}</div>
    ${art && html`<div class=${`rchest ${step ? "opened" : "wobble"}`}><${Pic} n="pillow" w="190" cls="under"/><${Pic} n=${step ? opened || art : art} h=${step ? 118 : 150}/></div>`}
    <div class=${`after ${step > 1 ? "on" : ""}`}>${
      !dbl &&
      html`<${Button} kind="green" size="xl" ad onClick=${() =>
        watch(() => {
          setDbl(true);
          give(r);
          sound.chest();
          boom(0.35);
        })}>Double All<//>`
    }${dbl ? html`<${Button} size="xl" onClick=${end}>${t("Continue")}<//>` : html`<button class="link white t-extrabold-18" onClick=${tap(end)}>${t("Continue")}</button>`}</div></div>`;
}
export function StreakLadder() {
  useStore();
  const at = Math.min(19, save.streakTaken),
    ref = useRef(),
    step = config.streakStep;
  useEffect(() => {
    const n = ref.current.querySelector(".now");
    if (n) ref.current.scrollTop = n.offsetTop - Math.max(64, (ref.current.clientHeight - n.offsetHeight) / 2);
  }, []);
  return html`<div class="full streakfull"><header><h2 class="t-extrabold-24 out">STREAK CHEST</h2><${Close}/><div class="best t-extrabold-20"><span>Best: </span><${Pic} n="fire" h="28"/>${save.best}</div></header>
    <div class="steps" ref=${ref}>${STREAK.map((c, i) => html`<div class=${`st ${i < at ? "done" : i === at ? "now" : "later"}`}><b class="t-extrabold-18">${c.name}</b><${Pic} n=${i < at ? c.open : c.art} h="96"/><div class="ped"><${Pic} n="podium" w="150"/><span class="t-extrabold-16">${i < at ? html`<${Pic} n="check" w="24"/>` : i === at ? html`<${Pic} n="fire" h="24"/>${Math.min(step, Math.max(0, save.streak - i * step))}/${step}` : html`<${Pic} n="lock_a" h="22"/>`}</span></div></div>`).reverse()}</div>
    <footer><p class="t-extrabold-16 white">Win levels on the first try to open and upgrade your Streak Chest!</p><${Button} size="xl" onClick=${() => close()}>${t("Continue")}<//></footer></div>`;
}
export function Chapter({ to }) {
  const [step, set] = useState(0),
    c = CHAPTERS[Math.min(to, 9)],
    last = to > 9,
    r = { gems: 30, pack: Math.min(5, 1 + Math.floor(to / 2)), infinite: 15 };
  useEffect(() => {
    if (still) return;
    sound.win();
    confetti();
  }, []);
  const next = () => {
    sound.travel();
    set(1);
    setTimeout(() => {
      sound.chest();
      boom(0.5);
    }, 350);
  };
  const done = () => {
    change((s) => {
      s.chapterGift = 0;
    });
    close("chapter");
    reward({ title: last ? "Grand Tour!" : `Chapter ${to + 1}`, art: "giftbox", open: "giftbox", reward: r });
  };
  return html`<div class="scene chapterview">${step === 0 ? html`<${Ribbon} tone="blue">Chapter ${to} done!<//><div class="glow"><${Pic} n="flare_gold" w="390" cls="flare"/><${Pic} n="corgi_glasses" h="260" cls="float"/></div><p class="t-extrabold-20 white wide">${last ? "You finished all 50 levels. What a journey!" : "Time to travel. Your ticket is here!"}</p><${Button} size="xl" onClick=${last ? done : next}>${last ? t("Claim") : "Let's go"}<//>` : html`<${Ribbon} tone="blue">${c.place}<//><div class="trip" style=${`background-image:url(art/bg/h${to + 1}.webp)`}><${Pic} n="ticket" w="250" cls="ticket"/></div><${Pic} n="corgi_case" w="230" cls="case"/><p class="t-extrabold-24 white">Chapter ${to + 1}: ${c.name}</p><${Button} size="xl" kind="green" onClick=${done}>Unlock<//>`}</div>`;
}
