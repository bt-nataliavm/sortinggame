import { html, Pic, Bar, Button, Close, Ribbon, Reward, tap, t, useStore } from "../ui/kit.js";
import { useState } from "../../vendor/htm-preact.js";
import { config, CHAPTERS } from "../core/config.js";
import { save, change } from "../core/save.js";
import { open } from "../core/ui.js";
import { SETS, ALBUM, TOTAL_CARDS } from "../data/cards.js";
import { setCount } from "../popups/cards.js";
import { reward } from "../popups/flow.js";
import { levelDef } from "../game/play.js";

export function Collections() {
  useStore();
  const [at, set] = useState("album"),
    lock = save.level < config.unlock.cards;
  return html`<div class="tabscreen coll"><header class="tophead tabs"><button class=${at === "album" ? "on" : ""} onClick=${tap(() => set("album"))}><span class="t-extrabold-18">Cards</span></button><button class=${at === "chapters" ? "on" : ""} onClick=${tap(() => set("chapters"))}><span class="t-extrabold-18">Chapters</span></button></header>${at === "album" ? (lock ? html`<div class="empty"><${Pic} n="collicon" w="110"/><p class="t-extrabold-20 white">Cards open at level ${config.unlock.cards}</p></div>` : html`<${Album}/>`) : html`<${ChapterList}/>`}</div>`;
}
const GRAND = { gems: 999, wand: 5, infinite: 120 };
function Album() {
  const n = Object.keys(save.cards).length;
  return html`<div class="scroll album"><div class="abanner"><${Pic} n="albumbanner" w="393" cls="abg"/><${Ribbon} tone="red" w="280">${ALBUM}<//><span class="tag t-extrabold-14">Grand prize</span><${Reward} r=${GRAND} size="54"/></div><div class="abar"><${Bar} value=${n} max=${TOTAL_CARDS} w="280" h="30" tone="pink" icon="collicon"/>${
    n >= TOTAL_CARDS &&
    !save.seen.album &&
    html`<${Button} kind="green" size="xs" onClick=${() => {
      change((s) => {
        s.seen.album = 1;
      });
      reward({ title: ALBUM, art: "giftbox", open: "giftbox", reward: GRAND }, () => {});
    }}>${t("Claim")}<//>`
  }</div>
    <div class="books">${SETS.map((s) => {
      const c = setCount(s),
        fresh = s.cards.some((_, i) => save.newCards[`${s.id}-${i}`]),
        done = save.setsDone.includes(s.id);
      return html`<button class="bk" onClick=${tap(() => open("cardset", { id: s.id }))}><b class="t-extrabold-12">${s.name}</b><span class="bk-pic" style=${`background-image:url(art/cards/books.webp);background-position:${(s.id % 5) * 25}% ${Math.floor(s.id / 5) * 50}%`}></span>${done ? html`<${Pic} n="check" w="28" cls="ok"/>` : html`<${Bar} value=${c} max=${s.cards.length} w="76" h="19"/>`}${(fresh || (c === s.cards.length && !done)) && html`<i class="dot">!</i>`}</button>`;
    })}</div></div>`;
}
export function ChapterList() {
  const [open1, set] = useState(-1),
    per = config.perChapter;
  return html`<div class="scroll chapters">${CHAPTERS.map((c, i) => {
    const first = i * per + 1,
      on = save.level >= first,
      done = Math.max(0, Math.min(per, save.level - first));
    return html`<section key=${i}><h2 class="t-extrabold-18 white">Chapter ${i + 1}: ${c.name}</h2><button class=${`chcard ${on ? "" : "off"}`} style=${`background-image:url(art/bg/h${i + 1}.webp)`} onClick=${tap(() => on && set(open1 === i ? -1 : i))}>${on ? html`<${Bar} value=${done} max=${per} w="170" h="28" end=${done < per ? "giftbox" : null}/>` : html`<b class="t-extrabold-18 out">Unlocks<br/>at level ${first}</b>`}</button>
    ${
      open1 === i &&
      html`<div class="lvls">${[...Array(per)].map((_, j) => {
        const n = first + j,
          d = levelDef(n).diff;
        return html`<button class=${`${d} ${n > save.level ? "no" : ""}`} disabled=${n > save.level} aria-label=${`Level ${n}`} onClick=${tap(() => open("pre", { level: n }))}><b class="t-extrabold-20 out">${n}</b>${n < save.level && html`<${Pic} n="check" w="20"/>`}</button>`;
      })}</div>`
    }</section>`;
  })}</div>`;
}
export const Chapters = () =>
  html`<div class="full coll"><header class="tophead"><h2 class="t-extrabold-24 out">CHAPTERS</h2><${Close}/></header><${ChapterList}/></div>`;
