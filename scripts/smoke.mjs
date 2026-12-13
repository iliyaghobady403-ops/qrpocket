// Headless Chromium smoke test in a real mobile viewport (390x844 @2x, touch).
// Usage: npm start (serves on :8080) then  BASE=http://localhost:8080/ npm run smoke
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE || "http://localhost:8080/";
const errors = [];
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" });
const page = await ctx.newPage();
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
page.on("pageerror", (e) => errors.push(String(e)));
const check = (cond, msg) => { if (!cond) throw new Error("Smoke check failed: " + msg); console.log("  ✓ " + msg); };
mkdirSync("docs/screenshots", { recursive: true });

await page.goto(BASE, { waitUntil: "networkidle" });
const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker?.ready; return !!r?.active; });
check(sw, "service worker active (offline ready)");

check((await page.locator(".wcard").count()) >= 5, "demo deck auto-loaded (5 cards)");
check((await page.locator(".wcard svg path").count()) >= 5, "QR codes rendered");
await page.waitForTimeout(400);
await page.screenshot({ path: "docs/screenshots/mobile-hero.png" });
await page.tap("#showBtn");
check(await page.locator("#full[open]").isVisible(), "full-screen QR opens");
await page.screenshot({ path: "docs/screenshots/mobile-fullscreen.png" });
await page.tap("#fullClose");
await page.tap('[data-tab="add"]');
await page.tap('[data-t="telegram"]');
await page.fill("#fTitle", "My Telegram");
await page.fill('[data-k="handle"]', "@qyyur");
check((await page.textContent("#payload")) === "https://t.me/qyyur", "live payload preview updates");
await page.screenshot({ path: "docs/screenshots/mobile-create.png" });
await page.tap("#saveCard");
check((await page.locator(".wcard").count()) >= 6, "new card saved to wallet");
// private card with PIN
await page.tap("#moreBtn");
await page.tap("#lockBtn");
await page.fill("#pinInput", "4321");
await page.tap("#pinOk");
await page.waitForTimeout(1500);
const vault = await page.evaluate(() => localStorage.getItem("qrpocket.vault.v1"));
check(vault && !vault.includes("qyyur") && JSON.parse(vault).alg === "AES-256-GCM", "private card encrypted at rest (AES-256-GCM)");


// desktop preview
const desk = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
desk.on("pageerror", (e) => errors.push(String(e)));
await desk.goto(BASE, { waitUntil: "networkidle" });
await desk.waitForTimeout(600);
await desk.screenshot({ path: "docs/screenshots/desktop.png" });

// offline reload
await ctx.setOffline(true);
await page.reload({ waitUntil: "load" });
check(await page.locator(".tabs").isVisible(), "app reloads with network OFF");
await browser.close();
check(errors.length === 0, "zero console errors" + (errors.length ? ": " + errors.join(" | ") : ""));
console.log("qrpocket smoke test passed");
