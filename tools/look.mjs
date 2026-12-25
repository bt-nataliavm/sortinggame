/* Photographs every screen, popup and state on several phones, and measures what a machine can: text wider than its box, text or
   buttons off the screen, buttons on top of each other, missing pictures. The pictures still need a look: see .claude/agents.

     node tools/look.mjs --out <folder> [--only home,win] [--sizes tall,short] [--live] [--sheets]

   --live shows the states in the running game, with its animations, instead of as fixed pictures. Needs Playwright. */
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require("playwright");
} catch {
  pw = require(join(execSync("npm root -g").toString().trim(), "playwright"));
}
const arg = (n) => {
  const i = process.argv.indexOf("--" + n);
  return i < 0 ? null : process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : true;
};
const root = resolve(import.meta.dirname, ".."),
  out = resolve(String(arg("out") || "/tmp/look")),
  live = !!arg("live"),
  only = arg("only") && arg("only").split(","),
  SIZES = { tall: [393, 852], short: [360, 640], narrow: [320, 568], long: [360, 800], tablet: [820, 1180], wide: [1280, 800] },
  sizes = (arg("sizes") || (live ? "tall" : "tall,short,wide")).split(",");

/* States a frame does not have: [the frame to start from, what to do then (in the page), a wait]. */
const scroll = (sel, to) => `document.querySelector(${JSON.stringify(sel)}).scrollTop = ${to}`;
const EXTRA = {
  "win-replay": ["home-1", `game.go("win",{n:12,gems:5,stars:31,bfly:0,fresh:false,before:{stars:99,bfly:3}})`],
  "chapter-trip": ["chapter", `document.querySelector(".chapterview .btn").click()`],
  "chapter-end": ["home-10", `game.open("chapter",{to:10})`],
  "star-chest-full": ["star-chest", `game.change(s=>{s.stars=999})`],
  "butterfly-chest-full": ["butterfly-chest", `game.change(s=>{s.bfly=99})`],
  "streak-chest-start": ["home-1", `game.change(s=>{s.streak=0;s.streakTaken=0;s.best=0});game.open("streak")`],
  "streak-chest-end": ["home-10", `game.change(s=>{s.streak=40;s.streakTaken=19;s.best=128});game.open("streak")`],
  "streak-chest-top": ["streak-chest", scroll(".steps", 0)],
  "streak-chest-bottom": ["streak-chest", scroll(".steps", 99999)],
  "reward-1": ["home-1", `game.open("reward",{title:"Task done!",reward:{gems:20}})`],
  "reward-4": ["home-1", `game.open("reward",{title:"Streak Chest",art:"giftbox",open:"giftbox",reward:{gems:100,magnet:2,infinite:60,pack:3}})`],
  "daily-7": ["daily", `game.change(s=>{s.daily.day=6})`],
  "daily-29": ["daily", `game.change(s=>{s.daily.day=28})`],
  "tasks-mixed": [
    "tasks",
    `game.change(s=>{s.tasks.got={match:60,level:2,combo:5,star:40,booster:2};s.tasks.claimed=["star","combo"]})`,
  ],
  "tasks-all": [
    "tasks",
    `game.change(s=>{s.tasks.got={match:60,level:3,combo:5,star:40,booster:2};s.tasks.claimed=["match","level","combo","star","booster"]})`,
  ],
  "wheel-paid": ["wheel", `game.change(s=>{const d=new Date();s.wheel=d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()})`],
  "card-set-all": ["card-set", `game.change(s=>{for(let c=0;c<9;c++)s.cards["0-"+c]=1+c%4;s.newCards["0-3"]=1})`],
  "shop-middle": ["shop", `[...document.querySelectorAll("#ui *")].filter(e=>e.scrollHeight>e.clientHeight+40).forEach(e=>e.scrollTop=560)`],
  "shop-bottom": ["shop", `[...document.querySelectorAll("#ui *")].filter(e=>e.scrollHeight>e.clientHeight+40).forEach(e=>e.scrollTop=99999)`],
  "cards-bottom": ["cards", `[...document.querySelectorAll("#ui *")].filter(e=>e.scrollHeight>e.clientHeight+40).forEach(e=>e.scrollTop=99999)`],
  "chapters-bottom": ["chapters", `[...document.querySelectorAll("#ui *")].filter(e=>e.scrollHeight>e.clientHeight+40).forEach(e=>e.scrollTop=99999)`],
  "home-rich": ["home-4", `game.change(s=>{s.gems=128450;s.infinite=Date.now()+26*36e5;s.shields=0;s.lives=0})`],
  "shop-rich": ["shop", `game.change(s=>{s.gems=128450;s.infinite=Date.now()+26*36e5})`],
  "no-ads-bought": ["shop", `game.change(s=>{s.noAds=true})`],
  "lives-full": ["home-3", `game.open("lives")`],
  reset: ["settings", `game.open("resetgame")`],
  terms: ["settings", `game.open("text",{id:"terms"})`],
  consent: ["settings", `game.open("text",{id:"consent"})`],
  "settings-off": ["settings", `game.change(s=>{s.settings.sound=s.settings.music=s.settings.haptics=false})`],
};
/* every other language on the screens with the longest words */
for (const lang of ["es", "de", "fr", "ru", "sv", "pt"])
  for (const f of ["home-3", "level-super", "pause", "time-up", "win", "star-chest", "settings", "daily", "lives", "game-3", "shop"])
    EXTRA[`${lang}-${f}`] = [f, `game.change(s=>{s.settings.lang="${lang}"});game.ui.popups=[...game.ui.popups];`];
/* the first picture of every level */
for (let n = 1; n <= 50; n++) EXTRA[`level-${String(n).padStart(2, "0")}`] = ["home-start", `game.save.level=${n};game.start(${n})`];

const TYPE = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".woff": "font/woff", ".mp3": "audio/mpeg", ".svg": "image/svg+xml", ".png": "image/png" };
const server = createServer(async (q, r) => {
  const p = join(root, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html"));
  try {
    if (!p.startsWith(root)) throw 0;
    const b = await readFile(p);
    r.writeHead(200, { "content-type": TYPE[extname(p)] || "application/octet-stream" }).end(b);
  } catch {
    r.writeHead(404).end();
  }
}).listen(0);
const base = `http://localhost:${server.address().port}/`;

/* runs in the page */
const measure = () => {
  const found = [],
    stage = document.getElementById("stage").getBoundingClientRect(),
    k = stage.width / 393,
    name = (e) => `${e.tagName.toLowerCase()}.${String(e.getAttribute("class") || "").trim().replace(/\s+/g, ".")}`,
    layers = [...document.querySelectorAll("#ui > *")],
    top = layers[layers.length - 1],
    seen = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
    scroller = (e) => {
      for (let p = e.parentElement; p && p.id !== "stage"; p = p.parentElement)
        if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflow)) return p;
    },
    clip = (e) => scroller(e)?.getBoundingClientRect() || stage; // the part of the stage an element can be seen in
  for (const i of document.images) if (!i.naturalWidth) found.push(`missing picture ${i.src.split("/").slice(-2).join("/")}`);
  const w = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const n = w.currentNode,
      e = n.parentElement;
    if (!n.data.trim() || !seen(e)) continue;
    const g = document.createRange();
    g.selectNodeContents(n);
    const r = g.getBoundingClientRect(),
      c = clip(e),
      text = JSON.stringify(n.data.trim().slice(0, 40));
    if (r.bottom < c.top || r.top > c.bottom) continue; // scrolled away
    if (r.left < stage.left - 1 || r.right > stage.right + 1) found.push(`text off the screen: ${text} in ${name(e)}`);
    const box = e.closest("button, .pill, .bar, .ribbon, .pop-title, .tag, .card, .rung, .st");
    if (box) {
      const b = box.getBoundingClientRect(),
        over = Math.max(b.left - r.left, r.right - b.right) / k;
      if (over > 1) found.push(`text ${over.toFixed(0)} pt wider than its box: ${text} in ${name(box)}`);
    }
    if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === "hidden") found.push(`text cut: ${text} in ${name(e)}`);
  }
  const B = [...top.querySelectorAll("button")].filter(seen).map((e) => [e, e.getBoundingClientRect(), clip(e)]);
  for (const [e, r, c] of B) {
    if (r.bottom < c.top || r.top > c.bottom) continue;
    const label = JSON.stringify((e.getAttribute("aria-label") || e.textContent).slice(0, 24));
    if (r.left < stage.left - 2 || r.right > stage.right + 2 || (c === stage && (r.top < stage.top - 2 || r.bottom > stage.bottom + 2)))
      found.push(`button off the screen: ${label} ${name(e)}`);
    for (const [f, s] of B)
      if (e !== f && e.compareDocumentPosition(f) & 4 && !e.contains(f) && scroller(e) === scroller(f)) {
        const x = Math.min(r.right, s.right) - Math.max(r.left, s.left),
          y = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top);
        if (x > 4 * k && y > 4 * k) found.push(`buttons overlap by ${(x / k).toFixed(0)} x ${(y / k).toFixed(0)} pt: ${label} and ${JSON.stringify((f.getAttribute("aria-label") || f.textContent).slice(0, 24))}`);
      }
  }
  return [...new Set(found)];
};

const browser = await pw.chromium.launch();
const probe = await browser.newPage();
await probe.goto(base + "?frame=home-start");
const all = { ...Object.fromEntries((await probe.evaluate(() => Object.keys(game.FRAMES))).map((f) => [f, [f, ""]])), ...EXTRA };
await probe.close();
const ids = Object.keys(all).filter((id) => !only || only.some((o) => id === o || (o.endsWith("*") && id.startsWith(o.slice(0, -1)))));
const report = {}; // what is wrong: where it was seen
for (const size of sizes) {
  const [width, height] = SIZES[size],
    dir = join(out, live ? size + "-live" : size);
  await mkdir(dir, { recursive: true });
  const queue = [...ids];
  await Promise.all(
    [...Array(6)].map(async () => {
      while (queue.length) {
        const id = queue.shift(),
          [frame, js] = all[id],
          ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width < 500 ? 1.25 : 1 }),
          page = await ctx.newPage(),
          errors = [];
        page.on("pageerror", (e) => errors.push("error: " + e.message));
        page.on("response", (r) => r.status() >= 400 && errors.push("missing file " + r.url().replace(base, "")));
        try {
          await page.goto(base + (live ? "" : "?frame=" + frame));
          await page.waitForSelector("body[data-ready]");
          if (live) {
            await page.waitForTimeout(600);
            await page.evaluate((f) => {
              game.ui.popups = [];
              game.FRAMES[f]();
              game.change();
            }, frame);
            await page.waitForTimeout(400);
          }
          if (js) await page.evaluate(js);
          await page.waitForTimeout(live ? 2600 : 350);
          await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
          errors.push(...(await page.evaluate(measure)));
          await page.screenshot({ path: join(dir, id + ".png") });
        } catch (e) {
          errors.push("could not show it: " + e.message.split("\n")[0]);
        }
        errors.forEach((e) => (report[e] ||= []).push(`${size}/${id}`));
        await ctx.close();
      }
    }),
  );
  if (arg("sheets")) {
    const per = width > 700 ? 2 : 4;
    for (let i = 0; i < ids.length; i += per)
      execSync(`montage -label '%t' ${ids.slice(i, i + per).map((d) => `'${join(dir, d + ".png")}'`).join(" ")} -tile ${per}x1 -geometry +6+6 '${join(dir, `_sheet-${String(i / per + 1).padStart(2, "0")}.png`)}'`);
  }
}
await browser.close();
server.close();
const text = Object.entries(report)
  .map(([e, on]) => `${e}\n    ${on.slice(0, 8).join(", ")}${on.length > 8 ? ` and ${on.length - 8} more` : ""}`)
  .sort()
  .join("\n");
await writeFile(join(out, live ? "report-live.txt" : "report.txt"), text + "\n");
console.log(text || "Nothing measured wrong.");
console.log(`\n${ids.length} states on ${sizes.join(", ")}: pictures in ${out}`);
