/* The interface kit: each exported function is one component, used on every screen. */
import { html, useEffect, useState } from "../../vendor/htm-preact.js";
import { SIZES } from "../data/art-sizes.js";
import { save, change, onSave, isInfinite, nextLife, still } from "../core/save.js";
import { onUi, open, close } from "../core/ui.js";
import { config } from "../core/config.js";
import { t } from "../core/i18n.js";
import { sound, buzz } from "../core/sound.js";
import { parts } from "../core/rewards.js";
export { html };

/** draw again when the save or what is on show changes */
export function useStore(...on) {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set((n) => n + 1);
    const off = (on.length ? on : [onSave, onUi]).map((s) => s(f));
    return () => off.forEach((o) => o());
  }, []);
}
export function useTick(ms = 1000) {
  const [, set] = useState(0);
  useEffect(() => {
    if (still) return;
    const i = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(i);
  }, []);
}
export const tap = (f, quiet) => (e) => {
  e.stopPropagation();
  if (!quiet) sound.tap();
  buzz(8);
  if (f) f(e);
};

export function Pic({ n, w, h, cls = "", style = "" }) {
  const s = SIZES[n] || [1, 1],
    W = +w || (h * s[0]) / s[1],
    H = +h || (w * s[1]) / s[0];
  return html`<img class=${"pic " + cls} src=${`art/ui/${n}.webp`} alt="" draggable=${false} width=${Math.round(W)} height=${Math.round(H)} style=${`width:${W.toFixed(1)}px;height:${H.toFixed(1)}px;${style}`} />`;
}
/** Kind: gold (main), green (free, buy), purple, red. ad: the film-strip tag. */
export function Button({ kind = "gold", size = "l", ad, onClick, disabled, children, cls = "", label }) {
  return html`<button class=${`btn ${kind} ${size} ${cls}`} disabled=${disabled} aria-label=${label} onClick=${tap(onClick)}><span class="btn-face ${size === "s" ? "t-extrabold-18" : size === "xs" ? "t-extrabold-16" : "t-extrabold-28"}">${children}</span>${ad && !save.noAds && html`<${Pic} n="ads" w=${size === "xs" ? 28 : 40} cls="btn-ad"/>`}</button>`;
}
export const Round = ({ art, icon, off, onClick, label, size = 62, w }) =>
  html`<button class="round" aria-label=${label} aria-pressed=${off === undefined ? undefined : !off} onClick=${tap(onClick)} style=${`width:${size}px;height:${size * 1.02}px;background-image:url(art/ui/${off ? "menu_gray" : "menu_blue"}.webp)${off ? ";background-size:93% 95%" : ""}`}>${art && html`<${Pic} n=${art} w=${w || size * 0.44}/>`}${icon}</button>`;
/** a white line icon over a round picture */
export const Glyph = ({ d, w = 24 }) => html`<svg class="glyph" viewBox="0 0 24 24" width=${w} height=${w}><path d=${d}/></svg>`;
export const Close = ({ onClick, cls = "" }) =>
  html`<button class=${"close " + cls} aria-label="Close" onClick=${tap(onClick || (() => close()))}><${Pic} n="close" w="34"/><${Glyph} d="M7 7l10 10M17 7L7 17"/></button>`;

/** Progress bar. Tone: green, pink, gold. */
export function Bar({ value, max, text, tone = "green", icon, end, w = 120, h = 24, cls = "" }) {
  const p = Math.max(0, Math.min(1, value / max));
  return html`<div class=${`bar ${tone} ${cls}`} style=${`width:${w}px;height:${h}px`}><i style=${`width:${p ? `max(${h - 6}px,${p * 100}%)` : 0}`}></i><b class=${h > 28 ? "t-extrabold-16" : h > 20 ? "t-extrabold-14" : "t-extrabold-11"}>${text ?? `${value}/${max}`}</b>${icon && html`<${Pic} n=${icon} h=${h * 1.35} cls="bar-icon"/>`}${end && html`<${Pic} n=${end} h=${h * 1.5} cls="bar-end"/>`}</div>`;
}
export function Gems({ onClick = () => open("gems") }) {
  return html`<button class="pill gems" aria-label=${`${save.gems} gems`} onClick=${tap(onClick)}><${Pic} n="gem" h="34"/><b class="t-extrabold-16">${save.gems}</b></button>`;
}
export function Shields({ onClick = () => open("shields") }) {
  return html`<button class="pill shields" aria-label="Shields" onClick=${tap(onClick)}><${Pic} n=${save.shields ? "h_shield" : "h_shield_off"} h="34"/><b class="t-extrabold-16">${save.shields}/${config.shields.max}</b></button>`;
}
export const mmss = (s) => {
  s = Math.max(0, Math.ceil(s));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};
export const clockText = (ms) => {
  const m = Math.max(0, Math.floor(ms / 60000));
  return m >= 1440
    ? `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`
    : m >= 60
      ? `${Math.floor(m / 60)}h ${m % 60}m`
      : mmss(ms / 1000);
};
export function Hearts({ onClick = () => open("lives") }) {
  useTick();
  const inf = isInfinite();
  return html`<button class="pill hearts" aria-label="Lives" onClick=${tap(onClick)}><span class="ph"><${Pic} n="h_heart" h="34"/><u class="t-extrabold-16">${inf ? "∞" : save.lives}</u></span><b class="t-extrabold-16">${inf ? clockText(save.infinite - Date.now()) : save.lives >= config.lives.max ? "Full" : mmss(nextLife() / 1000)}</b></button>`;
}
export const Ribbon = ({ tone = "purple", children, w = 330 }) =>
  html`<div class=${"ribbon " + tone} style=${`width:${w}px;height:${w * 0.262}px;background-image:url(art/ui/rib_${tone}.webp)`}><h2 class="t-extrabold-24 out">${children}</h2></div>`;
/** The popup frame. Tone: blue, purple, red. ribbon: the title on a ribbon. top: art above. head: on the sand part. */
export function Popup({ title, tone = "blue", ribbon, top, onClose, head, children, foot, w = 340, cls = "", closable = true }) {
  return html`<div class=${`popup ${tone} ${ribbon ? "has-ribbon" : ""} ${cls}`} style=${`width:${w}px`} role="dialog" aria-label=${typeof title === "string" ? title : ""}>
    ${top && html`<div class="pop-top">${top}</div>`}
    ${ribbon ? html`<div class="pop-rib"><${Ribbon} tone=${ribbon === true ? tone : ribbon} w=${w + 28}>${title}<//></div>` : html`<div class="pop-title"><h2 class="t-extrabold-20 out">${title}</h2></div>`}
    ${closable && html`<${Close} onClick=${onClose}/>`}
    <div class="pop-body">${head && html`<div class="pop-head">${head}</div>`}${children && html`<div class="pop-card"><div class="pop-stitch">${children}</div></div>`}</div>
    ${foot}
  </div>`;
}
/** What the player gets: a picture with its count. */
export function Reward({ r, size = 60, name }) {
  return html`<div class="reward">${parts(r).map((p) => html`<div class="rw" key=${p.id}><div class="rw-pic" style=${`width:${size}px;height:${size}px`}><${Pic} n=${p.art} ...${SIZES[p.art][0] > SIZES[p.art][1] ? { w: size } : { h: size }}/>${p.id === "infinite" && html`<em class="t-extrabold-18">∞</em>`}</div><b class=${size > 50 ? "t-extrabold-18" : "t-extrabold-14"}>${p.label}</b>${name && html`<small class="t-bold-12">${p.name}</small>`}</div>`)}</div>`;
}
export function Hold() {
  const h = (v) => () => document.getElementById("stage").classList.toggle("peeking", v);
  useEffect(() => h(false), []);
  return html`<button class="hold t-extrabold-18" onPointerDown=${h(true)} onPointerUp=${h(false)} onPointerLeave=${h(false)} onPointerCancel=${h(false)}>${t("Hold to see the board")}</button>`;
}
export const Hand = () =>
  html`<svg viewBox="0 0 64 72" width="54" height="61"><path d="M22 6c5 0 8 3 8 8v16l17 4c6 1 9 6 8 12l-3 13c-1 5-5 8-10 8H28c-4 0-7-2-9-5L7 43c-2-3-1-6 1-8 3-2 6-1 8 1V14c0-5 2-8 6-8z" fill="var(--p-white)" stroke="var(--p-navy-800)" stroke-width="4" stroke-linejoin="round"/><path d="M30 30v9M39 32v8M47 35v6" stroke="var(--p-navy-800)" stroke-width="3" stroke-linecap="round"/></svg>`;
export function Toggles() {
  const s = save.settings,
    f = (k) => () =>
      change((v) => {
        v.settings[k] = !v.settings[k];
      });
  return html`<div class="toggles"><${Round} art="i_sounds" off=${!s.sound} label="Sound" onClick=${f("sound")}/><${Round} art="i_music" off=${!s.music} label="Music" onClick=${f("music")}/><${Round} art="i_haptics" off=${!s.haptics} label="Vibration" onClick=${f("haptics")}/></div>`;
}
export { t, still };
