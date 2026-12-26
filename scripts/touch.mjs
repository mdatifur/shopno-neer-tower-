import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const client = await p.context().newCDPSession(p);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(12000);
  const wait = (n) => p.waitForTimeout(n),
    el = (s) => p.locator(s).first();
  async function swipe(y) {
    for (let x = 310; x >= 70; x -= 24) {
      await wait(28);
      await client.send("Input.dispatchTouchEvent", {
        type: x === 310 ? "touchStart" : "touchMove",
        touchPoints: [{ x, y }],
      });
    }
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await wait(800);
  }
  await p.goto(process.env.TEST_URL || "http://127.0.0.1:3100", {
    waitUntil: "networkidle",
  });
  await el(".intro button").tap();
  await el(".loading").waitFor({ state: "hidden" });
  await el('[aria-label="Floor 04"]').tap();
  await el("aside .cta").tap();
  await el(".pin").waitFor();
  await wait(850);
  const before = await el(".pin").boundingBox();
  await swipe(230);
  const after = await el(".pin").boundingBox();
  assert(Math.abs(before.x - after.x) > 10);
  await el('[aria-label="Reset view"]').tap();
  await el(".pin").tap();
  await el("dialog h2").waitFor();
  await swipe(255);
  assert.equal(await el("dialog h2").innerText(), "Dining room");
  await el(".back").tap();
  await wait(650);

  await p.locator("dialog").waitFor({ state: "detached", timeout: 2400 });
  assert.match(await el("aside small").innerText(), /04/);
  await el("#amenities").evaluate((e) =>
    e.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await wait(500);
  await swipe(220);
  assert.equal(await el("#amenities h2").innerText(), "Private verandas");
  await el(".gallery button").tap();
  await el("dialog .light").waitFor();
  await swipe(300);
  assert.equal(await el(".light img").getAttribute("alt"), "Twilight concept");
  await el(".close").tap();
  await el('footer a[href="#home"]').last().tap();
  await el(".menu").tap();
  await el("dialog .mobileExplore").tap();
  await wait(400);
  assert(Math.abs((await el(".stage").boundingBox()).y) < 2);
  assert.deepEqual(errors, []);
  console.log(
    "Touch orbit, pin entry, three swipes, preserved floor and mobile 3D shortcut passed",
  );
} finally {
  await browser.close();
}
