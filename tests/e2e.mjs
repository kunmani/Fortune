// 빌드 결과(dist)를 휴대폰 크기의 Edge에서 처음 사용 → 화면 5개 → 오프라인까지 확인. 먼저 npm run build.
import { mkdirSync, readFileSync } from "node:fs";
import { chromium, devices } from "playwright";
import { preview } from "vite";

const shots = process.argv[2] ?? "test-results";
mkdirSync(shots, { recursive: true });
const server = await preview({ preview: { port: 4319, strictPort: true } });
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "msedge" });
const context = await browser.newContext({ ...devices["Galaxy S9+"], locale: "ko-KR", timezoneId: "Asia/Seoul", reducedMotion: "reduce" });
const page = await context.newPage();
const errors = [];
// 탭 아이콘 요청은 화면을 옮길 때 브라우저가 스스로 취소하기도 한다. 아이콘이 열리는지는 아래에서 따로 확인한다.
page.on("requestfailed", (r) => r.url().endsWith("/icon.svg") && r.failure()?.errorText === "net::ERR_ABORTED" || errors.push(`요청 실패 ${r.url()} ${r.failure()?.errorText}`));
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
  await must("시작하기");
  await page.getByRole("img", { name: "하루빛 로고" }).waitFor();
  await shot("0-landing");
  const iconOk = await page.evaluate(() => new Promise((done) => {
    const image = new Image();
    image.onload = () => done(image.naturalWidth > 0);
    image.onerror = () => done(false);
    image.src = "./icon.svg";
  }));
  if (!iconOk) errors.push("icon.svg를 열 수 없음");
  await page.getByRole("button", { name: "시작하기" }).click();
  await shot("1-first");
  await page.getByLabel("이름 또는 별명").fill("순자");
  await page.getByRole("button", { name: "음력" }).click();
  await page.getByLabel("태어난 해").selectOption("1948");
  await page.getByLabel("월", { exact: true }).selectOption("3");
  await page.getByLabel("일", { exact: true }).selectOption("15");
  await page.getByLabel("태어난 시간").selectOption("8");
  await page.getByRole("button", { name: "저장하기" }).click();
  await page.locator(".sky", { hasText: "순자님" }).waitFor({ timeout: 60000 });
  console.log(`첫 계산까지 ${Date.now() - t}ms`);
  await shot("2-today");
  // 기본은 간단히: 할 일, 일주일, 영역 한 줄
  await must("오늘 하기 좋은 일");
  await must("어제부터 일주일");
  await must("영역별 한 줄");
  if (await page.locator(".card.area").count()) errors.push("간단히 화면에 영역 상세가 보임");
  const total = (await page.locator(".big-score").innerText()).replace(/\D/g, "");
  const inWeek = await page.locator(".weekly .today .points").innerText();
  if (total !== inWeek) errors.push(`오늘 점수(${total})와 일주일의 오늘(${inWeek})이 다름`);
  await page.screenshot({ path: `${shots}/2-today-simple-full.png`, fullPage: true });
  await page.evaluate(() => scrollTo(0, 700));
  await page.locator("#mini.show").waitFor();
  await shot("2-today-scrolled");
  await page.locator("#mini").getByRole("button", { name: "요약" }).click();
  await page.getByRole("button", { name: "자세히 보기" }).click();
  await must("앞으로 30일 좋은 날 3일");
  await page.screenshot({ path: `${shots}/2-today-detail-full.png`, fullPage: true });
  await page.locator(".tile", { hasText: "금전" }).click();
  await page.getByText("점일까요?").click();
  await must("누구나 시작하는 점수");
  await page.getByRole("button", { name: "일기 저장" }).click();
  await must("먼저 골라 주세요");
  await page.getByRole("button", { name: "좋았어요" }).click();
  await page.getByLabel("한 줄 메모").fill("산책했다");
  await page.getByRole("button", { name: "일기 저장" }).click();
  await must("지난 기록 1일");
  await noSideScroll("영역 바로가기");

  await tab("운세");
  await must("점수 흐름");
  await shot("3-reading");
  for (const name of ["주간", "이번 달", "올해", "평생", "내 사주"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await noSideScroll(name);
  }
  await must("용어 풀이");
  await page.getByText("사주의 틀").click();
  await must("태어난 연·월·일·시의 네 기둥");
  await shot("3-saju");

  await tab("좋은 날");
  await must("가족 생신·제사");
  await page.getByRole("button", { name: "손 없는 날" }).click();
  await must("음력 끝자리가");
  await page.getByRole("button", { name: "다음 ▶" }).click();
  await must("2027년 1월");
  await must("계약·큰 결정");
  await page.locator(".day-detail .fact").first().waitFor();
  await page.getByRole("button", { name: "비교에 담기" }).click();
  await page.locator(".cell", { hasText: "7" }).first().click();
  await page.getByRole("button", { name: "비교에 담기" }).click();
  await must("후보 중 가장 좋아요");
  await shot("4-calendar");
  await page.getByText("＋ 날짜 추가").click();
  await page.getByLabel("이름", { exact: true }).fill("아버님 제사");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await must("2027-02-07");
  const [ics] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /휴대폰 달력에 넣기/ }).click()]);
  await ics.saveAs(`${shots}/days.ics`);
  const events = readFileSync(`${shots}/days.ics`, "utf8").split("BEGIN:VEVENT").length - 1;
  if (events !== 10) errors.push(`달력 파일 일정 수 ${events}`);
  await tab("오늘");
  const newYear = page.getByRole("button", { name: /신년 운세 보기/ });
  if (await newYear.count()) {
    await newYear.click();
    await must("달마다 자세히");
  }

  await tab("재미");
  await page.getByRole("button", { name: "타로", exact: true }).click();
  await page.getByRole("button", { name: "카드 뽑기" }).click();
  await must("카드의 말");
  await shot("5-tarot");
  await page.getByRole("button", { name: "건강", exact: true }).click();
  await page.getByRole("button", { name: /세 장/ }).click();
  await page.getByRole("button", { name: "카드 뽑기" }).click();
  await must("미래");
  await page.getByRole("button", { name: "띠·삼재" }).click();
  await must("쥐띠");
  await page.getByRole("button", { name: "신년 리포트", exact: true }).click();
  await must("달마다 자세히");
  await page.getByText(/^1월 ·/).click();
  await noSideScroll("신년 리포트");
  await page.getByRole("button", { name: "궁합", exact: true }).click();
  await must("가족을 한 분 더");

  // 가족 추가 → 궁합, 오늘 화면에서 바꾸기
  await tab("설정");
  await page.getByRole("button", { name: "＋ 가족 추가" }).click();
  await page.getByLabel("이름 또는 별명").fill("영수");
  await page.getByRole("button", { name: "저장하기" }).click();
  await must("영수");
  await tab("재미");
  await page.getByRole("button", { name: "궁합 보기" }).click();
  await must("두 분의 사이");
  await must("주의할 점");
  await shot("8-match");
  await tab("오늘");
  await page.getByRole("button", { name: "순자", exact: true }).click();
  await page.locator(".sky", { hasText: "순자님" }).waitFor({ timeout: 60000 });
  await must("가족 한눈에");
  await must("오늘 안부 보내기");
  const [image] = await Promise.all([
    page.waitForEvent("download"),
    page.evaluate(() => { navigator.canShare = () => false; })
      .then(() => page.getByRole("button", { name: "보내기", exact: true }).click())
      .then(() => page.getByRole("button", { name: "그림으로 보내기" }).click()),
  ]);
  await image.saveAs(`${shots}/card.png`);

  // 새해 덕담 카드
  await tab("재미");
  await page.getByRole("button", { name: "새해 덕담 카드" }).click();
  await page.getByLabel("받는 분", { exact: true }).fill("어머니");
  await page.getByLabel("받는 분의 띠").selectOption("토끼");
  await page.getByRole("button", { name: "가족 화목" }).click();
  await page.waitForFunction(() => document.querySelector("canvas.greeting")?.getAttribute("aria-label")?.includes("토끼띠"));
  await noSideScroll("덕담 카드");
  const [greeting] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "그림으로 보내기" }).click()]);
  await greeting.saveAs(`${shots}/greeting.png`);

  // 백업 → 가져오기, 엉뚱한 파일 거절
  await tab("설정");
  const [backup] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "파일로 저장" }).click()]);
  await backup.saveAs(`${shots}/backup.json`);
  const input = page.locator('input[type="file"]');
  await input.setInputFiles(`${shots}/backup.json`);
  await must("가족 2명, 날짜 1개를 가져왔습니다.");
  await page.locator('input[type="file"]').setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from('{"app":"x"}') });
  await must("백업 파일이 아닙니다");

  await tab("설정");
  await page.getByRole("button", { name: "처음 화면 보기" }).click();
  await page.locator(".landing").getByRole("button", { name: "문자로 보내기" }).waitFor();
  await page.getByRole("button", { name: "시작하기" }).click();
  await page.locator(".sky").waitFor();

  await tab("설정");
  await page.getByRole("button", { name: "아주 크게" }).click();
  await page.getByRole("button", { name: "또렷하게" }).click();
  await shot("6-settings");
  for (const name of ["오늘", "운세", "좋은 날", "재미"]) {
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
  await page.locator(".sky", { hasText: "순자님" }).waitFor({ timeout: 60000 });
  console.log(`오프라인 다시 열기 ${Date.now() - t}ms`);

  await tab("설정");
  await page.getByRole("button", { name: "지우기" }).first().click();
  await page.getByRole("button", { name: "지우기" }).first().click();
  await must("태어난 날을 알려주세요");
} catch (e) {
  errors.push(e.message);
  await page.screenshot({ path: `${shots}/failure.png` });
}
await browser.close();
await new Promise((r) => server.httpServer.close(r));
console.log(errors.length ? `실패:\n${errors.join("\n")}` : "통과");
process.exit(errors.length ? 1 : 0);
