/* Popups of the home screen: settings, chests, bonuses, cards, the shop's confirmations. */
import { html, Popup, Button, Pic, Bar, Close, Ribbon, Toggles, Reward, Gems, t, tap, useStore, useTick, mmss, clockText } from "../ui/kit.js";
import { useState, useEffect, useRef } from "../../vendor/htm-preact.js";
import { config, CHAPTERS } from "../core/config.js";
import { save, change, isInfinite, nextLife, limitLeft, useLimit, today, TASKS, dayTasks, reset, still } from "../core/save.js";
import { ui, open, close, swap, go, tab } from "../core/ui.js";
import { give, twice, parts, drawPack, PACKS, STREAK, DAILY, MILESTONES, BFLY, WHEEL, starReward } from "../core/rewards.js";
import { SETS, rarity, ALBUM, TOTAL_CARDS } from "../data/cards.js";
import { pay, watch, reward, openPacks, homeNext, claimStars, claimBfly, bflyGoal } from "./flow.js";
import { Status, streakArt } from "./level.js";
import { LANGS } from "../core/i18n.js";
import { sound, buzz } from "../core/sound.js";
import * as vfx from "../game/vfx.js";
import { GemPack } from "../screens/shop.js";

const boom = (y = 0.45) => { const h = document.getElementById("stage").offsetHeight; vfx.burst(196, h * y, 5); vfx.confetti(393, 60); };
const Row = ({ icon, text, onClick, end = "›" }) => html`<button class="setrow" onClick=${tap(onClick)}><${Pic} n=${icon} h="26"/><span class="t-extrabold-18">${text}</span><i class="t-extrabold-24">${end}</i></button>`;
export function Settings() {
  useStore();
  return html`<${Popup} title=${t("SETTINGS")}><${Toggles}/><div class="rows"><${Row} icon="i_lang" text=${t("Languages")} onClick=${() => open("languages")}/><${Row} icon="i_privacy" text="Privacy Policy" onClick=${() => open("text", { id: "privacy" })}/><${Row} icon="i_terms" text="Terms And Conditions" onClick=${() => open("text", { id: "terms" })}/><${Row} icon="i_rules" text="Consent Form" onClick=${() => open("text", { id: "consent" })}/><${Row} icon="i_contacts" text=${t("Support")} onClick=${() => open("support")}/></div><button class="link t-bold-14" onClick=${tap(() => open("resetgame"))}>Reset progress</button><small class="t-bold-12 brown">1.0.0</small><//>`;
}
export const Reset = () => html`<${Popup} title="RESET PROGRESS?"><${Pic} n="corgi_cry" h="110"/><p class="t-bold-16 brown">This clears your levels, gems and cards on this device. It cannot be undone.</p><div class="row"><${Button} kind="red" onClick=${() => { reset(); go("home"); }}>${t("Yes")}<//><${Button} kind="green" onClick=${() => close()}>${t("No")}<//></div><//>`;
export function Languages() { useStore(); return html`<${Popup} title=${t("Languages")}><div class="langs">${LANGS.map(([id, name]) => html`<button class=${save.settings.lang === id ? "on" : ""} onClick=${tap(() => { change((s) => { s.settings.lang = id; }); document.documentElement.lang = id; })}><span class="t-extrabold-18">${name}</span>${save.settings.lang === id && html`<${Pic} n="check" w="26"/>`}</button>`)}</div><//>`; }
const TEXTS = {
  privacy: ["Privacy Policy", ["This version of the game keeps your progress on this device only: levels, gems, cards and settings.", "It has no account, sends nothing to a server and shows no real ads.", "Clearing your browser's data for this page removes your progress."]],
  terms: ["Terms", ["This is a playable version of the game for review.", "Purchases are simulated. No payment is taken, and gems have no value outside the game.", "The final terms replace this text before release."]],
  consent: ["Consent Form", ["The released game will ask here how ads may use your data.", "This version collects no data, so there is nothing to choose."]],
};
export const Text = ({ id }) => html`<${Popup} title=${TEXTS[id][0]}><div class="longtext">${TEXTS[id][1].map((x) => html`<p class="t-bold-16">${x}</p>`)}</div><${Button} onClick=${() => close()}>OK<//><//>`;
export function Support() {
  const [msg, set] = useState(""), [sent, done] = useState(false);
  return html`<${Popup} title=${t("Support")} cls="corner" top=${html`<${Pic} n="corgi_tongue" h="104"/>`}>${sent ? html`<${Pic} n="corgi_love" h="110"/><p class="t-extrabold-18 brown">Thank you! Your note is saved on this device. The released game will send it to the team.</p><${Button} onClick=${() => close()}>OK<//>` : html`<p class="t-bold-16 brown">What can we help with?</p><textarea class="t-bold-16" rows="4" aria-label="Your message" placeholder="Write here" value=${msg} onInput=${(e) => set(e.target.value)}></textarea><${Button} kind="green" disabled=${!msg.trim()} onClick=${() => { change((s) => { s.support = msg; }); done(true); }}>Send<//>`}<//>`;
}
export function Rate() { const [n, set] = useState(0); return html`<${Popup} title="ENJOYING IT?" cls="corner" top=${html`<${Pic} n="corgi_love" h="104"/>`}><p class="t-bold-16 brown">${n ? "Thank you!" : "Tap a star to rate it."}</p><div class="stars5">${[1, 2, 3, 4, 5].map((i) => html`<button aria-label=${`${i} stars`} class=${i <= n ? "on" : ""} onClick=${tap(() => { set(i); sound.star(); })}><${Pic} n="star" w="50"/></button>`)}</div><${Button} disabled=${!n} onClick=${() => { close(); homeNext(); }}>${t("Continue")}<//><//>`; }

export function Lives() {
  useStore(); useTick(); const full = save.lives >= config.lives.max || isInfinite(), left = limitLeft("life", 2);
  return html`<div class="pop-status"><${Gems}/></div><${Popup} title=${t("More Lives!")} tone="purple" ribbon=${true} head=${html`<div class="heartbig"><${Pic} n=${save.lives ? "heart_l" : "heart_gray"} h="96"/><b class="t-extrabold-36 out">${isInfinite() ? "∞" : save.lives}</b></div><p class="t-extrabold-18 brown">${full ? "You have all your lives" : `Next in: ${mmss(nextLife() / 1000)}`}</p>`}>
    <div class="stack"><${Button} kind="green" ad cls="split" disabled=${full || left < 1} onClick=${() => watch(() => { useLimit("life"); change((s) => { s.lives = Math.min(5, s.lives + 1); }); sound.chest(); })}><span class="ph"><${Pic} n="heart_pop" h="54"/><u class="t-extrabold-18">+1</u></span><span>${t("Free")}<small class="t-bold-12">Left today: ${left}</small></span><//>
    <${Button} cls="split" disabled=${full} onClick=${() => pay(config.lives.price, () => { change((s) => { s.lives = 5; s.livesAt = 0; }); sound.chest(); close(); })}><span class="ph"><${Pic} n="heart_pop" h="54"/><u class="t-extrabold-18">+${5 - save.lives || 5}</u></span><${Pic} n="gem" h="34"/>${config.lives.price}<//></div><//>`;
}
export function ShieldsPop() {
  useStore(); const full = save.shields >= 3, left = limitLeft("shield", 2);
  return html`<div class="pop-status"><${Gems}/></div><${Popup} title=${t("Get Shields")} ribbon=${true} head=${html`<div class="heartbig"><${Pic} n="shield_l" h="112"/><b class="t-extrabold-28 out">${save.shields}/3</b></div>`}><p class="t-bold-16 brown">A shield saves your Streak Chest when you lose a level.</p>
    <div class="row"><${Button} disabled=${full} onClick=${() => pay(config.shields.price, () => { change((s) => { s.shields = 3; }); sound.chest(); })}><${Pic} n="gem" h="32"/>${config.shields.price}<//><${Button} kind="green" ad disabled=${full || left < 1} onClick=${() => watch(() => { useLimit("shield"); change((s) => { s.shields++; }); sound.chest(); })}>${t("Free")}<//></div><//>`;
}
export function GemsPop() { useStore(); return html`<div class="pop-status"><${Gems} onClick=${() => {}}/></div><${Popup} title="GET GEMS" cls="gemspop"><div class="packs">${[0, 1, 2].map((i) => html`<${GemPack} i=${i}/>`)}</div><${Button} size="s" onClick=${() => { const g = ui.screen === "game"; if (!g) { tab("shop"); } else close(); }}>${ui.screen === "game" ? t("Continue") : t("SHOP")}<//><//>`; }
export const Buy = ({ name, price, then }) => html`<${Popup} title="TEST PURCHASE"><${Pic} n="sh_g3" h="110"/><p class="t-extrabold-18 brown">${name}</p><p class="t-bold-14 brown">In the released game the store asks for ${price} here. In this version it is free: no payment is taken.</p><${Button} kind="green" onClick=${() => { close(); then(); }}>Get it<//><//>`;

/* ---- Chests ---- */
export function StarChest() { useStore(); const g = config.starChest, full = save.stars >= g; return html`<div class="scene"><${Close}/><${Ribbon}>${t("Star Chest")}<//><${Bar} value=${Math.min(save.stars, g)} text=${`${save.stars}/${g}`} max=${g} icon="star" w="180" h="34"/><div class="glow"><${Pic} n="flare_pink" w="340" cls="flare"/><${Pic} n="chest_star_l" h="260" cls=${full ? "wobble" : "float"}/></div><${Reward} r=${starReward(save.starStep)} size="46"/><p class="t-extrabold-18 white">Match items to collect stars!</p><${Button} size="xl" onClick=${() => { close(); if (full) claimStars(); }}>${full ? t("Claim") : t("Continue")}<//></div>`; }
export function BflyChest() {
  useStore(); const at = save.bflyStep % BFLY.length, g = bflyGoal(), full = save.bfly >= g, list = useRef();
  useEffect(() => { const n = list.current && list.current.querySelector(".now"); if (n) list.current.scrollTop = n.offsetTop - 90; }, []);
  return html`<${Popup} title=${t("Butterfly Chest")} tone="blue" ribbon="purple" cls="bflypop" head=${html`<${Pic} n="pillow" w="170" cls="under"/><${Pic} n="chest_bfly" h="112" cls="float"/>`}>
    <div class="ladder" ref=${list}>${BFLY.map((r, i) => html`<div class=${`rung ${i < at ? "done" : i === at ? "now" : ""}`}>${i < at ? html`<${Pic} n="check" w="44"/>` : html`<${Reward} r=${r} size="46"/>`}${i === at ? html`<${Bar} value=${Math.min(g, save.bfly)} text=${`${save.bfly}/${g}`} max=${g} icon="butterfly" tone="pink" w="130" h="24"/>` : html`<span class="tag t-extrabold-14">Reward ${i + 1}</span>`}</div>`).reverse()}</div>
    ${full && html`<${Button} kind="green" size="s" onClick=${() => { close(); claimBfly(); }}>${t("Claim")}<//>`}<//>`;
}
/** A chest opens and its things fly out in a ring. */
export function RewardView({ title, art, open: opened, reward: r, then }) {
  const [step, set] = useState(still ? 2 : art ? 0 : 1), [dbl, setDbl] = useState(false), ps = parts(dbl ? twice(r) : r);
  useEffect(() => { if (still) return; if (!art) { sound.chest(); boom(); set(2); return; } const a = setTimeout(() => { sound.chest(); buzz([30, 40, 30]); set(1); boom(0.62); }, 900), b = setTimeout(() => set(2), 1250); return () => { clearTimeout(a); clearTimeout(b); }; }, []);
  const end = (more) => { close("reward"); setTimeout(() => (then ? then(more) : homeNext()), 200); };
  return html`<div class="scene rewardview"><${Ribbon}>${title}<//><div class=${`ring n${ps.length} ${step > 0 ? "out-now" : ""}`}><${Pic} n="flare_gold" w="360" cls="flare"/>${step > 0 && ps.map((p, i) => html`<div class="ring-item" key=${p.id} style=${`--i:${i}`}><div class="rw-pic"><${Pic} n=${p.art} h=${ps.length === 1 ? 140 : 88}/>${p.id === "infinite" && html`<em class="t-extrabold-36">∞</em>`}</div><b class="t-extrabold-20 out">${p.label}</b><small class="t-extrabold-14">${p.name}</small></div>`)}</div>
    ${art && html`<div class=${`rchest ${step ? "opened" : "wobble"}`}><${Pic} n="pillow" w="190" cls="under"/><${Pic} n=${step ? opened || art : art} h=${step ? 118 : 150}/></div>`}
    <div class=${`after ${step > 1 ? "on" : ""}`}>${!dbl && html`<${Button} kind="green" size="xl" ad onClick=${() => watch(() => { setDbl(true); give(r); sound.chest(); boom(0.35); })}>Double All<//>`}${dbl ? html`<${Button} size="xl" onClick=${() => end(r.pack ? [r.pack] : [])}>${t("Continue")}<//>` : html`<button class="link white t-extrabold-18" onClick=${tap(() => end([]))}>${t("Continue")}</button>`}</div></div>`;
}
export function StreakLadder() {
  useStore(); const at = Math.min(19, save.streakTaken), ref = useRef(), step = config.streakStep;
  useEffect(() => { const n = ref.current.querySelector(".now"); if (n) ref.current.scrollTop = n.offsetTop - 200; }, []);
  return html`<div class="full streakfull"><header><h2 class="t-extrabold-24 out">STREAK CHEST</h2><${Close}/><div class="best t-extrabold-20"><span>Best: </span><${Pic} n="fire" h="28"/>${save.best}</div></header>
    <div class="steps" ref=${ref}>${STREAK.map((c, i) => html`<div class=${`st ${i < at ? "done" : i === at ? "now" : "later"}`}><b class="t-extrabold-18">${c.name}</b><${Pic} n=${i < at ? c.open : c.art} h="96"/><div class="ped"><${Pic} n="podium" w="150"/><span class="t-extrabold-16">${i < at ? html`<${Pic} n="check" w="24"/>` : i === at ? html`<${Pic} n="fire" h="24"/>${Math.min(step, Math.max(0, save.streak - i * step))}/${step}` : html`<${Pic} n="lock_a" h="22"/>`}</span></div></div>`).reverse()}</div>
    <footer><p class="t-extrabold-16 white">Win levels on the first try to open and upgrade your Streak Chest!</p><${Button} size="xl" onClick=${() => close()}>${t("Continue")}<//></footer></div>`;
}
export function Chapter({ to }) {
  const [step, set] = useState(0), c = CHAPTERS[Math.min(to, 9)], last = to > 9, r = { gems: 30, pack: Math.min(5, 1 + Math.floor(to / 2)), infinite: 15 };
  useEffect(() => { if (still) return; sound.win(); vfx.confetti(); }, []);
  const next = () => { sound.travel(); set(1); setTimeout(() => { sound.chest(); boom(0.5); }, 350); };
  const done = () => { change((s) => { s.chapterGift = 0; }); close("chapter"); reward({ title: last ? "Grand Tour!" : `Chapter ${to + 1}`, art: "giftbox", open: "giftbox", reward: r }); };
  return html`<div class="scene chapterview">${step === 0 ? html`<${Ribbon} tone="blue">Chapter ${to} done!<//><div class="glow"><${Pic} n="flare_gold" w="390" cls="flare"/><${Pic} n="corgi_glasses" h="260" cls="float"/></div><p class="t-extrabold-20 white wide">${last ? "You finished all 50 levels. What a journey!" : "Time to travel. Your ticket is here!"}</p><${Button} size="xl" onClick=${last ? done : next}>${last ? t("Claim") : "Let's go"}<//>` : html`<${Ribbon} tone="blue">${c.place}<//><div class="trip" style=${`background-image:url(art/bg/h${to + 1}.webp)`}><${Pic} n="ticket" w="250" cls="ticket"/></div><${Pic} n="corgi_case" w="230" cls="case"/><p class="t-extrabold-24 white">Chapter ${to + 1}: ${c.name}</p><${Button} size="xl" kind="green" onClick=${done}>Unlock<//>`}</div>`;
}

/* ---- Every day ---- */
export function Daily() {
  useStore(); const d = save.daily, can = d.last !== today(), i = d.day % 7, total = d.day;
  const claim = () => { const r = DAILY[i], n = total + 1, m = MILESTONES[n % 30 || 30]; change((s) => { s.daily = { day: n, last: today() }; }); close(); reward({ title: `Day ${i + 1}`, art: "giftbox", open: "giftbox", reward: r }, m && (() => reward({ title: `${n % 30 || 30} days!`, art: "dg_gold", open: "o2c", reward: m }))); };
  const cyc = can ? total % 30 : (total - 1) % 30 + 1, shown = can ? i : (total + 6) % 7, base = total - (can ? i : shown + 1);
  return html`<${Popup} title=${t("Daily Bonus")} ribbon="purple" cls="daily" onClose=${() => { close(); homeNext(); }} head=${html`<p class="t-extrabold-16 brown">Come every day for your <em>free reward!</em></p><div class="miles"><${Bar} value=${cyc} max="30" text=" " w="250" h="16"/>${[8, 15, 22, 30].map((n, j) => html`<div style=${`left:${(n / 30) * 100}%`}><${Pic} n=${["dg_purple", "dg_green", "dg_blue", "dg_red"][j]} h=${30 + j * 5}/><b class="t-extrabold-12">${n}</b></div>`)}</div>`}>
    <div class="days">${DAILY.slice(0, 6).map((r, j) => html`<div class=${j < shown || (!can && j === shown) ? "got" : j === shown ? "now" : ""}><b class="t-extrabold-14">Day ${base + j + 1}</b><button disabled=${!(can && j === shown)} onClick=${tap(claim)}>${j < shown || (!can && j === shown) ? html`<${Pic} n="check" w="40"/>` : html`<${Pic} n="dg_box" h="60" cls=${can && j === shown ? "wobble" : ""}/>`}${can && j === shown && html`<u class="t-extrabold-14">${t("Claim")}</u>`}</button></div>`)}</div>
    <button class=${`day7 ${can && shown === 6 ? "now" : ""}`} disabled=${!(can && shown === 6)} onClick=${tap(claim)}><${Pic} n="dg_gold" h="80"/><b class="t-extrabold-20">${!can && shown === 6 ? "Done!" : can && shown === 6 ? t("Claim") : `Day ${base + 7}`}</b><${Pic} n="corgi_tongue" h="84"/></button><//>`;
}
export function Tasks() {
  useStore(); useTick(30000); const T = dayTasks(), left = new Date().setHours(24, 0, 0, 0) - Date.now(), done = T.claimed.length;
  const claim = (k) => () => { change(() => { T.claimed.push(k.id); }); reward({ title: "Task done!", reward: k.reward }, () => {}); };
  return html`<${Popup} title=${t("Daily Tasks")} ribbon="blue" tone="wood" cls="tasks" onClose=${() => { close(); homeNext(); }} head=${html`<div class="deskart"><${Pic} n="desk" w="318"/><${Pic} n="corgi_desk" h="104" cls="dc"/><span class="clocktag t-extrabold-12"><${Pic} n="clock" h="16"/>${clockText(left)}</span><p class="t-extrabold-16 white">Complete the tasks<br/>to win rewards!</p><${Bar} value=${done} max=${TASKS.length} text=${`Tasks ${done}/${TASKS.length}`} icon="giftsmall" w="130" h="22"/></div>`}>
    <div class="tasklist">${TASKS.map((k) => { const n = Math.min(k.goal, T.got[k.id] || 0), p = parts(k.reward)[0], got = T.claimed.includes(k.id); return html`<div class=${got ? "got" : ""}><div class="tk"><${Pic} n=${p.art} h="42"/><b class="t-extrabold-14 out">${p.label}</b></div><div class="tx"><b class="t-extrabold-16">${k.text}</b>${got ? html`<${Pic} n="check" w="30"/>` : n >= k.goal ? html`<${Button} size="xs" kind="green" onClick=${claim(k)}>${t("Claim")}<//>` : html`<${Bar} value=${n} max=${k.goal} w="176" h="18"/>`}</div></div>`; })}
    <div class=${T.gift ? "got" : ""}><div class="tk"><${Pic} n="giftsmall" h="46"/></div><div class="tx"><b class="t-extrabold-16">Finish all tasks</b>${T.gift ? html`<${Pic} n="check" w="30"/>` : done >= TASKS.length ? html`<${Button} size="xs" kind="green" onClick=${() => { change(() => { T.gift = true; }); reward({ title: "All tasks done!", art: "giftbox", open: "giftbox", reward: { gems: 30, pack: 2 } }, () => {}); }}>${t("Claim")}<//>` : html`<${Bar} value=${done} max=${TASKS.length} w="176" h="18"/>`}</div></div></div><//>`;
}
export function Wheel() {
  useStore(); const [turn, set] = useState(0), [busy, setBusy] = useState(false), free = save.wheel !== today(), n = WHEEL.length, lights = 16;
  const spin = () => {
    const w = [22, 14, 12, 14, 9, 14, 3, 12]; let r = Math.random() * 100, i = w.findIndex((x) => (r -= x) <= 0); if (i < 0) i = 0;
    setBusy(true); sound.spin();
    set((a) => Math.ceil(a / 360) * 360 + 360 * 5 + (360 - i * (360 / n)));
    setTimeout(() => { setBusy(false); buzz([20, 30, 60]); reward({ title: "You won!", reward: WHEEL[i] }, () => {}); }, 4300);
  };
  const go = () => { if (busy) return; if (free) { change((s) => { s.wheel = today(); }); spin(); } else pay(config.wheel.price, spin); };
  return html`<div class="scene wheelview"><${Close} onClick=${() => { if (!busy) { close(); homeNext(); } }}/><${Ribbon}>${t("Lucky Spin")}<//><div class=${`wheel ${busy ? "busy" : ""}`}><${Pic} n="wh_bot" w="330" cls="wbase"/><div class="wturn" style=${`transform:rotate(${turn}deg)`}><${Pic} n="wh_top" w="330"/>${WHEEL.map((r, i) => { const p = parts(r)[0]; return html`<div class="wseg" style=${`transform:rotate(${i * 45}deg)`}><${Pic} n=${p.art} h="46"/><b class="t-extrabold-16 out">${p.label}</b></div>`; })}</div>${[...Array(lights)].map((_, i) => html`<i class="lampdot" style=${`transform:rotate(${i * (360 / lights)}deg) translateY(-154px);--d:${i % 2}`}></i>`)}<${Pic} n="wh_ptr" w="54" cls="wptr"/></div>
    <${Pic} n="corgi_hat" h="150" cls="whc"/><${Button} size="xl" kind=${free ? "green" : "gold"} disabled=${busy} onClick=${go}>${free ? "Free spin" : html`Spin <${Pic} n="gem" h="32"/>${config.wheel.price}`}<//></div>`;
}

/* ---- Cards ---- */
const Star5 = ({ n }) => html`<span class="r5">${[...Array(n)].map(() => html`<${Pic} n="star" w="13"/>`)}</span>`;
export function Card({ set, c, back, w = 88 }) {
  const id = `${set}-${c}`, n = save.cards[id] || 0, f = w / 88, name = SETS[set].cards[c];
  return html`<div class=${`card ${n ? "" : "miss"}`} style=${`zoom:${f}`}><div class="card-pic" style=${`background-image:url(art/cards/s${set + 1}.webp);background-position:${(c % 3) * 50}% ${Math.floor(c / 3) * 50}%`}></div><${Star5} n=${rarity(set, c)}/><b class="t-extrabold-11">${name}</b>${n > 1 && html`<u class="t-extrabold-12">+${n - 1}</u>`}${save.newCards[id] && html`<em class="t-extrabold-11">NEW</em>`}</div>`;
}
export const setCount = (s) => s.cards.filter((_, c) => save.cards[`${s.id}-${c}`]).length;
export const setReward = (i) => ({ gems: 30 + i * 5, [["magnet", "super", "wand", "alarm", "shuffle"][i % 5]]: 1 });
export function CardSet({ id }) {
  useStore(); const s = SETS[id], n = setCount(s), all = n === s.cards.length, done = save.setsDone.includes(id);
  useEffect(() => () => change((v) => { s.cards.forEach((_, c) => delete v.newCards[`${id}-${c}`]); }), [id]);
  const to = (d) => () => swap("cardset", { id: (id + d + 15) % 15 });
  return html`<div class="setview"><${Close}/><div class="book"><header><div class="sbook" style=${`background-image:url(art/cards/books.webp);background-position:${(id % 5) * 25}% ${Math.floor(id / 5) * 50}%`}></div><div class="sinfo"><h2 class="t-extrabold-18">${s.name}</h2>${done ? html`<p class="t-extrabold-16">All cards are collected! <${Pic} n="check" w="24"/></p>` : html`<${Reward} r=${setReward(id)} size="36"/><${Bar} value=${n} max=${s.cards.length} w="130" h="22"/>`}</div></header>
    <div class="cards">${s.cards.map((_, c) => html`<${Card} set=${id} c=${c} key=${c}/>`)}</div>${all && !done && html`<${Button} kind="green" size="s" onClick=${() => { change((v) => { v.setsDone.push(id); }); reward({ title: s.name, art: "giftbox", open: "giftbox", reward: setReward(id) }, () => {}); }}>${t("Claim")}<//>`}</div>
    <nav><button aria-label="Previous set" onClick=${tap(to(-1))}>‹</button><b class="t-extrabold-20 white">${id + 1}/15</b><button aria-label="Next set" onClick=${tap(to(1))}>›</button></nav></div>`;
}
/** Swipe or tap to tear the pack; the cards come one after another. */
export function Pack({ tier, then, cards: fixed }) {
  const [step, set] = useState(fixed ? 2 : 0), [cards] = useState(() => fixed || drawPack(tier)), [fresh, setFresh] = useState({}), busy = useRef(false);
  const rip = () => { if (busy.current || step) return; busy.current = true; sound.rip(); buzz([20, 20, 40]); set(1); boom(0.42); const f = {}; change((s) => cards.forEach((c) => { if (!s.cards[c.id]) { f[c.id] = 1; s.newCards[c.id] = 1; } s.cards[c.id] = (s.cards[c.id] || 0) + 1; })); setFresh(f); setTimeout(() => { set(2); cards.forEach((c, i) => setTimeout(() => { sound.card(); if (c.r >= 4) vfx.sparkle(196, 360, 14, 110); }, i * 160)); }, 520); };
  const end = () => { close("pack"); setTimeout(() => (then ? then() : homeNext()), 200); };
  return html`<div class="scene packview"><${Ribbon}>${PACKS[tier]}<//>${step < 2 ? html`<div class="glow" onClick=${rip}><${Pic} n="flare_gold" w="380" cls="flare"/><${Pic} n=${`pack${tier}`} h="290" cls=${step ? "ripped" : "wobble"}/></div><p class="t-extrabold-18 white">${tier + 1} cards inside</p><${Button} size="xl" onClick=${rip}>Open<//>` : html`<div class=${`dealt n${cards.length}`}>${cards.map((c, i) => html`<div class="deal" style=${`--i:${i}`} key=${c.id}><${Card} set=${c.set} c=${c.c}/><small class="t-extrabold-12">${fresh[c.id] ? "New card!" : SETS[c.set].name}</small></div>`)}</div><${Button} size="xl" onClick=${end}>${t("Continue")}<//>`}</div>`;
}
export const Locked = ({ text }) => html`<${Popup} title="LOCKED"><${Pic} n="corgi_worry" h="110"/><p class="t-extrabold-18 brown">${text}</p><${Button} onClick=${() => close()}>OK<//><//>`;
