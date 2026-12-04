// usage: node scripts/shoot.mjs <baseUrl> <outDir>
import { launch } from "./browser.mjs";
import { mkdirSync } from "node:fs";
const [base, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await launch();
for (const [name, w, h, full] of [["desktop", 1280, 800, false], ["full", 1280, 800, true], ["mobile", 390, 844, false], ["mobile-full", 390, 844, true]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(base + "/", { waitUntil: "networkidle" });
  await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: full });
  await p.close();
}
await b.close();
