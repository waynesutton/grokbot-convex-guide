// Usage: node scripts/verify-eyes.mjs <baseUrl> <outDir>
import { launch } from "./browser.mjs";
const base = process.argv[2] ?? "http://localhost:4173";
const out = process.argv[3] ?? "screenshots-live";
const browser = await launch();
const errors = [];
async function run(name, vp, mobile) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${name}: ${m.text()}`); });
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(base, { waitUntil: "networkidle" });
  const res = {};
  for (const [label, frac] of [["top", 0], ["mid", 0.5], ["bottom", 1]]) {
    await page.evaluate((f) => window.scrollTo(0, f * (document.documentElement.scrollHeight - innerHeight)), frac);
    await page.waitForTimeout(2200);
    if (name === "desktop" && label === "mid") await page.mouse.move(700, 500);
    if (name === "desktop" && label === "mid") await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/eyes-${name === "desktop" ? label : name + (label === "mid" ? "" : "-" + label)}.png` });
    // overlap check: bot rect vs every text-bearing element and the logo
    res[label] = await page.evaluate(() => {
      const b = document.getElementById("bot").getBoundingClientRect();
      const hits = [];
      const els = [...document.querySelectorAll("body *")].filter((e) => !e.closest("#bot") && e.id !== "bot");
      for (const e of els) {
        const hasText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (!hasText && e.tagName !== "IMG") continue;
        const rng = document.createRange(); rng.selectNodeContents(e);
        for (const r of rng.getClientRects()) {
          if (r.width && r.height && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) hits.push(e.tagName + ":" + (e.textContent || "").trim().slice(0, 30));
        }
      }
      const cs = getComputedStyle(document.getElementById("bot"));
      return { rect: [b.left, b.top, b.width, b.height].map((n) => +n.toFixed(1)), hits, pe: cs.pointerEvents, aria: document.getElementById("bot").getAttribute("aria-hidden"), hscroll: document.documentElement.scrollWidth > innerWidth };
    });
  }
  await ctx.close();
  return res;
}
const r1 = await run("desktop", { width: 1280, height: 800 }, false);
const r2 = await run("mobile", { width: 390, height: 844 }, true);
const r3 = await run("wide", { width: 1920, height: 1080 }, false);
console.log(JSON.stringify({ desktop: r1, mobile: r2, wide: r3, consoleErrors: errors }, null, 1));
await browser.close();
