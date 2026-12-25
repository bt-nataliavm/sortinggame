/* The card album: a card, a set, and opening a pack. */
import { html, Button, Pic, Bar, Close, Ribbon, Reward, t, tap, useStore } from "../ui/kit.js";
import { useState, useEffect, useRef } from "../../vendor/htm-preact.js";
import { save, change } from "../core/save.js";
import { close, swap } from "../core/ui.js";
import { drawPack, PACKS } from "../core/rewards.js";
import { SETS, rarity } from "../data/cards.js";
import { reward, homeNext } from "./flow.js";
import { sound, buzz } from "../core/sound.js";
import { boom, sparkle } from "../game/vfx.js";

const Star5 = ({ n }) => html`<span class="r5">${[...Array(n)].map(() => html`<${Pic} n="star" w="13"/>`)}</span>`;
export function Card({ set, c, w = 88 }) {
  const id = `${set}-${c}`,
    n = save.cards[id] || 0,
    f = w / 88,
    name = SETS[set].cards[c];
  return html`<div class=${`card ${n ? "" : "miss"}`} style=${`zoom:${f}`}><div class="card-pic" style=${`background-image:url(art/cards/s${set + 1}.webp);background-position:${(c % 3) * 50}% ${Math.floor(c / 3) * 50}%`}></div><${Star5} n=${rarity(set, c)}/><b class="t-extrabold-11">${name}</b>${n > 1 && html`<u class="t-extrabold-12">+${n - 1}</u>`}${save.newCards[id] && html`<em class="t-extrabold-11">NEW</em>`}</div>`;
}
export const setCount = (s) => s.cards.filter((_, c) => save.cards[`${s.id}-${c}`]).length;
export const setReward = (i) => ({ gems: 30 + i * 5, [["magnet", "super", "wand", "alarm", "shuffle"][i % 5]]: 1 });
export function CardSet({ id }) {
  useStore();
  const s = SETS[id],
    n = setCount(s),
    all = n === s.cards.length,
    done = save.setsDone.includes(id);
  useEffect(
    () => () =>
      change((v) => {
        s.cards.forEach((_, c) => delete v.newCards[`${id}-${c}`]);
      }),
    [id],
  );
  const to = (d) => () => swap("cardset", { id: (id + d + 15) % 15 });
  return html`<div class="setview"><${Close}/><div class="book"><header><div class="sbook" style=${`background-image:url(art/cards/books.webp);background-position:${(id % 5) * 25}% ${Math.floor(id / 5) * 50}%`}></div><div class="sinfo"><h2 class="t-extrabold-18">${s.name}</h2>${done ? html`<p class="t-extrabold-16">All cards are collected! <${Pic} n="check" w="24"/></p>` : html`<${Reward} r=${setReward(id)} size="36"/><${Bar} value=${n} max=${s.cards.length} w="130" h="22"/>`}</div></header>
    <div class="cards">${s.cards.map((_, c) => html`<${Card} set=${id} c=${c} key=${c}/>`)}</div>${
      all &&
      !done &&
      html`<${Button} kind="green" size="s" onClick=${() => {
        change((v) => {
          v.setsDone.push(id);
        });
        reward({ title: s.name, art: "giftbox", open: "giftbox", reward: setReward(id) }, () => {});
      }}>${t("Claim")}<//>`
    }</div>
    <nav><button aria-label="Previous set" onClick=${tap(to(-1))}>‹</button><b class="t-extrabold-20 white">${id + 1}/15</b><button aria-label="Next set" onClick=${tap(to(1))}>›</button></nav></div>`;
}
/** Swipe or tap to tear the pack; the cards come one after another. */
export function Pack({ tier, then, cards: fixed }) {
  const [step, set] = useState(fixed ? 2 : 0),
    [cards] = useState(() => fixed || drawPack(tier)),
    [fresh, setFresh] = useState({}),
    busy = useRef(false);
  const rip = () => {
    if (busy.current || step) return;
    busy.current = true;
    sound.rip();
    buzz([20, 20, 40]);
    set(1);
    boom(0.42);
    const f = {};
    change((s) => {
      s.packs.shift();
      cards.forEach((c) => {
        if (!s.cards[c.id]) {
          f[c.id] = 1;
          s.newCards[c.id] = 1;
        }
        s.cards[c.id] = (s.cards[c.id] || 0) + 1;
      });
    });
    setFresh(f);
    setTimeout(() => {
      set(2);
      cards.forEach((c, i) =>
        setTimeout(() => {
          sound.card();
          if (c.r >= 4) sparkle(196, 360, 14, 110);
        }, i * 160),
      );
    }, 520);
  };
  const end = () => {
    close("pack");
    setTimeout(() => (then ? then() : homeNext()), 200);
  };
  return html`<div class="scene packview"><${Ribbon}>${PACKS[tier]}<//>${step < 2 ? html`<div class="glow" onClick=${rip}><${Pic} n="flare_gold" w="380" cls="flare"/><${Pic} n=${`pack${tier}`} h="290" cls=${step ? "ripped" : "wobble"}/></div><p class="t-extrabold-18 white">${tier + 1} cards inside</p><${Button} size="xl" onClick=${rip}>Open<//>` : html`<div class=${`dealt n${cards.length}`}>${cards.map((c, i) => html`<div class="deal" style=${`--i:${i}`} key=${c.id}><${Card} set=${c.set} c=${c.c}/><small class="t-extrabold-12">${fresh[c.id] ? "New card!" : SETS[c.set].name}</small></div>`)}</div><${Button} size="xl" onClick=${end}>${t("Continue")}<//>`}</div>`;
}
