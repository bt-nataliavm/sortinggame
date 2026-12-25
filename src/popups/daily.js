/* What comes back every day: the bonus, the tasks and the lucky spin. */
import { html, Popup, Button, Pic, Bar, Close, Ribbon, t, tap, useStore, useTick, clockText } from "../ui/kit.js";
import { useState } from "../../vendor/htm-preact.js";
import { config } from "../core/config.js";
import { save, change, today, TASKS, dayTasks } from "../core/save.js";
import { close } from "../core/ui.js";
import { parts, DAILY, MILESTONES, WHEEL } from "../core/rewards.js";
import { pay, reward, homeNext } from "./flow.js";
import { sound, buzz } from "../core/sound.js";

export function Daily() {
  useStore();
  const d = save.daily,
    can = d.last !== today(),
    i = d.day % 7,
    total = d.day;
  const claim = () => {
    const r = DAILY[i],
      n = total + 1,
      m = MILESTONES[n % 30 || 30];
    change((s) => {
      s.daily = { day: n, last: today(), shown: today() };
    });
    close();
    reward(
      { title: `Day ${i + 1}`, art: "giftbox", open: "giftbox", reward: r },
      m && (() => reward({ title: `${n % 30 || 30} days!`, art: "dg_gold", open: "o2c", reward: m })),
    );
  };
  const cyc = can ? total % 30 : ((total - 1) % 30) + 1,
    shown = can ? i : (total + 6) % 7,
    base = total - (can ? i : shown + 1);
  return html`<${Popup} title=${t("Daily Bonus")} ribbon="purple" cls="daily" onClose=${() => {
    close();
    homeNext();
  }} head=${html`<p class="t-extrabold-16 brown">Come every day for your <em>free reward!</em></p><div class="miles"><${Bar} value=${cyc} max="30" text=" " w="250" h="16"/>${[8, 15, 22, 30].map((n, j) => html`<div style=${`left:${(n / 30) * 100}%`}><${Pic} n=${["dg_purple", "dg_green", "dg_blue", "dg_red"][j]} h=${30 + j * 5}/><b class="t-extrabold-12">${n}</b></div>`)}</div>`}>
    <div class="days">${DAILY.slice(0, 6).map((r, j) => html`<div class=${j < shown || (!can && j === shown) ? "got" : j === shown ? "now" : ""}><b class="t-extrabold-14">Day ${base + j + 1}</b><button disabled=${!(can && j === shown)} onClick=${tap(claim)}>${j < shown || (!can && j === shown) ? html`<${Pic} n="check" w="40"/>` : html`<${Pic} n="dg_box" h="60" cls=${can && j === shown ? "wobble" : ""}/>`}${can && j === shown && html`<u class="t-extrabold-14">${t("Claim")}</u>`}</button></div>`)}</div>
    <button class=${`day7 ${can && shown === 6 ? "now" : ""}`} disabled=${!(can && shown === 6)} onClick=${tap(claim)}><${Pic} n="dg_gold" h="80"/><b class="t-extrabold-20">${!can && shown === 6 ? "Done!" : can && shown === 6 ? t("Claim") : `Day ${base + 7}`}</b><${Pic} n="corgi_tongue" h="84"/></button><//>`;
}
export function Tasks() {
  useStore();
  useTick(30000);
  const T = dayTasks(),
    left = new Date().setHours(24, 0, 0, 0) - Date.now(),
    done = T.claimed.length;
  const claim = (k) => () => {
    change(() => {
      T.claimed.push(k.id);
    });
    reward({ title: "Task done!", reward: k.reward }, () => {});
  };
  return html`<${Popup} title=${t("Daily Tasks")} ribbon="blue" tone="wood" cls="tasks" onClose=${() => {
    close();
    homeNext();
  }} head=${html`<div class="deskart"><${Pic} n="desk" w="318"/><${Pic} n="corgi_desk" h="104" cls="dc"/><span class="clocktag t-extrabold-12"><${Pic} n="clock" h="16"/>${clockText(left)}</span><p class="t-extrabold-16 white">Complete the tasks<br/>to win rewards!</p><${Bar} value=${done} max=${TASKS.length} text=${`Tasks ${done}/${TASKS.length}`} icon="giftsmall" w="130" h="22"/></div>`}>
    <div class="tasklist">${TASKS.map((k) => {
      const n = Math.min(k.goal, T.got[k.id] || 0),
        p = parts(k.reward)[0],
        got = T.claimed.includes(k.id);
      return html`<div class=${got ? "got" : ""}><div class="tk"><${Pic} n=${p.art} h="42"/><b class="t-extrabold-14 out">${p.label}</b></div><div class="tx"><b class="t-extrabold-16">${k.text}</b>${got ? html`<${Pic} n="check" w="30"/>` : n >= k.goal ? html`<${Button} size="xs" kind="green" onClick=${claim(k)}>${t("Claim")}<//>` : html`<${Bar} value=${n} max=${k.goal} w="176" h="18"/>`}</div></div>`;
    })}
    <div class=${T.gift ? "got" : ""}><div class="tk"><${Pic} n="giftsmall" h="46"/></div><div class="tx"><b class="t-extrabold-16">Finish all tasks</b>${
      T.gift
        ? html`<${Pic} n="check" w="30"/>`
        : done >= TASKS.length
          ? html`<${Button} size="xs" kind="green" onClick=${() => {
              change(() => {
                T.gift = true;
              });
              reward({ title: "All tasks done!", art: "giftbox", open: "giftbox", reward: { gems: 30, pack: 2 } }, () => {});
            }}>${t("Claim")}<//>`
          : html`<${Bar} value=${done} max=${TASKS.length} w="176" h="18"/>`
    }</div></div></div><//>`;
}
export function Wheel() {
  useStore();
  const [turn, set] = useState(0),
    [busy, setBusy] = useState(false),
    free = save.wheel !== today(),
    n = WHEEL.length,
    lights = 16;
  const spin = () => {
    const w = [22, 14, 12, 14, 9, 14, 3, 12];
    let r = Math.random() * 100,
      i = w.findIndex((x) => (r -= x) <= 0);
    if (i < 0) i = 0;
    setBusy(true);
    sound.spin();
    set((a) => Math.ceil(a / 360) * 360 + 360 * 5 + (360 - i * (360 / n)));
    setTimeout(() => {
      setBusy(false);
      buzz([20, 30, 60]);
      reward({ title: "You won!", reward: WHEEL[i] }, () => {});
    }, 4300);
  };
  const go = () => {
    if (busy) return;
    if (free) {
      change((s) => {
        s.wheel = today();
      });
      spin();
    } else pay(config.wheel.price, spin);
  };
  return html`<div class="scene wheelview"><${Close} onClick=${() => {
    if (!busy) {
      close();
      homeNext();
    }
  }}/><${Ribbon}>${t("Lucky Spin")}<//><div class=${`wheel ${busy ? "busy" : ""}`}><${Pic} n="wh_bot" w="330" cls="wbase"/><div class="wturn" style=${`transform:rotate(${turn}deg)`}><${Pic} n="wh_top" w="330"/>${WHEEL.map(
    (r, i) => {
      const p = parts(r)[0];
      return html`<div class="wseg" style=${`transform:rotate(${i * 45}deg)`}><${Pic} n=${p.art} h="46"/><b class="t-extrabold-16 out">${p.label}</b></div>`;
    },
  )}</div>${[...Array(lights)].map((_, i) => html`<i class="lampdot" style=${`transform:rotate(${i * (360 / lights)}deg) translateY(-154px);--d:${i % 2}`}></i>`)}<${Pic} n="wh_ptr" w="54" cls="wptr"/></div>
    <${Pic} n="corgi_hat" h="150" cls="whc"/><${Button} size="xl" kind=${free ? "green" : "gold"} disabled=${busy} onClick=${go}>${free ? "Free spin" : html`Spin <${Pic} n="gem" h="32"/>${config.wheel.price}`}<//></div>`;
}
