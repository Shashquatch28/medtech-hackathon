// Part of the frontend QA kit (see README "Checking performance and layout").
// Needs a running app: npm run build && npm start (or npm run dev). BASE_URL defaults to http://localhost:3000.
// Uses your installed Google Chrome (or CHROME_PATH). Output goes to qa-output/ (git-ignored).
// Visual QA sweep: every route at 4 widths. Flags horizontal overflow, elements wider than the
// viewport, text clipped by its box, tap targets < 24px on touch widths, and console errors.
import { chromium } from "playwright-core";
import fs from "node:fs";
const B = process.env.BASE_URL ?? "http://localhost:3000";
const SP = "qa-output/sweep";
fs.mkdirSync(SP, { recursive: true });
const routes = ["/", "/screen", "/result/scr_001", "/result/scr_002", "/result/scr_001/risk", "/result/scr_001/report", "/review", "/about", "/result/nope"];
const widths = [360, 768, 1024, 1440];
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome" });
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, hasTouch: w < 1024, isMobile: w < 768 });
  for (const r of routes) {
    const page = await ctx.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(e.message));
    page.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 120)));
    await page.goto(B + r, { waitUntil: "networkidle" });
    await page.waitForTimeout(700);
    const res = await page.evaluate((touch) => {
      const vw = document.documentElement.clientWidth;
      const out = { overflow: document.documentElement.scrollWidth - vw, wide: [], clipped: [], small: [] };
      const label = (el) => (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().replace(/\s+/g, " ").slice(0, 40);
      for (const el of document.querySelectorAll("body *")) {
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden" || el.closest("[aria-hidden=true],.sr-only,svg")) continue;
        const b = el.getBoundingClientRect();
        if (b.width === 0 || b.height === 0) continue;
        if (b.right > vw + 1 && cs.position !== "fixed" && !el.closest(".overflow-x-auto,.overflow-hidden,[class*=overflow-hidden],[class*=TransformComponent],.react-transform-wrapper")) out.wide.push(`${el.tagName.toLowerCase()}:${label(el)} (${Math.round(b.right - vw)}px)`);
        if (el.children.length === 0 && el.textContent.trim() && el.scrollWidth > el.clientWidth + 2 && cs.overflow !== "visible" && !cs.textOverflow.includes("ellipsis") && !el.className.toString().includes("truncate")) out.clipped.push(label(el));
        if (touch && el.matches("a,button,[role=radio],[role=slider],input,select,textarea") && (b.width < 24 || b.height < 24) && !el.closest("p,li>span")) out.small.push(`${el.tagName.toLowerCase()}:${label(el)} ${Math.round(b.width)}x${Math.round(b.height)}`);
      }
      out.wide = [...new Set(out.wide)].slice(0, 4); out.clipped = [...new Set(out.clipped)].slice(0, 4); out.small = [...new Set(out.small)].slice(0, 6);
      return out;
    }, w < 1024);
    const flags = [];
    if (res.overflow > 0) flags.push(`H-OVERFLOW ${res.overflow}px`);
    if (res.wide.length) flags.push(`wide: ${res.wide.join(", ")}`);
    if (res.clipped.length) flags.push(`clipped: ${res.clipped.join(" | ")}`);
    if (res.small.length) flags.push(`small targets: ${res.small.join(" | ")}`);
    if (errs.length) flags.push(`errors: ${errs.join(" | ")}`);
    console.log(`${String(w).padStart(4)} ${r.padEnd(24)} ${flags.length ? flags.join("  ;  ") : "OK"}`);
    await page.screenshot({ path: `${SP}/${w}${r.replace(/\//g, "_") || "_"}.png`, fullPage: true });
    await page.close();
  }
  await ctx.close();
}
await browser.close();
