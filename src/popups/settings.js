/* The settings and their pages, rating, and the "locked" note. */
import { html, Popup, Button, Pic, Toggles, t, tap, useStore } from "../ui/kit.js";
import { useState } from "../../vendor/htm-preact.js";
import { save, change, reset } from "../core/save.js";
import { open, close, go } from "../core/ui.js";
import { homeNext } from "./flow.js";
import { LANGS } from "../core/i18n.js";
import { sound } from "../core/sound.js";

const Row = ({ icon, text, onClick, end = "›" }) =>
  html`<button class="setrow" onClick=${tap(onClick)}><${Pic} n=${icon} h="26"/><span class="t-extrabold-18">${text}</span><i class="t-extrabold-24">${end}</i></button>`;
export function Settings() {
  useStore();
  return html`<${Popup} title=${t("SETTINGS")}><${Toggles}/><div class="rows"><${Row} icon="i_lang" text=${t("Languages")} onClick=${() => open("languages")}/><${Row} icon="i_privacy" text="Privacy Policy" onClick=${() => open("text", { id: "privacy" })}/><${Row} icon="i_terms" text="Terms And Conditions" onClick=${() => open("text", { id: "terms" })}/><${Row} icon="i_rules" text="Consent Form" onClick=${() => open("text", { id: "consent" })}/><${Row} icon="i_contacts" text=${t("Support")} onClick=${() => open("support")}/></div><button class="link t-bold-14" onClick=${tap(() => open("resetgame"))}>Reset progress</button><small class="t-bold-12 brown">1.0.0</small><//>`;
}
export const Reset = () =>
  html`<${Popup} title="RESET PROGRESS?" cls="corner" top=${html`<${Pic} n="corgi_cry" h="104"/>`}><p class="t-bold-16 brown">This clears your levels, gems and cards on this device. It cannot be undone.</p><div class="row"><${Button} kind="red" onClick=${() => {
    reset();
    go("home");
  }}>${t("Yes")}<//><${Button} kind="green" onClick=${() => close()}>${t("No")}<//></div><//>`;
export function Languages() {
  useStore();
  return html`<${Popup} title=${t("Languages")}><div class="langs">${LANGS.map(
    ([id, name]) =>
      html`<button class=${save.settings.lang === id ? "on" : ""} onClick=${tap(() => {
        change((s) => {
          s.settings.lang = id;
        });
        document.documentElement.lang = id;
      })}><span class="t-extrabold-18">${name}</span>${save.settings.lang === id && html`<${Pic} n="check" w="26"/>`}</button>`,
  )}</div><//>`;
}
const TEXTS = {
  privacy: [
    "Privacy Policy",
    [
      "This version of the game keeps your progress on this device only: levels, gems, cards and settings.",
      "It has no account, sends nothing to a server and shows no real ads.",
      "Clearing your browser's data for this page removes your progress.",
    ],
  ],
  terms: [
    "Terms",
    [
      "This is a playable version of the game for review.",
      "Purchases are simulated. No payment is taken, and gems have no value outside the game.",
      "The final terms replace this text before release.",
    ],
  ],
  consent: [
    "Consent Form",
    ["The released game will ask here how ads may use your data.", "This version collects no data, so there is nothing to choose."],
  ],
};
export const Text = ({ id }) =>
  html`<${Popup} title=${TEXTS[id][0]}><div class="longtext">${TEXTS[id][1].map((x) => html`<p class="t-bold-16">${x}</p>`)}</div><${Button} onClick=${() => close()}>OK<//><//>`;
export function Support() {
  const [msg, set] = useState(""),
    [sent, done] = useState(false);
  return html`<${Popup} title=${t("Support")} cls="corner" top=${html`<${Pic} n="corgi_tongue" h="104"/>`}>${
    sent
      ? html`<${Pic} n="corgi_love" h="110"/><p class="t-extrabold-18 brown">Thank you! Your note is saved on this device. The released game will send it to the team.</p><${Button} onClick=${() => close()}>OK<//>`
      : html`<p class="t-bold-16 brown">What can we help with?</p><textarea class="t-bold-16" rows="4" aria-label="Your message" placeholder="Write here" value=${msg} onInput=${(e) => set(e.target.value)}></textarea><${Button} kind="green" disabled=${!msg.trim()} onClick=${() => {
          change((s) => {
            s.support = msg;
          });
          done(true);
        }}>Send<//>`
  }<//>`;
}
export function Rate() {
  const [n, set] = useState(0);
  return html`<${Popup} title="ENJOYING IT?" cls="corner" top=${html`<${Pic} n="corgi_love" h="104"/>`}><p class="t-bold-16 brown">${n ? "Thank you!" : "Tap a star to rate it."}</p><div class="stars5">${[1, 2, 3, 4, 5].map(
    (i) =>
      html`<button aria-label=${`${i} stars`} class=${i <= n ? "on" : ""} onClick=${tap(() => {
        set(i);
        sound.star();
      })}><${Pic} n="star" w="50"/></button>`,
  )}</div><${Button} disabled=${!n} onClick=${() => {
    close();
    homeNext();
  }}>${t("Continue")}<//><//>`;
}
export const Locked = ({ text }) =>
  html`<${Popup} title="LOCKED"><${Pic} n="corgi_worry" h="110"/><p class="t-extrabold-18 brown">${text}</p><${Button} onClick=${() => close()}>OK<//><//>`;
