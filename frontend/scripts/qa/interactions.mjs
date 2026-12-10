// Part of the frontend QA kit (see README "Checking performance and layout").
// Needs a running app: npm run build && npm start (or npm run dev). BASE_URL defaults to http://localhost:3000.
// Uses your installed Google Chrome (or CHROME_PATH). Output goes to qa-output/ (git-ignored).
// Measures interaction latency (Event Timing API, like INP) for real UI actions under 4x CPU throttling.
import { chromium } from "playwright-core";
const B = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 850 } });
await ctx.addInitScript(() => {
  window.__ev = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => e.interactionId && window.__ev.push([Math.round(e.duration), e.name, (e.target && (e.target.getAttribute("aria-label") || e.target.textContent || e.target.tagName) || "").slice(0, 30), Math.round(e.processingStart - e.startTime), Math.round(e.processingEnd - e.processingStart), Math.round(e.startTime + e.duration - e.processingEnd)]))).observe({ type: "event", durationThreshold: 16, buffered: true });
});
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
const errs = []; page.on("pageerror", (e) => errs.push(e.message));
async function measure(name, url, fn) {
  if (url) { await page.goto(B + url, { waitUntil: "networkidle" }); await page.waitForTimeout(800); }
  await page.evaluate(() => (window.__ev = []));
  await fn();
  await page.waitForTimeout(500);
  const ev = await page.evaluate(() => window.__ev);
  const worst = ev.length ? Math.max(...ev.map((x) => x[0])) : 0; const top = [...ev].sort((a, b) => b[0] - a[0]).slice(0, 3).map((x) => `${x[0]}ms ${x[1]} "${x[2]}" [in ${x[3]} / run ${x[4]} / paint ${x[5]}]`).join(" ; ");
  console.log(`${name.padEnd(34)} interactions>16ms: ${String(ev.length).padStart(2)}  worst ${String(worst).padStart(4)}ms ${worst > 200 ? "  <-- SLOW" : worst > 100 ? "  (ok-ish)" : ""}\n     ${top}`);
}
await measure("dashboard: filter + search", "/", async () => {
  await page.click("[role=radio]:has-text('Referable')"); await page.click("[role=radio]:has-text('All')");
  await page.fill("input[aria-label^='Filter by']", "P-04"); await page.fill("input[aria-label^='Filter by']", "");
});
await measure("cmd+K open, type, close", null, async () => {
  await page.keyboard.press("Control+k"); await page.waitForTimeout(300); await page.keyboard.type("scr_00"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("Escape");
});
await measure("screen: sample + biomarker typing", "/screen", async () => {
  await page.click("button:has-text('Referable DR')"); await page.waitForTimeout(1500);
  const inputs = page.locator("input[type=number]");
  for (let i = 0; i < 6; i++) await inputs.nth(i).type("123", { delay: 30 });
  await page.click("[role=radio]:has-text('Female')");
});
await measure("result: opacity slider + toggles", "/result/scr_001", async () => {
  const thumb = page.locator("[role=slider][aria-label='Heatmap opacity']");
  await thumb.focus(); for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowLeft");
  await page.click("[aria-label='Show Grad-CAM heatmap']"); await page.click("[aria-label='Show Grad-CAM heatmap']");
  await page.click("button:has-text('Compare original')"); await page.waitForTimeout(600); await page.click("button:has-text('Exit compare')");
});
await measure("what-if: drag sliders", "/result/scr_001/risk", async () => {
  const s = page.locator("[role=slider]").first(); const box = await s.boundingBox();
  await page.mouse.move(box.x + 9, box.y + 9); await page.mouse.down();
  for (let i = 0; i < 25; i++) await page.mouse.move(box.x + 9 - i * 8, box.y + 9);
  await page.mouse.up();
  await page.click("button:has-text('Typical targets')"); await page.waitForTimeout(500);
});
await measure("report: switch language + copy", "/result/scr_001/report", async () => {
  await page.click("[role=radio][aria-label=Hindi]"); await page.waitForTimeout(700); await page.click("[role=radio][aria-label=Marathi]"); await page.waitForTimeout(700);
});
await measure("review: pick grade (keys) + j/k", "/review", async () => {
  await page.keyboard.press("2"); await page.keyboard.press("j"); await page.keyboard.press("k"); await page.keyboard.press("3");
  await page.fill("textarea", "Looks moderate");
});
await measure("landing: lens + what-if + language", "/about", async () => {
  const lens = page.locator(".lens"); const b = await lens.boundingBox();
  for (let i = 0; i < 30; i++) await page.mouse.move(b.x + 40 + i * 8, b.y + 60 + i * 6);
  await page.mouse.move(5, 5);
  await page.locator("#features").scrollIntoViewIfNeeded();
  const s = page.locator("[role=slider][aria-label=HbA1c]"); await s.focus(); for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowLeft");
  await page.click("[role=radio][aria-label=Marathi]");
});
console.log(errs.length ? "PAGE ERRORS: " + errs.join(" | ") : "no page errors");
await browser.close();
