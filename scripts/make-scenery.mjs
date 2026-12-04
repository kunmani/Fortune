// 산과 호수 배경 그림(시간 4 × 날씨 4)을 public/sky에 만든다. 지형을 바꿨을 때만 다시 실행한다: npm run scenery
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

mkdirSync("public/sky", { recursive: true });
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage();
await page.addScriptTag({ path: "scripts/scenery/terrain.js" });
let total = 0;
for (const time of ["morning", "day", "evening", "night"]) {
  for (const weather of ["clear", "cloud", "rain", "snow"]) {
    const data = await page.evaluate(([t, w]) => eval("Terrain").draw(660, 1424, "lake", t, w).toDataURL("image/webp", 0.8), [time, weather]);
    const file = `public/sky/${time}-${weather}.webp`;
    writeFileSync(file, Buffer.from(data.split(",")[1], "base64"));
    total += statSync(file).size;
  }
}
await browser.close();
console.log(`16장 ${Math.round(total / 1024)}KB`);
