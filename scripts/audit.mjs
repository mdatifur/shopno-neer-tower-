import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import sharp from "sharp";
import fs from "node:fs";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({
  viewport: { width: 1366, height: 768 },
  hasTouch: true,
  reducedMotion: "reduce",
});
const errors = [],
  access = [];
p.setDefaultTimeout(12000);
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") {
    console.error(m.text());
    errors.push(m.text());
  }
});
const el = (s) => p.locator(s).first(),
  click = (s) => el(s).click();
const wait = (t) => p.waitForTimeout(t);
const go = async (s, t = 0) => {
  await p.evaluate(
    ([s, t]) => {
      const e = document.querySelector(s);
      scrollTo(0, e.offsetTop + t * (e.offsetHeight - innerHeight));
    },
    [s, t],
  );
  await wait(350);
};
async function snap(n) {
  await wait(310);
  const data = await p.screenshot({ path: "qa/" + n + ".jpg", quality: 90 });
  await sharp(data)
    .resize({ width: 490, withoutEnlargement: true })
    .toFile("qa/" + n + "-check.jpg");
  console.log(n);
}
async function axe(name) {
  const issues = await p.evaluate(async () =>
    (
      await window.axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      })
    ).violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.target),
      info: v.nodes[0].failureSummary,
    })),
  );
  console.log(name, issues);
  access.push({ name, issues });
  fs.writeFileSync("qa/accessibility.json", JSON.stringify(access, null, 2));
}
try {
  await p.goto(process.env.TEST_URL || "http://127.0.0.1:3100", {
    waitUntil: "networkidle",
  });
  await p.addScriptTag({
    path: createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  });
  await axe("page");
  for (let i = 0; i < 3; i++) {
    await click("#home .pager button:last-child");
    await snap("slide" + i);
  }
  await go("#explore", 0.06);
  await wait(800);
  for (let i = 1; i <= 9; i++) {
    await click('[aria-label="Floor 0' + i + '"]');
    assert.equal(await el("aside h2").innerText(), "Floor 0" + i);
  }
  await click('[aria-label="Floor 05"]');
  const c = await el("canvas").boundingBox();
  await p.mouse.move(c.x + c.width * 0.54, c.y + c.height * 0.3);
  await p.mouse.move(10, 10);
  assert.equal(await el("aside h2").innerText(), "Floor 05");
  await p.touchscreen.tap(c.x + c.width * 0.53, c.y + c.height * 0.65);
  const selected = await el("aside h2").innerText();
  console.log("Picked floor", selected);
  assert.notEqual(selected, "Floor 05");
  for (const t of [0.21, 0.29, 0.34, 0.39, 0.55, 0.8, 0.94, 0.55]) {
    await go("#explore", t);
    await snap("phase" + Math.round(t * 100));
  }
  await axe("plan");
  await click('[aria-label="Top view"]');
  await snap("overhead");
  await click('[aria-label="Reset view"]');
  await click("aside .cta");
  for (let i = 0; i < 8; i++) {
    await el("dialog h2").waitFor();
    await snap("tour" + i);
    assert(
      await el(".pan .current img").evaluate((img) => img.naturalWidth > 0),
    );
    await p.keyboard.press("ArrowRight");
  }
  await axe("interior");
  await p.keyboard.press("Escape");
  await go("#residences");
  await click("#residences .tabs button:nth-child(2)");
  await click("summary");
  await snap("filtered");
  await go("#amenities");
  for (let i = 1; i < 4; i++) {
    await click("#amenities .pager button:last-child");
    await snap("amenity" + i);
  }
  await go("#gallery");
  await click("#gallery .tabs button:last-child");
  await snap("drawings");
  await click(".gallery button");
  await axe("lightbox");
  await p.keyboard.press("Escape");
  await go("#contact");
  await click("form .tabs button:last-child");
  await p.fill("[name=name]", "Audit sample");
  await p.fill("[name=email]", "demo@example.org");
  await p.fill("[name=phone]", "01234567890");
  await p.check("[name=consent]");
  await click("form .cta");
  await p.getByText(/Demo complete/).waitFor();
  for (const name of ["Privacy", "Terms", "Visualizations"]) {
    await p.getByRole("button", { name, exact: true }).click();
    await el("dialog").waitFor();
    await p.keyboard.press("Escape");
  }
  for (const [width, height] of [
    [844, 390],
    [390, 844],
    [320, 568],
  ]) {
    await p.setViewportSize({ width, height });
    for (const id of [
      "home",
      "explore",
      "residences",
      "amenities",
      "gallery",
      "location",
      "contact",
      "footer",
    ]) {
      await go(id === "footer" ? id : "#" + id, id === "explore" ? 0.55 : 0);
      await snap(id + width);
      if (id === "explore") {
        const layout = await p.evaluate(() => {
          const pins = [...document.querySelectorAll(".pin")].map((e) =>
            e.getBoundingClientRect(),
          );
          return {
            clipped:
              document.querySelector("aside").scrollHeight >
              document.querySelector("aside").clientHeight + 2,
            gap: Math.min(
              ...pins.flatMap((a, i) =>
                pins.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y)),
              ),
            ),
          };
        });
        console.log("Panel and pins", width, layout);
        assert(!layout.clipped);
        assert(layout.gap >= 24);
      }
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        id + " overflow " + width,
      );
    }
    if (width === 390) {
      await go("#explore", 0.55);
      await axe("mobile plan");
      await go("#home");
      await el(".menu").tap();
      await axe("mobile menu");
      await p.keyboard.press("Escape");
    }
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(
    access.flatMap((v) => v.issues),
    [],
  );
} finally {
  await browser.close();
}
