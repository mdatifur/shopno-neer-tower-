import { chromium } from "playwright";
import assert from "node:assert/strict";
import sharp from "sharp";
import fs from "node:fs";
fs.mkdirSync("qa", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  p.on("response", (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url());
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.setDefaultTimeout(15000);
  const wait = (t) => p.waitForTimeout(t),
    click = (s) => p.locator(s).first().click(),
    btn = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
  const snap = async (name, t = 500) => {
    await wait(t);
    const data = await p.screenshot({
      path: "qa/" + name + ".jpg",
      quality: 88,
    });
    await sharp(data)
      .resize(540)
      .toFile("qa/" + name + "-check.jpg");
    console.log(name);
  };
  async function go(s, f = 0) {
    await p.evaluate(
      ([s, f]) => {
        const e = document.querySelector(s);
        scrollTo({
          top: e.offsetTop + (e.offsetHeight - innerHeight) * f,
          behavior: "instant",
        });
      },
      [s, f],
    );
  }
  await p.addInitScript(() => {
    window.metrics = { lcp: 0, shifts: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        window.metrics.lcp = entry.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        if (!entry.hadRecentInput) window.metrics.shifts += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await p.goto(process.env.TEST_URL || "http://127.0.0.1:3100", {
    waitUntil: "networkidle",
  });
  await snap("hero", 850);
  console.log("Local initial render", await p.evaluate(() => window.metrics));
  await btn("Explore Residences");
  await snap("tower", 2000);
  assert.equal(await p.locator("canvas").isVisible(), true);
  await btn("Floor 06");
  await go("#explore", 0.252);
  await snap("lift", 1400);
  await btn("View floor plan");
  await snap("plan", 2100);
  await p.emulateMedia({ media: "print" });
  assert(await p.locator(".print img").isVisible());
  await p.emulateMedia({ media: "screen" });
  await go("#explore", 0.55);
  await wait(800);
  await btn("Rotate right");
  await btn("Zoom in");
  await btn("Reset view");
  await btn("1 Drawing room");
  await p.locator("dialog .tour").waitFor();
  await snap("room", 850);
  assert.equal(await p.locator("dialog h2").innerText(), "Drawing room");
  await p.keyboard.press("ArrowRight");
  await snap("dining", 900);
  await btn("Back to floor plan");
  await wait(800);
  await btn("Tower");
  await snap("return", 2200);
  await p.emulateMedia({ reducedMotion: "reduce" });
  for (const section of [
    "story",
    "residences",
    "amenities",
    "gallery",
    "location",
    "contact",
    "footer",
  ]) {
    await go(section === "footer" ? section : "#" + section);
    await snap(section);
    if (section === "residences") {
      await click(".cards article:nth-child(2) button");
      await snap("second", 900);
      assert.equal(await p.locator("aside h2").innerText(), "Unit 02");
    }
    if (section === "amenities") {
      await click("#amenities .pager button:last-child");
      assert.equal(
        await p.locator("#amenities h2").innerText(),
        "Private verandas",
      );
    }
    if (section === "gallery") {
      await click(".gallery button");
      await p.keyboard.press("ArrowRight");
      await btn("Zoom");
      await snap("lightbox");
      await p.keyboard.press("Escape");
    }
    if (section === "contact") {
      for (const [name, value] of Object.entries({
        name: "Preview User",
        phone: "01234567890",
        email: "test@example.org",
        date: "2035-01-01",
      }))
        await p.fill("[name=" + name + "]", value);
      await p.selectOption("[name=time]", "10:00");
      await p.check("[name=consent]");
      await btn("Check demo request");
      await p.getByText(/Demo complete/).waitFor();
      await snap("success");
    }
  }
  for (const width of [1920, 1280, 1024, 768, 430, 390, 375, 320]) {
    await p.setViewportSize({
      width,
      height:
        width === 320 ? 600 : width < 700 ? 844 : width === 768 ? 1024 : 900,
    });
    await go("#home");
    await snap("home-" + width, 200);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "overflow " + width,
    );
    if (width === 390) {
      await btn("Menu");
      await snap("menu");
      await click("dialog nav a:nth-child(2)");
      await wait(200);
      assert.equal(await p.locator("dialog").count(), 0);
    }
    await go("#explore", 0.55);
    await snap("mobile-" + width);
    if (width === 390) {
      await btn("Unit 03");
      await snap("third");
      await btn("Explore interior");
      await snap("mobile-room");
      await p.keyboard.press("Escape");
      await btn("Unit 01");
    }
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await p.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await p.reload({ waitUntil: "networkidle" });
  await go("#explore", 0.55);
  await snap("fallback", 900);
  assert(await p.locator(".viewport img").isVisible());
  console.log(errors);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
