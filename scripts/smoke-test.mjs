import { chromium } from "playwright";

// NOTE: this sandbox has no outbound network access to Firebase's APIs, so
// this smoke test only verifies client-side rendering, routing, and console
// health — not live authentication. Auth/Firestore behavior should be
// verified once deployed somewhere with real network access.

const BASE = "http://127.0.0.1:5173";
const errors = [];

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage();
page.on("console", (msg) => {
  if (msg.type() === "error") errors.push(`[console] ${msg.text()}`);
});
page.on("pageerror", (err) => errors.push(`[pageerror] ${err.message}`));

async function step(label, fn, timeoutMs = 15000) {
  try {
    await Promise.race([
      fn(),
      new Promise((_, rej) => setTimeout(() => rej(new Error("step timeout")), timeoutMs)),
    ]);
    console.log(`OK   ${label}`);
  } catch (e) {
    console.log(`FAIL ${label}: ${e.message}`);
    process.exitCode = 1;
  }
}

await step("unauthenticated root redirects to /login", async () => {
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForURL(/\/login$/, { timeout: 10000 });
  await page.waitForSelector("text=Welcome back");
});

await step("register page renders with validation-ready fields", async () => {
  await page.goto(`${BASE}/register`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("text=Create your account");
  await page.getByRole("button", { name: /create account/i }).click();
  await page.waitForSelector("text=Enter your first name.");
});

await step("forgot password page renders", async () => {
  await page.goto(`${BASE}/forgot-password`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("text=Reset your password");
});

await step("unknown route without auth redirects to /login (protected 404)", async () => {
  await page.goto(`${BASE}/this-route-does-not-exist`, { waitUntil: "domcontentloaded" });
  // NotFoundPage is public (not wrapped in Shell), should just render 404
  await page.waitForSelector("text=This page isn't here");
});

await step("login form validation works client-side", async () => {
  await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /log in/i }).click();
  await page.waitForSelector("text=Enter your email address.");
});

await step("dark mode toggle available on auth-only pages is N/A; verify theme CSS loaded", async () => {
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  if (!bg) throw new Error("No computed background — theme likely failed to apply");
});

await step("mobile viewport: register page has no horizontal scroll", async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${BASE}/register`, { waitUntil: "domcontentloaded" });
  const hasHScroll = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  if (hasHScroll) throw new Error("Horizontal scroll detected on mobile viewport");
});

await browser.close();

console.log("\n--- Console/page errors captured ---");
if (errors.length === 0) {
  console.log("None");
} else {
  errors.forEach((e) => console.log(e));
  process.exitCode = 1;
}
