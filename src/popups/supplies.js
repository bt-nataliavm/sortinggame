/* Getting more of something: lives, shields, gems, and the stand-in for a store purchase. */
import { html, Popup, Button, Pic, Gems, t, useStore, useTick, mmss } from "../ui/kit.js";
import { config } from "../core/config.js";
import { save, change, isInfinite, nextLife, limitLeft, useLimit } from "../core/save.js";
import { ui, close, tab } from "../core/ui.js";
import { pay, watch } from "./flow.js";
import { sound } from "../core/sound.js";
import { GemPack } from "../screens/shop.js";

export function Lives() {
  useStore();
  useTick();
  const full = save.lives >= config.lives.max || isInfinite(),
    left = limitLeft("life", 2);
  return html`<div class="pop-status"><${Gems}/></div><${Popup} title=${t("More Lives!")} tone="purple" ribbon=${true} head=${html`<div class="heartbig"><${Pic} n=${save.lives ? "heart_l" : "heart_gray"} h="96"/><b class="t-extrabold-36 out">${isInfinite() ? "∞" : save.lives}</b></div><p class="t-extrabold-18 brown">${full ? "You have all your lives" : `Next in: ${mmss(nextLife() / 1000)}`}</p>`}>
    <div class="stack"><${Button} kind="green" ad cls="split" disabled=${full || left < 1} onClick=${() =>
      watch(() => {
        useLimit("life");
        change((s) => {
          s.lives = Math.min(5, s.lives + 1);
        });
        sound.chest();
      })}><span class="ph"><${Pic} n="heart_pop" h="54"/><u class="t-extrabold-18">+1</u></span><span>${t("Free")}<small class="t-bold-12">Left today: ${left}</small></span><//>
    <${Button} cls="split" disabled=${full} onClick=${() =>
      pay(config.lives.price, () => {
        change((s) => {
          s.lives = 5;
          s.livesAt = 0;
        });
        sound.chest();
        close();
      })}><span class="ph"><${Pic} n="heart_pop" h="54"/><u class="t-extrabold-18">+${5 - save.lives || 5}</u></span><span class="cost"><${Pic} n="gem" h="34"/>${config.lives.price}</span><//></div><//>`;
}
export function ShieldsPop() {
  useStore();
  const full = save.shields >= 3,
    left = limitLeft("shield", 2);
  return html`<div class="pop-status"><${Gems}/></div><${Popup} title=${t("Get Shields")} ribbon=${true} head=${html`<div class="heartbig"><${Pic} n="shield_l" h="112"/><b class="t-extrabold-28 out">${save.shields}/3</b></div>`}><p class="t-bold-16 brown">A shield saves your Streak Chest when you lose a level.</p>
    <div class="row"><${Button} disabled=${full} onClick=${() =>
      pay(config.shields.price, () => {
        change((s) => {
          s.shields = 3;
        });
        sound.chest();
      })}><${Pic} n="gem" h="32"/>${config.shields.price}<//><${Button} kind="green" ad disabled=${full || left < 1} onClick=${() =>
      watch(() => {
        useLimit("shield");
        change((s) => {
          s.shields++;
        });
        sound.chest();
      })}>${t("Free")}<//></div><//>`;
}
export function GemsPop() {
  useStore();
  return html`<div class="pop-status"><${Gems} onClick=${() => {}}/></div><${Popup} title="GET GEMS" cls="gemspop"><div class="packs">${[0, 1, 2].map((i) => html`<${GemPack} i=${i}/>`)}</div><${Button} size="s" onClick=${() => {
    const g = ui.screen === "game";
    if (!g) {
      tab("shop");
    } else close();
  }}>${ui.screen === "game" ? t("Continue") : t("SHOP")}<//><//>`;
}
export const Buy = ({ name, price, then }) =>
  html`<${Popup} title="TEST PURCHASE"><${Pic} n="sh_g3" h="110"/><p class="t-extrabold-18 brown">${name}</p><p class="t-bold-14 brown">In the released game the store asks for ${price} here. In this version it is free: no payment is taken.</p><${Button} kind="green" onClick=${() => {
    close();
    then();
  }}>Get it<//><//>`;
