import { chromium } from "playwright";
import fs from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
const runs = [];
try {
  for (let i = 0; i < 3; i++) {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await p.addInitScript(() => {
      window.sample = { lcpMs: null, initialShifts: 0 };
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.sample.lcpMs = entry.startTime;
          window.sample.element = entry.element?.tagName;
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          if (!entry.hadRecentInput) window.sample.initialShifts += entry.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await p.goto(process.env.TEST_URL || "http://127.0.0.1:3100", {
      waitUntil: "networkidle",
    });
    await p.waitForTimeout(2400);
    runs.push(
      await p.evaluate(() => ({
        ...window.sample,
        resourceKB: Math.round(
          performance
            .getEntriesByType("resource")
            .reduce((n, r) => n + r.transferSize, 0) / 1000,
        ),
      })),
    );
    await p.close();
  }
  console.log(runs);
  fs.writeFileSync("qa/loads.json", JSON.stringify(runs, null, 2));
} finally {
  await browser.close();
}
