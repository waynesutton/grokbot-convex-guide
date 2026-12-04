// Builds dist/ from GUIDE.md (the source of truth) plus the hand-authored page shell below.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from "node:fs";
import { Marked } from "marked";
import { botInline } from "./bot.mjs";

const SITE = process.env.SITE_URL ?? "https://rosy-ostrich-351.convex.site";
const md = readFileSync("GUIDE.md", "utf8");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const ICON = {
  copy: '<svg class="i i-copy" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
  check: '<svg class="i i-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  arrow: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  file: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6"/></svg>',
  layout: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4zM4 9h16M9 9v11"/></svg>',
  plug: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3"/></svg>',
  github: '<svg class="gh" viewBox="0 0 98 96" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M48.854 0C21.839 0 0 22 0 49.217c0 21.756 13.993 40.172 33.405 46.69 2.427.49 3.316-1.059 3.316-2.362 0-1.141-.08-5.052-.08-9.127-13.59 2.934-16.42-5.867-16.42-5.867-2.184-5.704-5.42-7.17-5.42-7.17-4.448-3.015.324-3.015.324-3.015 4.934.326 7.523 5.052 7.523 5.052 4.367 7.496 11.404 5.378 14.235 4.074.404-3.178 1.699-5.378 3.074-6.6-10.839-1.141-22.243-5.378-22.243-24.283 0-5.378 1.94-9.778 5.014-13.2-.485-1.222-2.184-6.275.486-13.038 0 0 4.125-1.304 13.426 5.052a46.97 46.97 0 0 1 12.214-1.63c4.125 0 8.33.571 12.213 1.63 9.302-6.356 13.427-5.052 13.427-5.052 2.67 6.763.97 11.816.485 13.038 3.155 3.422 5.015 7.822 5.015 13.2 0 18.905-11.404 23.06-22.324 24.283 1.78 1.548 3.316 4.481 3.316 9.126 0 6.6-.08 11.897-.08 13.526 0 1.304.89 2.853 3.316 2.364 19.412-6.52 33.405-24.935 33.405-46.691C97.707 22 75.788 0 48.854 0z"/></svg>',
};
const copyBtn = (label) =>
  `<button class="copy" type="button" aria-label="${esc(label)}">${ICON.copy}${ICON.check}</button>`;

// ---- parse GUIDE.md
const lexer = new Marked({ gfm: true });
const tokens = lexer.lexer(md);
const h1 = tokens.find((t) => t.type === "heading" && t.depth === 1).text;
const intro = tokens.find((t) => t.type === "paragraph");
const sections = [];
let cur = null;
let pub = null; // a closed <details> block at the bottom of GUIDE.md
for (const t of tokens) {
  if (t.type === "html" && /^<details[\s>]/.test(t.raw)) { pub = { open: t.raw, tokens: [] }; cur = null; }
  else if (pub) pub.tokens.push(t);
  else if (t.type === "heading" && t.depth === 2) { cur = { title: t.text, tokens: [] }; sections.push(cur); }
  else if (cur) cur.tokens.push(t);
}

const m = new Marked({
  gfm: true,
  renderer: {
    code({ text }) {
      return `<div class="code"><pre><code>${esc(text.replace(/\n$/, ""))}</code></pre>${copyBtn("Copy this prompt")}</div>\n`;
    },
    link({ href, tokens }) {
      return `<a href="${esc(href)}">${this.parser.parseInline(tokens)}</a>`;
    },
  },
});
const introHtml = m.parseInline(intro.text);
const START = "Pick a starting point";
const PUB_ID = "publish-to-github";
const navItems = sections.map((s) => ({ id: slug(s.title), title: s.title }));
if (pub) navItems.push({ id: PUB_ID, title: "Publish to GitHub" });
const CHEV = `<svg class="chev" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;

const contentHtml = sections
  .filter((s) => s.title !== START)
  .map((s) => `<section id="${slug(s.title)}"><h2>${esc(s.title)}</h2>\n${m.parser(s.tokens)}</section>`)
  .join("\n");
let pubHtml = "";
if (pub) {
  const summary = (pub.open.match(/<summary>([\s\S]*?)<\/summary>/) || [])[1] || "Details";
  const body = pub.tokens.filter((t) => !(t.type === "html" && /^<\/details>\s*$/.test(t.raw)));
  pubHtml = `<details class="pub" id="${PUB_ID}"><summary><span>${esc(summary.trim())}</span>${CHEV}</summary><div class="pub-body">\n${m.parser(body)}</div></details>`;
}

// ---- GUIDE.md preview (first lines of the real file)
const lines = md.split("\n").slice(0, 7);
let fence = false;
const previewHtml = lines
  .map((l, i) => {
    if (l.startsWith("```")) { fence = !fence; return `<span data-n="${i + 1}" class="m">${esc(l)}</span>`; }
    const cls = fence ? "c" : l.startsWith("#") ? "h" : "m";
    return `<span data-n="${i + 1}" class="${cls}">${esc(l) || " "}</span>`;
  })
  .join("");

const BOT_JS = readFileSync("site/bot.js", "utf8");
const DESC = "A short, tested guide to building an app with Grok Bot and Convex and sharing it at a public link.";
const SITE_NAME = "Ship with Convex and Grok Bot";
const OG_ALT = "How to ship with Convex and Grok Bot, with the Convex wordmark and the Grok Bot eyes on a dark background.";
const PROMPT = `Read ${SITE}/GUIDE.md and use it to build me an app on Convex.`;
const TEMPLATE = "https://x.ai/bot/OPLop__-mqSsyQheR5JYv";
const PLUGIN = "https://x.ai/bot/plugin/233";

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(h1)}</title>
<meta name="description" content="${esc(DESC)}">
<meta name="robots" content="index, follow">
<meta name="theme-color" content="#261d1d">
<link rel="canonical" href="${SITE}/">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/icon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">
<link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(SITE_NAME)}">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${esc(h1)}">
<meta property="og:description" content="${esc(DESC)}">
<meta property="og:url" content="${SITE}/">
<meta property="og:image" content="${SITE}/og/og.png">
<meta property="og:image:secure_url" content="${SITE}/og/og.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(OG_ALT)}">
<meta property="og:video" content="${SITE}/og/og.mp4">
<meta property="og:video:secure_url" content="${SITE}/og/og.mp4">
<meta property="og:video:type" content="video/mp4">
<meta property="og:video:width" content="1200">
<meta property="og:video:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(h1)}">
<meta name="twitter:description" content="${esc(DESC)}">
<meta name="twitter:image" content="${SITE}/og/og.png">
<meta name="twitter:image:alt" content="${esc(OG_ALT)}">
<style>
@font-face{font-family:"Inter Tight";src:url("/fonts/InterTight.woff2") format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:"Inter";src:url("/fonts/Inter.woff2") format("woff2");font-weight:100 900;font-display:swap}
@font-face{font-family:"Plex Mono";src:url("/fonts/PlexMono.woff2") format("woff2");font-weight:400;font-display:swap}
:root{--dark:#261d1d;--panel:#312828;--row:#3c3434;--border:#5a5351;--lace:#faf4e9;--mute:#c9c2b8;--cream:#F5EEDD;--light-panel:#FFFCF3;--light-row:#F3EAD9;--ink:#1a1a1a;--soft:#4a4238;--purple:#8D2676;--ease:cubic-bezier(.23,1,.32,1)}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{background:var(--cream);color:var(--ink);font-family:Inter,Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6}
a{color:inherit;text-underline-offset:3px}
a:focus-visible,button:focus-visible{outline:3px solid var(--purple);outline-offset:2px}
.in{max-width:1280px;margin:0 auto;padding:0 48px}
.top{background:var(--dark);color:var(--lace)}
header{background:transparent;height:72px}
header .in{height:72px;display:flex;align-items:center;justify-content:space-between}
header img{height:52px;display:block;margin-left:-14px}
header nav{display:flex;gap:32px}
header nav a{color:var(--lace);font-weight:700;text-decoration:none}
@media (hover:hover) and (pointer:fine){header nav a:hover{text-decoration:underline}}
.hero{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:48px;padding-top:64px;padding-bottom:80px;align-items:start}
h1{font-family:"Inter Tight",Arial,Helvetica,sans-serif;font-weight:900;font-size:64px;line-height:1;letter-spacing:-.035em;text-wrap:balance;color:#fff}
.lead{font-size:20px;line-height:1.5;color:var(--mute);margin-top:24px;max-width:560px}
.lead code{font-size:.85em}
.hand{margin-top:32px;color:var(--mute)}
.cmd{position:relative;margin-top:12px;background:var(--panel);border:1px solid var(--border);border-radius:16px;padding:16px 64px 16px 16px;font-family:"Plex Mono",ui-monospace,Menlo,Consolas,monospace;font-size:14px;line-height:1.6;word-break:break-word;color:var(--lace)}
.stack{display:flex;flex-direction:column;gap:24px}
.card{background:var(--panel);border:1px solid var(--border);border-radius:24px;padding:24px;display:flex;flex-direction:column;gap:16px}
.card .top{display:flex;align-items:center;gap:16px;background:transparent;color:inherit}
.ico{width:48px;height:48px;border-radius:16px;background:#180f0f;display:grid;place-items:center;flex:none}
.ico .i{stroke:var(--lace)}
h2{font-family:"Inter Tight",Arial,Helvetica,sans-serif;font-weight:900;letter-spacing:-.03em}
.card h2{font-size:24px;line-height:1.15;font-weight:700;letter-spacing:-.02em;color:var(--lace)}
.card p{color:var(--mute)}
.url{position:relative;background:var(--row);border:1px solid var(--border);border-radius:16px;padding:12px 64px 12px 16px;font-family:"Plex Mono",ui-monospace,Menlo,Consolas,monospace;font-size:14px;word-break:break-all;color:var(--lace)}
.btn{align-self:flex-start;display:inline-flex;gap:8px;align-items:center;background:#fff;color:var(--dark);text-decoration:none;font-weight:700;padding:12px 24px;border-radius:999px;border:2px solid #fff;transition:transform 140ms var(--ease)}
.btn:active{transform:scale(.97)}
.btn .i{stroke:var(--dark)}
.btn-secondary{background:transparent;color:var(--lace);border-color:var(--border)}
.btn-secondary .i{stroke:var(--lace)}
.i{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.copy{position:absolute;top:50%;right:8px;transform:translateY(-50%);width:44px;height:44px;border:0;border-radius:12px;background:transparent;color:var(--lace);display:grid;place-items:center;cursor:pointer;transition:background 140ms var(--ease),transform 140ms var(--ease)}
.code .copy{top:8px;transform:none;color:var(--ink)}
.copy:active{transform:translateY(-50%) scale(.95)}
.code .copy:active{transform:scale(.95)}
@media (hover:hover) and (pointer:fine){.top .copy:hover{background:var(--row)}.code .copy:hover,.bottom .copy:hover{background:var(--light-row)}}
.copy .i-check{display:none;stroke:var(--lace)}
.code .copy .i-check{stroke:var(--purple)}
.copy.done .i-copy{display:none}
.copy.done .i-check{display:block}
.bottom{background:var(--cream);color:var(--ink)}
.docs{display:grid;grid-template-columns:200px minmax(0,1fr) 340px;gap:48px;padding-top:64px;padding-bottom:96px;align-items:start}
.side{position:sticky;top:24px;display:flex;flex-direction:column}
.side a{color:var(--soft);text-decoration:none;padding:8px 0;line-height:1.35;transition:color 140ms var(--ease)}
.side a[aria-current="true"]{color:var(--ink);font-weight:700}
@media (hover:hover) and (pointer:fine){.side a:hover{color:var(--ink)}}
.content{min-width:0;max-width:680px}
.content section{scroll-margin-top:24px;margin-top:64px}
.content section:first-child{margin-top:0}
.content h2{font-size:32px;line-height:1.1;margin-bottom:16px;color:var(--ink)}
.content p,.content ul,.content ol{margin:12px 0}
.content ul,.content ol{padding-left:24px}
.content li{margin:8px 0;padding-left:4px}
.content :not(pre)>code,.lead code{font-family:"Plex Mono",ui-monospace,Menlo,Consolas,monospace;font-size:.88em;background:var(--light-row);padding:2px 6px;border-radius:6px;word-break:break-word}
.lead code{background:var(--row);color:var(--lace)}
.pub{margin-top:64px;background:var(--light-panel);border-radius:20px;scroll-margin-top:24px}
.pub>summary{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:64px;padding:16px 24px;font-size:18px;font-weight:700;line-height:1.3;color:var(--ink);cursor:pointer;list-style:none;border-radius:20px;-webkit-tap-highlight-color:transparent}
.pub>summary::-webkit-details-marker{display:none}
.pub>summary:focus-visible{outline:3px solid var(--purple);outline-offset:3px}
.pub .chev{flex:none;transition:transform 180ms var(--ease)}
.pub[open] .chev{transform:rotate(180deg)}
.pub-body{padding:0 24px 24px}
.pub-body>:first-child{margin-top:4px}
.pub-body .code{background:var(--light-row)}
.pub-body .code .copy:hover{background:var(--cream)}
@media (hover:hover) and (pointer:fine){.pub>summary:hover .chev{color:var(--purple)}}
@media (prefers-reduced-motion:reduce){.pub .chev{transition:none}}
.code{position:relative;background:var(--light-panel);border-radius:16px;margin:16px 0}
.code pre{padding:16px 64px 16px 16px;overflow-x:auto}
.code code{font-family:"Plex Mono",ui-monospace,Menlo,Consolas,monospace;font-size:14px;line-height:1.6;white-space:pre-wrap;word-break:break-word}
#pick-a-starting-point{scroll-margin-top:24px}
.file{position:sticky;top:24px;border-radius:24px;overflow:hidden;background:var(--light-panel);max-height:calc(100vh - 48px)}
.file .bar{background:var(--ink);padding:12px 20px;display:flex;align-items:center;gap:12px;font-family:"Plex Mono",ui-monospace,Menlo,Consolas,monospace;font-size:14px}
.file .bar a{color:var(--cream);text-decoration:none}
@media (hover:hover) and (pointer:fine){.file .bar a:hover{text-decoration:underline}}
.file .bar .i{stroke:var(--cream)}
.file pre{font-family:"Plex Mono",ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.7;padding:16px 0}
.file pre span{display:block;padding:0 16px 0 52px;position:relative;white-space:pre-wrap;word-break:break-word}
.file pre span::before{content:attr(data-n);position:absolute;left:0;width:36px;text-align:right;color:var(--soft)}
.file .h{font-weight:700}.file .c{color:var(--purple)}.file .m{color:var(--soft)}
footer{background:var(--cream);color:var(--ink);padding:32px 0 40px}
footer .in{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px 32px;padding-left:64px}
footer .credit{margin:0}
footer .links{display:flex;flex-wrap:wrap;align-items:center;gap:8px 24px}
footer a{color:var(--ink);font-weight:700;text-decoration:none}
footer .links a{display:inline-flex;align-items:center;gap:8px}
footer .gh{width:16px;height:16px;display:block;flex:none}
@media (hover:hover) and (pointer:fine){footer a:hover{text-decoration:underline}}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (max-width:1100px){
.docs{grid-template-columns:200px minmax(0,1fr)}
.file{grid-column:2;grid-row:1;position:static;max-height:none}
.content{grid-column:2;grid-row:2;max-width:none}
.side{grid-row:1/3}}
.bot{position:fixed;left:calc(max(0px,(100% - 1280px)/2) + 4px);top:0;width:40px;height:40px;z-index:40;pointer-events:none;will-change:transform;transform:translate3d(0,88px,0)}
.bot svg{display:block;width:100%;height:100%}
@media (min-width:1500px){.bot{width:56px;height:56px;left:calc((100% - 1280px)/2 - 12px)}}
@media print{.bot{display:none}}
@media (max-width:900px){
.hero{grid-template-columns:1fr;padding-top:48px;padding-bottom:56px}
}
@media (max-width:800px){
.in{padding-left:30px;padding-right:30px}
.pub>summary{padding:14px 18px;font-size:17px}
.pub-body{padding:0 18px 20px}
footer .in{padding-left:48px;padding-right:20px}
.bot{left:2px;width:26px;height:26px}
header,header .in{height:60px}header img{height:44px}header nav{gap:20px}
h1{font-size:42px}.lead{font-size:18px}
.card{padding:20px}
.docs{grid-template-columns:minmax(0,1fr);gap:24px;padding-top:32px;padding-bottom:64px}
.side{position:static;flex-direction:row;gap:24px;overflow-x:auto;grid-row:auto;padding-bottom:8px;-webkit-overflow-scrolling:touch}
.side a{white-space:nowrap}
.file{display:none}
.content{grid-column:1;grid-row:auto}
.content h2{font-size:28px}
.content section{margin-top:48px}
.pub{margin-top:48px}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}
</style>
</head>
<body>
${botInline()}
<div class="top">
<header><div class="in"><img src="/brand/wordmark-white.svg" alt="Convex"><nav aria-label="Site"><a href="/GUIDE.md">Raw Markdown</a><a href="https://docs.convex.dev">Convex docs</a></nav></div></header>
<div class="in hero">
<div>
<h1>${esc(h1)}</h1>
<p class="lead">${introHtml}</p>
<p class="hand">Hand this guide to your bot with one line:</p>
<div class="cmd" id="prompt">${esc(PROMPT)}${copyBtn("Copy the prompt")}</div>
</div>
<div class="stack" id="pick-a-starting-point">
<div class="card">
<div class="top"><div class="ico">${ICON.layout}</div><h2>Apps template</h2></div>
<p>The recommended start for a new app. It builds a Vite, React and TypeScript app on Convex, reads the current Convex docs first, develops on an anonymous local deployment and hosts the frontend on Convex.</p>
<div class="url" data-copy="${TEMPLATE}">x.ai/bot/OPLop__-mqSsyQheR5JYv${copyBtn("Copy the template link")}</div>
<a class="btn" href="${TEMPLATE}">Use the template ${ICON.arrow}</a>
</div>
<div class="card">
<div class="top"><div class="ico">${ICON.plug}</div><h2>Convex plugin</h2></div>
<p>Works for a new or an existing app. It gives your bot Convex tools: list functions and tables, read data and logs, run functions.</p>
<div class="url" data-copy="${PLUGIN}">x.ai/bot/plugin/233${copyBtn("Copy the plugin link")}</div>
<a class="btn btn-secondary" href="${PLUGIN}">Add the plugin ${ICON.arrow}</a>
</div>
</div>
</div>
</div>
<div class="bottom">
<main class="in docs">
<nav class="side" aria-label="Sections">
${navItems.map((n) => `<a href="#${n.id}">${esc(n.title)}</a>`).join("\n")}
</nav>
<div class="content">
${contentHtml}
${pubHtml}
</div>
<aside class="file" aria-label="The guide as plain Markdown">
<div class="bar">${ICON.file}<a href="/GUIDE.md">GUIDE.md</a></div>
<pre>${previewHtml}</pre>
</aside>
</main>
<footer><div class="in"><p class="credit">Made with <a href="https://x.com/bot" target="_blank" rel="noopener">Grok Bot</a></p>
<nav class="links" aria-label="Footer">
<a href="https://github.com/waynesutton/grokbot-convex-guide" target="_blank" rel="noopener">${ICON.github}GitHub</a>
<a href="https://www.convex.dev" target="_blank" rel="noopener">Convex</a>
<a href="https://docs.convex.dev" target="_blank" rel="noopener">Docs</a>
<a href="https://www.convex.dev/community" target="_blank" rel="noopener">Discord</a>
</nav></div></footer>
</div>
<div class="sr" id="live" role="status" aria-live="polite"></div>
<script>${BOT_JS}</script>
<script>
(function () {
  var live = document.getElementById("live");
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta); return ok;
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  document.querySelectorAll("button.copy").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var host = btn.parentElement, text;
      if (host.hasAttribute("data-copy")) text = host.getAttribute("data-copy");
      else if (host.id === "prompt") text = host.firstChild.textContent;
      else text = host.querySelector("code").textContent;
      copy(text).then(function (ok) {
        live.textContent = ok ? "Copied" : "Copy failed";
        if (!ok) return;
        btn.classList.add("done");
        setTimeout(function () { btn.classList.remove("done"); live.textContent = ""; }, 1600);
      });
    });
  });
  var pubEl = document.getElementById("publish-to-github");
  function openPub() { if (pubEl && location.hash === "#publish-to-github") pubEl.open = true; }
  window.addEventListener("hashchange", openPub); openPub();
  [].slice.call(document.querySelectorAll('.side a[href="#publish-to-github"]')).forEach(function (a) { a.addEventListener("click", function () { if (pubEl) pubEl.open = true; }); });
  var links = [].slice.call(document.querySelectorAll(".side a"));
  var targets = links.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
  function mark(i) { links.forEach(function (a, j) { if (j === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }); }
  function onScroll() {
    var idx = 0;
    targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= 120) idx = i; });
    mark(idx);
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
})();
</script>
</body>
</html>
`;

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/brand", { recursive: true });
mkdirSync("dist/fonts", { recursive: true });
writeFileSync("dist/index.html", page);
cpSync("GUIDE.md", "dist/GUIDE.md");
cpSync("assets/wordmark-white.svg", "dist/brand/wordmark-white.svg");
cpSync("site/fonts", "dist/fonts", { recursive: true });
cpSync("site/public", "dist", { recursive: true });
mkdirSync("dist/og", { recursive: true });
for (const f of ["og.png", "og.mp4", "poster.png"]) if (existsSync("og/" + f)) cpSync("og/" + f, "dist/og/" + f);
console.log("built dist/ for", SITE);
