// One place that starts the browser for every script.
// Uses Playwright's bundled Chromium (run `npx playwright install chromium` once).
// Optional environment variables:
//   CHROME_PATH=/path/to/chrome  use your own Chrome or Chromium instead
//   NO_SANDBOX=1                 add --no-sandbox (needed in some containers)
import { chromium } from "playwright";

export const launch = () =>
  chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
    args: process.env.NO_SANDBOX ? ["--no-sandbox"] : [],
  });
