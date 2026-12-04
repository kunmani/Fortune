// 빌드 결과(dist)를 휴대폰 크기의 Edge에서 처음 사용 → 화면 5개 → 오프라인까지 확인. 먼저 npm run build.
import { mkdirSync } from "node:fs";
import { chromium, devices } from "playwright";
import { preview } from "vite";

const shots = process.argv[2] ?? "test-results";
mkdirSync(shots, { recursive: true });
const server = await preview({ preview: { port: 4319, strictPort: true } });
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "msedge" });
const context = await browser.newContext({ ...devices["Galaxy S9+"], locale: "ko-KR", timezoneId: "Asia/Seoul" });
const page = await context.newPage();
const errors = [];
page.on("requestfailed", (r) => errors.push(`요청 실패 ${r.url()}`));
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("dialog", (d) => d.accept());

const must = async (text) => page.getByText(text).first().waitFor({ timeout: 60000 });
const noSideScroll = async (where) => {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (over > 0) errors.push(`${where}: 가로 넘침 ${over}px`);
};
const shot = async (name) => {
  await noSideScroll(name);
  await page.screenshot({ path: `${shots}/${name}.png` });
};
const tab = (name) => page.locator("#tabs a", { hasText: name }).click();

try {
  let t = Date.now();
  await page.goto(url);
  await shot("1-first");
  await page.getByLabel("이름 또는 별명").fill("순자");
  await page.getByRole("button", { name: "음력" }).click();
  await page.getByLabel("태어난 해").selectOption("1948");
  await page.getByLabel("월", { exact: true }).selectOption("3");
  await page.getByLabel("일", { exact: true }).selectOption("15");
  await page.getByLabel("태어난 시간").selectOption("8");
  await page.getByRole("button", { name: "저장하기" }).click();
  await must("순자님의 오늘");
  console.log(`첫 계산까지 ${Date.now() - t}ms`);
  await shot("2-today");

  await tab("운세");
  for (const name of ["주간", "이번 달", "올해", "평생", "내 사주"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await noSideScroll(name);
  }
  await shot("3-saju");

  await tab("좋은 날");
  await must("가족 생신·제사");
  await page.getByRole("button", { name: "손 없는 날" }).click();
  await must("음력 끝자리가");
  await page.getByRole("button", { name: "다음 ▶" }).click();
  await must("2027년 1월");
  await shot("4-calendar");
  await page.getByText("＋ 날짜 추가").click();
  await page.getByLabel("이름", { exact: true }).fill("아버님 제사");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await must("2027-02-07");

  await tab("타로");
  await page.getByRole("button", { name: "오늘의 카드 뽑기" }).click();
  await must("카드의 말");
  await shot("5-tarot");

  await tab("설정");
  await page.getByRole("button", { name: "아주 크게" }).click();
  await page.getByRole("button", { name: "또렷하게" }).click();
  await shot("6-settings");
  for (const name of ["오늘", "운세", "좋은 날", "타로"]) {
    await tab(name);
    await page.waitForFunction(() => !document.querySelector(".loading"));
    await noSideScroll(`아주 크게 ${name}`);
    if (name === "좋은 날") await shot("7-xlarge-calendar");
  }

  // 360px보다 좁은 휴대폰
  await page.setViewportSize({ width: 320, height: 640 });
  await noSideScroll("320px");

  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  t = Date.now();
  await page.goto(url + "#today");
  await page.reload();
  await must("순자님의 오늘");
  console.log(`오프라인 다시 열기 ${Date.now() - t}ms`);

  await tab("설정");
  await page.getByRole("button", { name: "지우기" }).click();
  await must("태어난 날을 알려주세요");
} catch (e) {
  errors.push(e.message);
  await page.screenshot({ path: `${shots}/failure.png` });
}
await browser.close();
await new Promise((r) => server.httpServer.close(r));
console.log(errors.length ? `실패:\n${errors.join("\n")}` : "통과");
process.exit(errors.length ? 1 : 0);
