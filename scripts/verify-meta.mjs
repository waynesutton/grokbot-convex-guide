// Usage: node scripts/verify-meta.mjs <baseUrl>  -> parses head tags from raw HTML and checks every asset URL
const base = process.argv[2];
const html = await (await fetch(base + "/")).text();
const head = html.slice(0, html.indexOf("</head>"));
const tags = [...head.matchAll(/<(meta|link)\b([^>]*)>/g)].map((m) => {
  const a = Object.fromEntries([...m[2].matchAll(/([\w:-]+)="([^"]*)"/g)].map((x) => [x[1], x[2]]));
  return { tag: m[1], ...a };
});
const title = head.match(/<title>(.*?)<\/title>/)[1];
console.log("title:", title);
const urls = new Set();
for (const t of tags) {
  if (t.tag === "meta" && (t.property || t.name)) console.log(`meta ${t.property || t.name} = ${t.content}`);
  if (t.tag === "link") console.log(`link rel=${t.rel} href=${t.href}${t.type ? " type=" + t.type : ""}${t.sizes ? " sizes=" + t.sizes : ""}`);
  const u = t.tag === "link" ? t.href : /(image|video|url)/.test(t.property || t.name || "") ? t.content : null;
  if (u && u.startsWith("http")) urls.add(u); else if (u && u.startsWith("/")) urls.add(base + u);
}
const manifest = await (await fetch(base + "/site.webmanifest")).json();
for (const i of manifest.icons) urls.add(base + i.src);
console.log("--- asset checks");
for (const u of urls) {
  const r = await fetch(u);
  const buf = Buffer.from(await r.arrayBuffer());
  const rr = await fetch(u, { headers: { Range: "bytes=0-99" } });
  console.log(r.status, (r.headers.get("content-type") || "").padEnd(22), String(buf.length).padStart(8), "range:" + rr.status, u);
}
const abs = tags.filter((t) => (t.content || t.href || "").startsWith("/") && t.property).length;
console.log("relative og urls:", abs);
