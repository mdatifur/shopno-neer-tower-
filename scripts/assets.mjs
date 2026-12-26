import sharp from "sharp";
import fs from "node:fs";
const files = fs.readdirSync("Client Photos").sort();
async function save(image, name) {
  const buffer = await image.webp({ quality: 93 }).toBuffer();
  fs.writeFileSync("public/" + name + ".webp", buffer);
  await sharp(buffer)
    .resize({ width: 600, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile("public/" + name + "-sm.webp");
}
for (const [i, name] of Object.entries({
  2: "typical",
  3: "one",
  4: "parking",
  5: "three",
  6: "two",
  7: "terrace",
  8: "tower",
})) {
  await save(
    sharp("Client Photos/" + files[i]).rotate([3, 8].includes(+i) ? 0 : 270),
    name,
  );
}
await save(sharp("concepts/0.png"), "dusk");
for (const [i, name] of [
  "living",
  "dining",
  "kitchen",
  "primary",
  "guest",
  "bath",
  "balcony",
  "roof",
].entries()) {
  const big = fs.existsSync("concepts/set" + (i >> 2) + ".png");
  const s = sharp(big ? "concepts/set" + (i >> 2) + ".png" : "concepts/1.png");
  const m = await s.metadata(),
    w = Math.floor(m.width / 2),
    h = Math.floor(m.height / (big ? 2 : 4));
  await save(
    s.extract({
      left: (i % 2) * w + 4,
      top: (big ? (i >> 1) % 2 : i >> 1) * h + 4,
      width: w - 8,
      height: h - 8,
    }),
    name,
  );
}
await save(sharp("concepts/third.png"), "third");
