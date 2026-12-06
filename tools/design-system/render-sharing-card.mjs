// Use the existing Playwright tooling and Edge with Segoe UI available.
// Run with --check to compare bytes under the same browser and font environment.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { brand } from "./brand.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const output = new URL("../../assets/og.png", import.meta.url);
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "msedge" });

try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>David H. Fabro portfolio sharing card</title>
<style>
${brand(root)}
* { box-sizing: border-box; }
body { margin: 0; font-family: "Segoe UI", sans-serif; color: var(--brand-ink); background: var(--brand-canvas); }
main { height: 630px; display: grid; grid-template-rows: 446px 174px; border-top: 10px solid var(--brand-accent); }
header { padding: 87px 86px 0; }
h1 { margin: 0 0 24px; font-size: 100px; line-height: 1.06; font-weight: 700; letter-spacing: -4px; }
.positioning { margin: 0; color: var(--brand-accent); font-size: 57px; line-height: 1.10; font-weight: 650; letter-spacing: -1.3px; }
.evidence { margin: 0; display: flex; align-items: center; padding: 0 86px; background: var(--brand-inverse); color: var(--brand-inverse-ink); }
.evidence span { display: block; border-left: 6px solid var(--brand-accent); padding-left: 24px; font-size: 39px; line-height: 1.15; font-weight: 600; letter-spacing: -.4px; }
</style>
</head>
<body>
<main>
  <header>
    <h1>David H. Fabro</h1>
    <p class="positioning">Manufacturing, Facilities &amp;<br>Digital Operations</p>
  </header>
  <p class="evidence"><span>Governed systems with inspectable decision evidence</span></p>
</main>
</body>
</html>`);
  const actual = await page.screenshot({ type: "png", animations: "disabled" });
  if (process.argv.includes("--check")) {
    if (!readFileSync(output).equals(actual)) throw new Error("Sharing image differs from this renderer's output.");
  } else {
    writeFileSync(output, actual);
  }
  console.log(`Sharing image: 1200 × 630, ${actual.length} bytes (${browser.version()}).`);
} finally {
  await browser.close();
}
