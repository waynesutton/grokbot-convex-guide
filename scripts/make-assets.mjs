// Generates favicon, touch icons, manifest and the 1200x630 OG image from the shared bot geometry.
import { launch } from "./browser.mjs";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { botSvg, TILE } from "./bot.mjs";

const SITE = process.env.SITE_URL ?? "https://rosy-ostrich-351.convex.site";
mkdirSync("site/public", { recursive: true });
mkdirSync("og", { recursive: true });

writeFileSync("site/public/favicon.svg", botSvg({ size: 64 }) + "\n");
// Look down and to the right, like the live page does at rest.
const looking = ' transform="translate(2.1 -1.3)"';
const browser = await launch();

async function png(svg, size, file, bg = "transparent") {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<body style="margin:0;background:${bg}">${svg.replace(/width="\d+" height="\d+"/, `width="${size}" height="${size}"`)}</body>`);
  await page.screenshot({ path: file, omitBackground: bg === "transparent", clip: { x: 0, y: 0, width: size, height: size } });
  await page.close();
}
await png(botSvg({ rx: 14 }), 32, "site/public/icon-32.png");
await png(botSvg({ rx: 14 }), 192, "site/public/icon-192.png");
await png(botSvg({ rx: 14 }), 512, "site/public/icon-512.png");
// iOS rounds the corners itself, so the touch icon is a full-bleed square.
await png(botSvg({ rx: 0 }), 180, "site/public/apple-touch-icon.png", TILE);

writeFileSync("site/public/site.webmanifest", JSON.stringify({
  name: "How to ship with Convex and Grok Bot",
  short_name: "Ship with Convex",
  description: "A short, tested guide to building an app with Grok Bot and Convex.",
  start_url: "/",
  display: "browser",
  background_color: "#261d1d",
  theme_color: "#261d1d",
  icons: [
    { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
  ],
}, null, 2) + "\n");

// OG image
const wm = readFileSync("assets/wordmark-white.svg", "utf8");
const font = (f) => readFileSync(`site/fonts/${f}`).toString("base64");
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:"Inter Tight";src:url(data:font/woff2;base64,${font("InterTight.woff2")}) format("woff2");font-weight:100 900}
html,body{margin:0}
body{width:1200px;height:630px;background:#261d1d;position:relative;overflow:hidden;font-family:"Inter Tight",Arial,sans-serif}
.wm{position:absolute;left:28px;top:22px;height:130px}
.wm svg{height:130px;width:auto;display:block}
h1{position:absolute;left:72px;bottom:64px;margin:0;width:720px;color:#fff;font-weight:900;font-size:96px;line-height:1;letter-spacing:-.02em}
.bot{position:absolute;right:84px;top:165px;width:300px;height:300px}
</style>
<div class="wm">${wm}</div>
<h1>How to ship with Convex and Grok Bot</h1>
<div class="bot">${botSvg({ size: 300, rx: 18, eyesAttr: looking })}</div>`;
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: "og/og.png" });
await browser.close();
console.log("assets done");
