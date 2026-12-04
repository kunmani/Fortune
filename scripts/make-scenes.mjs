// 「바다와 등대」「신비한 밤하늘」의 땅과 물(각 시간 4 × 날씨 4)을 public/sky에 만든다. 하늘은 투명. npm run scenery
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

mkdirSync("public/sky", { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage();
await page.addScriptTag({ path: "scripts/scenery/terrain.js" });
let total = 0;
let lamp;
for (const [name, kind] of [["sea", "coast"], ["mystic", "aurora"]])
  for (const time of ["morning", "day", "evening", "night"])
    for (const weather of ["clear", "cloud", "rain", "snow"]) {
      const { data, at } = await page.evaluate(([k, t, w]) => {
        const T = eval("Terrain"), canvas = T.draw(660, 1424, k, t, w);
        const at = k === "coast" ? T.lighthouse(canvas, t, w) : null;
        return { data: canvas.toDataURL("image/webp", 0.82), at };
      }, [kind, time, weather]);
      lamp ??= at;
      const file = `public/sky/${name}-${time}-${weather}.webp`;
      writeFileSync(file, Buffer.from(data.split(",")[1], "base64"));
      total += statSync(file).size;
    }
await browser.close();
console.log(`32장 ${Math.round(total / 1024)}KB, 등대 불빛 ${JSON.stringify(lamp)}`);
