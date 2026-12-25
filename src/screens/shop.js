import { html, Pic, Button, Gems, Shields, Hearts, Reward, t, useStore, Popup } from "../ui/kit.js";
import { save, change, limitLeft, useLimit } from "../core/save.js";
import { open, close } from "../core/ui.js";
import { watch, reward, openPacks } from "../popups/flow.js";

/* the pack's tier, its price in gems */
const CARD_PACKS = [
  [1, 20],
  [3, 50],
  [5, 120],
];
const PACKS = [
  { n: 9, art: "sh_g1", free: 1 },
  { n: 99, art: "sh_g2", price: "$0.99" },
  { n: 299, art: "sh_g3", price: "$2.99" },
  { n: 499, art: "sh_g4", price: "$4.99" },
  { n: 999, art: "sh_g5", price: "$8.99" },
  { n: 2500, art: "sh_g6", price: "$19.99" },
];
const then = () => {};
const buy = (name, price, r, more) => () =>
  open("buy", {
    name,
    price,
    then: () => {
      if (more) more();
      reward({ title: name, art: "giftbox", open: "giftbox", reward: r }, then);
    },
  });
export function GemPack({ i }) {
  const p = PACKS[i],
    left = limitLeft("gems", 2);
  return html`<div class="gempack"><${Pic} n=${p.art} h="62"/><b class="t-extrabold-24 out">${p.n}</b>${
    p.free
      ? html`<${Button} kind="green" size="xs" ad disabled=${left < 1} onClick=${() =>
          watch(() => {
            useLimit("gems");
            reward({ title: "Free gems", reward: { gems: p.n } }, then);
          })}>${left ? t("Free") : "Tomorrow"}<//>`
      : html`<${Button} kind="green" size="xs" onClick=${buy(`${p.n} gems`, p.price, { gems: p.n })}>${p.price}<//>`
  }</div>`;
}
const Offer = ({ name, price, r, tone, art, tag, more }) =>
  html`<section class=${`offer ${tone}`}><div class="offer-in">${art}<${Reward} r=${r} size="42"/></div><footer><h3 class="t-extrabold-20 out">${name}</h3><${Button} kind="green" size="s" onClick=${buy(name, price, r, more)}>${price}<//></footer>${tag && html`<span class="hot t-extrabold-14">${tag}</span>`}</section>`;
export function Shop() {
  useStore();
  return html`<div class="tabscreen shop"><header class="tophead"><${Shields}/><${Gems}/><${Hearts}/></header><div class="scroll">
    <${Offer} name="Starter Pack" price="$0.99" tone="orange" r=${{ gems: 200, alarm: 2, magnet: 2, infinite: 15 }} art=${html`<${Pic} n="sh_pil_p" w="104"/>`}/>
    <${Offer} name="All You Need Pack" price="$4.99" tone="sky" tag="HOT!" r=${{ gems: 500, super: 3, wand: 3, shuffle: 3 }} art=${html`<${Pic} n="sh_pil_k" h="96"/>`}/>
    ${
      !save.noAds &&
      html`<${Offer} name="No Ads Pack" price="$3.99" tone="purple" r=${{ gems: 100, hourglass: 3, super: 1 }} more=${() =>
        change((s) => {
          s.noAds = true;
        })} art=${html`<${Pic} n="sh_noads" h="88"/>`}/>`
    }
    <h2 class="t-extrabold-20 white">Gem Packs</h2><div class="packs">${PACKS.map((_, i) => html`<${GemPack} i=${i}/>`)}</div>
    <h2 class="t-extrabold-20 white">Card Packs</h2><div class="packs">${CARD_PACKS.map(
      ([p, price]) =>
        html`<div class="gempack"><${Pic} n=${`pack${p}`} h="88"/><${Button} kind="gold" size="xs" onClick=${() => {
          if (save.gems < price) return open("gems");
          change((s) => {
            s.gems -= price;
            s.packs.push(p);
          });
          openPacks(then);
        }}><${Pic} n="gem" h="22"/>${price}<//></div>`,
    )}</div>
    <p class="t-bold-12 white note">Prices are examples. No payment is taken in this version.</p></div></div>`;
}
export function NoAds() {
  return html`<${Popup} title="No Ads" ribbon="purple"><${Pic} n="sh_noads" h="130"/><p class="t-bold-16 brown">Remove ad breaks and get every free offer at once, plus these extras:</p><${Reward} r=${{ gems: 100, hourglass: 3, super: 1 }} size="52"/><${Button} kind="green" onClick=${() => {
    close();
    buy("No Ads Pack", "$3.99", { gems: 100, hourglass: 3, super: 1 }, () =>
      change((s) => {
        s.noAds = true;
      }),
    )();
  }}>$3.99<//><//>`;
}
