# Brand rules and design notes

## Project rule

No eyebrows. Headings stand alone. There are no small labels, pre-heads, overlines or "Step 1" style labels above a title anywhere in the site, GUIDE.md, these notes or the mockups. If a label carries meaning, that meaning goes into the heading or into plain body text. Side navigation may hold plain links but no heading label.


## Solid color layout (current site)

Colors used on the page:

- Hero and header background: `#261d1d`, close to the convex.dev homepage hero.
- Cream (bottom half and footer): `#F5EEDD`, one solid color.
- Dark panels and the prompt box: `#312828` (a slightly lighter brown), inner rows `#3c3434`, border `#5a5351`.
- Dark text: `#faf4e9` (headline `#ffffff`), muted `#c9c2b8`. Cream text: `#1a1a1a`.
- Primary button: white pill, `#261d1d` text. Secondary: outlined pill with `#5a5351` border.
- Wordmark: official white wordmark, unaltered, on the dark header.

No grid, no stripes, no decorative line or band. The change from dark to cream is a straight color change with no border, shadow or rule. Headings still stand alone (no eyebrows).

## Convex brand rules used

Source: the public brand page https://www.convex.dev/brand.

- **Logo:** the official Convex wordmark SVGs from https://www.convex.dev/resources/logos.zip, copied into `assets/` unaltered. White on the dark header. Never recolor, redraw or add effects, and keep the clear space built into the files.
- **Colors:** official red #EE342F, yellow #F3B01C, purple #8D2676. Only the purple is used, as an accent.
- **Stripes:** the official yellow, red and purple stripe files live in `assets/` for reference. They are not used on this site.
- **Light theme (bottom half):** solid cream #F5EEDD, text #1a1a1a, softer text #4a4238, white panels #FFFCF3, accent purple #8D2676. No grid.
- **Type:** Inter Tight Black for headings, Inter for body, IBM Plex Mono for code, Arial as the fallback. Never Times New Roman. Fonts are bundled in `assets/fonts/` and shipped as subsetted woff2 in `site/fonts/`.
- **Credit:** the footer reads "Made with Grok Bot" with Grok Bot linked to https://x.com/bot.

## The site design (a mix of two mockup directions)

Layered Grid (https://x.com/MSchwaibold/status/2096306405649318139) supplied the 24px-radius panels and the two-column hero. The grid paper was removed after review; the bottom half is solid cream.

Agent Docs (https://x.com/rauchg/status/2094541309579235680, https://x.com/AdhamDannaway/status/2093343847262929064, https://x.com/eeismann/status/2094617015105544445): a left section nav, the real GUIDE.md shown as a file preview, and a one-line prompt with a copy button for handing the guide to a bot.

The page is built from GUIDE.md by `scripts/build.mjs`, so the page and the raw Markdown cannot drift apart.

Motion: only buttons and links respond, at 140ms with cubic-bezier(.23,1,.32,1), `:active` scale, hover wrapped in `(hover:hover) and (pointer:fine)`, `prefers-reduced-motion` honored. Layout: no dividers and no decorative line art.

## Floating Grok Bot eyes

An original SVG (white circle face, two black tilted oval eyes on a dark rounded tile, geometry in `scripts/bot.mjs`; no screenshot is embedded). It is fixed in the left gutter (40px, 56px on screens 1500px and wider, 26px on phones with a 30px page margin so it never touches text) and rides down the gutter as you scroll, with a spring lag, a 3s bob and a blink every few seconds. The eyes look further down as scroll progress rises and follow the mouse for about 2.5s after it moves (mouse only, not touch). `aria-hidden`, `pointer-events:none`, hidden in print. With `prefers-reduced-motion` it is one still pose: no bob, tracking or blink. Code: `site/bot.js`.

Inspiration (bookmarks): MengTo https://x.com/mengto/status/2125125308991090749 (the brief), betomoedano eyes that follow a magnetometer https://x.com/betomoedano/status/2110891492952993949, amananimates scroll-driven animation https://x.com/amananimates/status/2113599514103906657, MengTo pointer-orbit https://x.com/mengto/status/2089252548473688076.

## Metadata and share assets

Head tags in `scripts/build.mjs`: canonical, Open Graph (image with size and alt, video mp4 with size), Twitter `summary_large_image`, theme-color #261d1d, SVG favicon, 32px PNG, 180px apple-touch-icon, web manifest. All URLs are absolute on https://rosy-ostrich-351.convex.site. `twitter:player` is not used: it needs an HTTPS iframe player page and approval from X, and the summary_large_image card already covers the link preview.

`node scripts/make-assets.mjs` regenerates icons, the manifest and `og/og.png` (1200x630, dark #261d1d, headline, white official wordmark, the bot). `node scripts/record-og.mjs <url>` records `og/og.mp4` (1200x630, H.264, yuv420p, 9s, silent, loops) from the live page on a virtual clock: scroll top to bottom and back with the mouse sweeping across, so the bot visibly floats, looks around and blinks. `og/poster.png` is its first frame.

## Earlier mockup directions

`mockups/direction-a` to `direction-d` are the four first-round explorations, re-rendered with no eyebrows. Directions B and C were combined into the live site.
