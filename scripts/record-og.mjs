// Records og/og.mp4 from a live URL using a virtual clock, so every frame is exact and the loop is clean.
// Usage: node scripts/record-og.mjs <url>
import { launch } from "./browser.mjs";
import { mkdirSync, rmSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const url = process.argv[2] ?? "https://rosy-ostrich-351.convex.site/";
const FPS = 30, DUR = 9, N = FPS * DUR;
const dir = "/tmp/og-frames";
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });

const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
await page.addInitScript(() => { Math.random = () => 0.3; });
await page.clock.install({ time: 0 });
await page.clock.pauseAt(1000); // virtual time only moves when we step it
await page.goto(url, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const maxScroll = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
const lerp = (a, b, t) => a + (b - a) * t;
let pointerActive = false;
for (let i = 0; i < N; i++) {
  const t = i / FPS;
  let p;
  if (t < 0.8) p = 0;
  else if (t < 4.0) p = ease((t - 0.8) / 3.2);
  else if (t < 4.6) p = 1;
  else if (t < 8.0) p = 1 - ease((t - 4.6) / 3.4);
  else p = 0;
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(p * maxScroll));
  if (t >= 1.2 && t <= 3.0) {
    const u = (t - 1.2) / 1.8;
    const x = lerp(520, 1000, 0.5 - 0.5 * Math.cos(u * Math.PI * 2));
    const y = lerp(330, 150, 0.5 - 0.5 * Math.cos(u * Math.PI * 2 * 0.5 + Math.PI * 0.2));
    await page.mouse.move(x, y);
  }
  await page.clock.runFor(1000 / FPS);
  await page.screenshot({ path: `${dir}/f${String(i).padStart(4, "0")}.png` });
}
await browser.close();
mkdirSync("og", { recursive: true });
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `${dir}/f%04d.png`,
  "-an", "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p", "-crf", "24", "-preset", "slow",
  "-movflags", "+faststart", "-r", String(FPS), "og/og.mp4"], { stdio: "inherit" });
copyFileSync(`${dir}/f0000.png`, "og/poster.png");
console.log("done");
