// Part of the frontend QA kit (see README "Checking performance and layout").
// Needs a running app: npm run build && npm start (or npm run dev). BASE_URL defaults to http://localhost:3000.
// Uses your installed Google Chrome (or CHROME_PATH). Output goes to qa-output/ (git-ignored).
import { chromium } from "playwright-core";
const B = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
const errs = []; page.on("pageerror", (e) => errs.push(e.message)); page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
const ok = (c, msg) => console.log(`${c ? "PASS" : "FAIL"}  ${msg}`);
await page.goto(B + "/screen", { waitUntil: "networkidle" });
await page.click("button:has-text('Uncertain')");
await page.waitForSelector("text=Gradable", { timeout: 8000 });
ok(true, "quality gate passed for the 'Uncertain' sample");
await page.click("button:has-text('Sample')");
await page.click("button:has-text('Analyze')");
await page.waitForSelector("text=Analysing the image", { timeout: 4000 }); ok(true, "analysis dialog shown (scan sweep + steps)");
await page.waitForURL(/\/result\/scr_\d+$/, { timeout: 15000 });
const id = page.url().split("/").pop(); ok(true, `navigated to new result ${id}`);
await page.waitForSelector("#defer-title", { timeout: 5000 }); ok(true, "deferred result shows the defer banner");
const img = await page.locator("img[alt='Fundus photograph']").first().evaluate((i) => ({ w: i.naturalWidth, data: i.src.startsWith("data:") }));
ok(img.w > 0 && img.data, `uploaded capture renders from its data URL (natural width ${img.w})`);
await page.click("button:has-text('Compare original')");
await page.waitForSelector("[data-rcs='root'], .__rcs-handle-root, [class*='rcs']", { timeout: 6000 }).then(() => ok(true, "compare slider lazy-loaded")).catch(() => ok(false, "compare slider did not load"));
await page.click("button:has-text('Exit compare')");
await page.goto(B + "/", { waitUntil: "networkidle" });
ok(await page.locator(`text=${id}`).count() > 0, "new screening listed on dashboard");
const thumbs = await page.locator("ul img").evaluateAll((a) => a.slice(0, 9).map((i) => [i.naturalWidth, i.src.startsWith("data:") ? "data" : i.src.includes("/_next/image") ? "optimised" : "raw"]));
ok(thumbs.every(([w]) => w > 0), `thumbnails load (${thumbs.map((t) => t[1]).join(",")})`);
await page.keyboard.press("Control+k");
await page.waitForSelector("[role=combobox]", { timeout: 4000 }); ok(true, "cmd+K palette opens (lazy chunk)");
await page.keyboard.type(id); await page.keyboard.press("Enter");
await page.waitForURL(new RegExp(id), { timeout: 5000 }); ok(true, "palette search + enter navigates to the screening");
await page.goto(B + "/review", { waitUntil: "networkidle" });
await page.keyboard.press("3"); await page.keyboard.press("Control+Enter");
await page.waitForSelector("text=Specialist grade saved", { timeout: 4000 }); ok(true, "review: keyboard grade + save, toast shown");
ok(errs.length === 0, `no console/page errors${errs.length ? ": " + errs.join(" | ") : ""}`);
await browser.close();
