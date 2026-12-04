// usage: node scripts/verify.mjs <baseUrl>
import { launch } from "./browser.mjs";
const base = process.argv[2];
const b = await launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, permissions: ["clipboard-read", "clipboard-write"] });
const p = await ctx.newPage();
const consoleMsgs = [], failed = [], bad = [];
p.on("console", (m) => { if (["error", "warning"].includes(m.type())) consoleMsgs.push(`${m.type()}: ${m.text()}`); });
p.on("pageerror", (e) => consoleMsgs.push("pageerror: " + e.message));
p.on("requestfailed", (r) => failed.push(r.url()));
p.on("response", (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); });
await p.goto(base + "/", { waitUntil: "networkidle" });
const out = {};

// 1. DOM eyebrow checks
out.dom = await p.evaluate(() => {
  const r = { uppercase: [], tracking: [], badWords: [], precedingLabels: [], fonts: [], h1: document.querySelectorAll("h1").length };
  const all = [...document.querySelectorAll("body *")];
  for (const el of all) {
    const cs = getComputedStyle(el);
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!hasText) continue;
    if (cs.textTransform !== "none") r.uppercase.push(el.tagName + ":" + el.textContent.trim().slice(0, 30));
    const ls = parseFloat(cs.letterSpacing);
    if (!isNaN(ls) && ls > 0.01) r.tracking.push(el.tagName + ":" + cs.letterSpacing);
    if (/kicker|eyebrow|overline|pre-?head/i.test(el.textContent) && el.children.length === 0) r.badWords.push(el.textContent.slice(0, 40));
  }
  const text = document.body.innerText;
  if (/kicker|eyebrow|overline/i.test(text)) r.badWords.push("body text match");
  if (/hackathon|chiang mai|luma|credit/i.test(document.documentElement.outerHTML)) r.event = "EVENT WORD FOUND";
  for (const h of document.querySelectorAll("h1,h2,h3")) {
    let s = h.previousElementSibling;
    if (s && !/^H[1-6]$/.test(s.tagName) && s.textContent.trim().length && s.textContent.trim().length < 40 && !["P","UL","OL","DIV","SECTION"].includes(s.tagName)) r.precedingLabels.push(h.textContent + " <- " + s.textContent.trim());
    // also: a short label element directly before a heading inside the same parent
    if (s && s.children.length === 0 && s.textContent.trim().length < 25 && !["IMG"].includes(s.tagName)) r.precedingLabels.push("short sibling before " + h.textContent + ": " + s.textContent.trim());
  }
  r.fonts = [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family);
  r.fontFamilies = [...new Set(all.map((e) => getComputedStyle(e).fontFamily))];
  r.navLabel = [...document.querySelectorAll(".side > *")].map((e) => e.tagName);
  return r;
});

// 2. contrast
out.contrast = await p.evaluate(() => {
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const parse = (s) => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const a = m[1].split(",").map((x) => parseFloat(x)); return { rgb: a.slice(0, 3), a: a[3] ?? 1 }; };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0.99) return c.rgb; } return [247, 238, 221]; };
  const res = []; let worst = 99;
  for (const el of document.querySelectorAll("body *")) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.display === "none") continue;
    const fg = parse(cs.color).rgb, bg = bgOf(el);
    const L1 = lum(fg), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight) >= 700;
    const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
    worst = Math.min(worst, ratio);
    if (ratio < need) res.push(`${el.tagName} "${el.textContent.trim().slice(0, 25)}" ${ratio.toFixed(2)} < ${need}`);
  }
  return { failures: res, worst: worst.toFixed(2) };
});

// 3. links
out.links = await p.evaluate(() => [...new Set([...document.querySelectorAll("a[href]")].map((a) => a.href))]);

// 4. copy buttons
// copy buttons inside the closed GitHub toggle are hidden until it opens
out.pubClosedOnLoad = await p.evaluate(() => { const d = document.querySelector("details.pub"); return d ? !d.open : null; });
await p.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
const btns = await p.$$("button.copy");
out.copy = [];
for (const [i, btn] of btns.entries()) {
  await btn.scrollIntoViewIfNeeded();
  await btn.click();
  await p.waitForTimeout(150);
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  const done = await btn.evaluate((e) => e.classList.contains("done"));
  const label = await btn.getAttribute("aria-label");
  const box = await btn.boundingBox();
  out.copy.push({ i, label, done, size: `${Math.round(box.width)}x${Math.round(box.height)}`, clip: clip.slice(0, 70) });
  await p.waitForTimeout(1700);
}

// 5. mobile
const m = await ctx.newPage(); await m.setViewportSize({ width: 390, height: 844 });
await m.goto(base + "/", { waitUntil: "networkidle" });
out.mobile = await m.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: innerWidth, overflowing: [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest(".side")).slice(0, 5).map((e) => e.tagName + "." + e.className), minFont: Math.min(...[...document.querySelectorAll("body *")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))) }));
const mb = await m.$$("button.copy"); let mc = 0; for (const x of mb) { if (await x.isVisible()) { await x.click(); mc++; } }
out.mobile.copyButtonsClicked = mc;
// 6. raw md
const raw = await ctx.request.get(base + "/GUIDE.md");
out.raw = { status: raw.status(), type: raw.headers()["content-type"], firstLine: (await raw.text()).split("\n")[0] };
out.console = consoleMsgs; out.failedRequests = failed; out.badResponses = bad;
console.log(JSON.stringify(out, null, 1));
await b.close();
