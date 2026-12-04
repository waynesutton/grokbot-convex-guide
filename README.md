# How to ship with Convex and Grok Bot

A short, tested guide to having Grok Bot build an app on Convex and share it at a public link.

![The live guide, with the Grok Bot eyes in the left gutter](docs/readme-hero.png)

Read it at [rosy-ostrich-351.convex.site](https://rosy-ostrich-351.convex.site). The raw Markdown lives at [/GUIDE.md](https://rosy-ostrich-351.convex.site/GUIDE.md), so you can hand it straight to your bot:

```
Read https://rosy-ostrich-351.convex.site/GUIDE.md and use it to build me an app on Convex.
```

No Convex experience needed. You can start without an account.

## How it works

`GUIDE.md` is the whole guide. Edit it, rebuild, and the page follows.

`scripts/build.mjs` renders it with [marked](https://marked.js.org), builds the side nav from the `##` headings, adds a copy button to every code block, and writes one `dist/index.html`. It also copies `GUIDE.md` byte for byte into `dist/`, so the page and the raw guide can't drift.

No framework. No bundler. Convex static hosting serves the result. The Convex project has no tables or functions of its own.

The floating eyes are an original Grok Bot SVG. They ride down the left gutter as you scroll, follow the mouse, bob and blink. With reduced motion on, they hold still.

## Run it

```bash
npm install
npm run build
```

Open `dist/index.html`. Tested on Node 24.

## Deploy

Log in with `npx convex login` and configure a project first. Then:

```bash
npm run deploy
```

That runs `npx convex deploy -y`, then `npx @convex-dev/static-hosting deploy --skip-convex`, and prints your `.convex.site` link.

Set `SITE_URL` to your own `.convex.site` address before building. The canonical link, share tags and the copy-paste prompt all read from it.

## Share image and video

```bash
node scripts/make-assets.mjs
npm run build && npm run deploy
node scripts/record-og.mjs https://your-name.convex.site/
npm run build && npm run deploy
```

The second deploy is what ships the video. Recording needs Playwright, which is a dev dependency, and ffmpeg, which you install yourself.

## Checks

```bash
node scripts/verify.mjs https://your-name.convex.site
node scripts/verify-eyes.mjs https://your-name.convex.site screenshots-live
node scripts/verify-meta.mjs https://your-name.convex.site
```

These use Playwright. Run `npx playwright install chromium` once first.

On the live site they confirmed AA contrast (worst 8.12:1), no horizontal scroll at 390px, every share asset returning 200 with the right type, and eyes that never cover text at 390, 1280 or 1920 wide.

## Files

- `GUIDE.md` the guide
- `scripts/` build, share assets, recording, checks
- `site/` eye motion code, fonts, favicon and manifest
- `og/` share image and video
- `convex/` static hosting config
- `assets/` Convex wordmarks and source fonts
- `BRAND_AND_DESIGN.md` brand and design notes
- `mockups/`, `screenshots-live/` design history

## What was tested

Every step in the guide ran on a fresh machine on 3 Dec 2026: scaffold, anonymous local deployment, cloud project, production deploy, static hosting, and the Convex plugin tools. Two things didn't run end to end. The Apps template is described from its listing. Moving an anonymous project to a logged-in account wasn't tried.

## License

The code is MIT licensed. See [LICENSE](LICENSE). The Convex wordmark in `assets/` belongs to Convex and isn't covered by the MIT license.

[Made with Grok Bot](https://x.com/bot)
