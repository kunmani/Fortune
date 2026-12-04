import { chartFor, homeAreas, type Area, type DayRow, type Factor } from "../chart";
import { backdrop, mini } from "../backdrop";
import { diaryCard } from "../diary";
import { band, fact, monthDay, purposeFacts } from "../facts";
import { WEATHER_NAME, weatherOf } from "../scenery";
import { daytime, GREETING } from "../sky";
import { scoreRing } from "../graphics";
import { icon, withIcon, type IconName } from "../icons";
import { sendCard } from "../card-image";
import { call } from "../engine";
import { kakaoShare } from "../kakao";
import { share } from "../share";
import { activeProfile, localDate, save, state, type Profile } from "../store";
import { bandOf, FACTOR_NAMES, factorText, softLevel } from "../text";
import { openNewYear } from "./fun";
import { reportYear } from "./newyear";
import { button, card, choices, h, speakButton } from "../ui";

/** 이름 뒤에 받침에 맞는 조사: 영순이가 / 순자가 */
const subject = (name: string): string => {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${name}님이`;
  return code % 28 ? `${name}이가` : `${name}가`;
};

/** 10월부터 이듬해 2월까지만 보여주는 신년 운세 바로가기 */
function newYearLink(): HTMLElement | null {
  const month = new Date().getMonth();
  if (month >= 2 && month < 9) return null;
  return button(`${reportYear()}년 신년 운세 보기  ›`, openNewYear, "btn big newyear-link");
}

const gradeOf = (score: number) => (({ good: "good", mid: "neutral", care: "caution" } as const)[bandOf(score)]);

export function scoreHero(title: string, score: number, level: string): HTMLElement {
  return h("section", { class: `hero ${gradeOf(score)}` },
    h("p", { class: "hero-title" }, title),
    scoreRing(score),
    h("p", { class: "hero-level" }, level));
}

export const advice = (text: string): HTMLElement => h("p", { class: "advice" }, icon("tip"), h("span", {}, text));

/** 흐름 → 하면 좋은 것 → 조심할 것 */
export const readingParts = (a: Area): HTMLElement[] => [
  h("p", {}, a.summary),
  advice(a.advice),
  ...(a.caution ? [h("p", { class: "careful" }, h("b", {}, "조심 "), a.caution)] : []),
];

const scrollToCard = (selector: string) => document.querySelector(selector)?.scrollIntoView({ block: "center" });

/** 다섯 영역을 한눈에 — 누르면 아래 설명으로 내려간다. */
function glance(areas: Area[], scores: { key: string; score: number }[]): HTMLElement {
  const tiles = homeAreas(areas).map((a) => {
    const score = scores.find((s) => s.key === a.key)?.score ?? 0;
    const tile = button("", () => scrollToCard(state.view === "detail" ? `.card.area-${a.key}` : ".card.brief"), `tile area-${a.key} ${band(score)}`);
    const ring = h("span", { class: "tile-ring" }, h("b", {}, String(score)));
    ring.style.setProperty("--v", String(score));
    tile.append(ring, h("strong", {}, a.label), h("small", {}, softLevel(score)));
    return tile;
  });
  const legend = h("div", { class: "legend" }, ...([[80, "80↑ 아주 좋음"], [70, "70↑ 좋음"], [54, "54↑ 편안함"], [43, "43↑ 차분히"], [0, "쉬어가기"]] as const)
    .map(([score, text]) => h("span", { class: band(score) }, text)));
  return h("nav", { class: "five", ariaLabel: "영역별 한눈에 보기" }, ...tiles, legend);
}

/** 「왜 이 점수일까」 — 더하고 뺀 항목을 그대로 보여준다. */
export function whyScore(factors: Factor[], score: number): HTMLElement {
  return h("details", { class: "card why" },
    h("summary", {}, `왜 ${score}점일까요?`),
    h("ul", { class: "days" }, ...factors.filter((f) => f.impact !== 0).map((f) =>
      h("li", {},
        h("strong", {}, FACTOR_NAMES[f.label] ?? f.label),
        h("span", { class: "dday" }, f.label === "기본 점수" ? `${f.impact}` : `${f.impact > 0 ? "+" : ""}${f.impact}`),
        h("p", {}, factorText(f.label, f.impact))))),
    h("p", { class: "note" }, "점수는 전통 규칙을 단순하게 옮긴 참고값입니다."));
}

export const areaCards = (areas: Area[]): HTMLElement[] =>
  homeAreas(areas).map((a) =>
    h("section", { class: `card area area-${a.key}` },
      h("h2", {}, h("span", { class: "badge" }, icon(a.key as IconName)), a.label),
      ...readingParts(a)));

export const readingText = (title: string, head: string, areas: Area[]): string =>
  [title, head, ...homeAreas(areas).map((a) => `${a.label}. ${a.summary} ${a.advice}${a.caution ? ` 조심할 것은 ${a.caution}.` : ""}`)].join("\n");

type Season = { kind: string; name: string; date: string; dday: number };

/** 가족이 둘 이상이면 오늘 화면에서 바로 바꾼다. */
function familyPicker(): HTMLElement | null {
  if (state.profiles.length < 2) return null;
  return choices("누구의 운세", state.profiles.map((p): [string, string] => [p.id, p.name]), activeProfile()!.id, (id) => {
    state.activeId = id;
    save();
    dispatchEvent(new Event("redraw"));
  });
}

type Lunar = { date: string; lunar_month: number; lunar_day: number; sonless: boolean };
const SKY_ICON = { clear: "☀️", cloud: "⛅", rain: "🌧️" };
const skyIcon = (score: number) => SKY_ICON[score >= 70 ? "clear" : score >= 54 ? "cloud" : "rain"];

/** 오늘 앞뒤의 날들: 이번 달과 다음 달 (1일에는 어제를 위해 지난달도). */
async function around(profile: Profile, today: string): Promise<{ days: DayRow[]; moons: Lunar[]; i: number }> {
  const [year, month, day] = today.split("-").map(Number);
  const months = await Promise.all((day === 1 ? [-1, 0, 1] : [0, 1]).map(async (step) => {
    const d = new Date(year, month - 1 + step, 1);
    const [y, m] = [d.getFullYear(), d.getMonth() + 1];
    const [chart, moons] = await Promise.all([chartFor(profile, y, m), call<Lunar[]>("month", { year: y, month: m })]);
    return { days: chart.month_calendar.days, moons };
  }));
  const days = months.flatMap((x) => x.days);
  return { days, moons: months.flatMap((x) => x.moons), i: days.findIndex((d) => d.date === today) };
}

/** 어제·오늘·내일을 담은 일주일 */
function weekCard(days: DayRow[], i: number): HTMLElement {
  const first = Math.max(0, i - 1);
  const rows = days.slice(first, first + 7).map((d, n) => {
    const k = first + n;
    const meter = h("span", { class: "meter" }, h("i", {}));
    (meter.firstChild as HTMLElement).style.width = `${d.score}%`;
    const label = k === i - 1 ? "어제" : k === i ? "오늘" : k === i + 1 ? "내일" : d.weekday;
    return h("li", { class: `${band(d.score)}${k === i ? " today" : ""}` },
      h("span", {}, label), h("span", {}, skyIcon(d.score)), meter, h("span", { class: "points" }, String(d.score)));
  });
  return card("어제부터 일주일", h("ul", { class: "weekly" }, ...rows),
    h("p", {}, days[i + 1].score > days[i].score ? "내일은 오늘보다 흐름이 더 좋아요." : "중요한 일은 오늘 챙겨 두는 것이 좋아요."));
}

/** 간단히: 영역은 한 줄씩 */
const briefCard = (areas: Area[], scores: { key: string; score: number }[]): HTMLElement => {
  const section = card("영역별 한 줄", h("ul", { class: "short" }, ...homeAreas(areas).map((a) => {
    const score = scores.find((s) => s.key === a.key)?.score ?? 0;
    return h("li", { class: band(score) }, h("b", {}, a.label), h("span", { class: "points" }, String(score)), h("span", {}, a.advice));
  })));
  section.classList.add("brief");
  return section;
};

/** 자세히에서만: 오늘의 달력, 앞으로의 좋은 날, 가족 */
async function extraCards(days: DayRow[], moons: Lunar[], i: number, me: Profile): Promise<HTMLElement[]> {
  const sonless = moons.slice(i + 1).find((m) => m.sonless);
  const nextGood = days.slice(i + 1).find((d) => d.score >= 70);
  const calendar = card("오늘의 달력", h("div", { class: "facts three" },
    fact("음력", `${moons[i].lunar_month}월 ${moons[i].lunar_day}일`),
    fact("다음 손 없는 날", sonless ? monthDay(sonless.date) : "-"),
    fact("다음 좋은 날", nextGood ? monthDay(nextGood.date) : "-")));
  const best = days.slice(i, i + 31).sort((a, b) => b.score - a.score).slice(0, 3).sort((a, b) => a.date.localeCompare(b.date));
  const picks = card("앞으로 30일 좋은 날 3일", h("div", { class: "facts three" },
    ...best.map((d) => fact(`${d.weekday}요일`, monthDay(d.date), `${d.score}점`))));
  if (state.profiles.length < 2) return [calendar, picks];
  const family = await Promise.all(state.profiles.map(async (p) => ({ p, score: (await chartFor(p)).today_un.advanced.score })));
  const together = card("가족 한눈에", h("div", { class: "facts three" }, ...family.map(({ p, score }) => {
    const box = fact(`${p.name} ${skyIcon(score)}`, `${score}점`, "", p.id === me.id);
    box.classList.add(band(score));
    box.append(h("em", {}, softLevel(score)));
    return box;
  })));
  return [calendar, picks, together];
}

/** 위쪽에 붙는 이름·점수와 구역 바로가기 */
function jumps(name: string, score: number, targets: [string, HTMLElement][]): void {
  for (const [label, el] of targets) el.dataset.jump = label;
  const nav = h("nav", {}, ...targets.map(([label, el]) =>
    button(label, () => el.scrollIntoView({ behavior: "smooth" }), "jump")));
  nav.style.setProperty("--count", String(targets.length));
  mini.replaceChildren(h("div", {}, h("span", {}, `${name}님`), h("span", {}, `${score}점 · ${softLevel(score)}`)), nav);
}

export async function renderToday(): Promise<HTMLElement[]> {
  const profile = activeProfile()!;
  const [chart, seasons, near] = await Promise.all([
    chartFor(profile),
    call<Season[]>("seasons", { today: localDate() }),
    around(profile, localDate()),
  ]);
  const { days, moons, i } = near;
  const full = state.view === "detail";
  const extras = full ? await extraCards(days, moons, i, profile) : [];
  const t = chart.today_un;
  const dateText = new Date(`${t.date}T12:00:00`).toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long" });
  const overall = t.areas.find((a) => a.key === "overall")!;
  const text = () => readingText(
    `${profile.name}님의 ${dateText} 운세`,
    `${t.advanced.score}점, ${t.advanced.level}. ${overall.summary} ${overall.advice}`,
    t.areas);
  const picture = () => void sendCard({
    title: `${profile.name}님의 오늘`, date: dateText, score: t.advanced.score, level: t.advanced.level,
    line: overall.summary, advice: overall.advice,
  });
  const hello = () => void share(`${subject(profile.name)} 오늘도 잘 지내고 있어요. 😊\n${dateText} 오늘의 운세: ${t.advanced.level}`);
  const weather = weatherOf(t.advanced.score);
  backdrop(weather);
  const big = state.textSize === "xlarge";
  const five = glance(t.areas, t.advanced.areas);
  const head = h("section", { class: "sky" },
    h("div", { class: "sky-top" }, h("p", { class: "brand" }, "하루빛"), h("p", { class: "who" }, `${profile.name}님`)),
    h("p", { class: "hello" }, `${GREETING[daytime()]}, ${profile.name}님`),
    h("p", { class: "date" }, dateText),
    h("p", { class: "big-score" }, String(Math.round(t.advanced.score)), h("small", {}, "점")),
    h("p", { class: "level" }, t.advanced.level),
    h("p", { class: "sky-note" }, `오늘의 운세 하늘 · ${WEATHER_NAME[weather]}`),
    h("div", { class: "sky-space" }),
    // 아주 큰 글자에서는 다섯 영역을 아래에 큰 목록으로 보여준다.
    big ? null : five,
    h("div", { class: "glass quote" }, h("h2", {}, "오늘의 한마디"), h("p", {}, overall.summary)));
  const good = card("오늘 하기 좋은 일", purposeFacts(days[i],
    fact("이사·집수리", moons[i].sonless ? "◎ 손 없는 날" : "△ 손 있는 날", "", moons[i].sonless)));
  const read = h("div", { class: "actions" }, speakButton(text));
  // 보내는 방법은 「보내기」를 눌렀을 때만 펼친다.
  const ways = h("div", { class: "card send-ways", hidden: true },
    kakaoShare(() => ({
      title: `${profile.name}님의 오늘: ${t.advanced.level}`,
      description: `${dateText} · ${t.advanced.score}점. ${overall.advice}`,
    })),
    withIcon(button("글로 보내기", () => void share(text()), "btn big secondary"), "share"),
    withIcon(button("그림으로 보내기", picture, "btn big secondary"), "spark"));
  const send: HTMLButtonElement = withIcon(button("보내기", () => {
    ways.hidden = !ways.hidden;
    send.setAttribute("aria-expanded", String(!ways.hidden));
    if (!ways.hidden) ways.scrollIntoView({ block: "nearest" });
  }, "btn secondary"), "share");
  send.setAttribute("aria-expanded", "false");
  const buttons = h("div", { class: "actions" }, big ? null : speakButton(text), send);
  const week = weekCard(days, i);
  const areas = full ? areaCards(t.areas) : [];
  const brief = full ? null : briefCard(t.areas, t.advanced.areas);
  const diary = full ? diaryCard(profile, t.advanced.score) : null;
  const more = h("div", { class: "actions" }, button(full ? "간단히 보기" : "자세히 보기", () => {
    state.view = full ? "simple" : "detail";
    save();
    dispatchEvent(new Event("redraw"));
  }, "btn big"));
  // 그사이 다른 사람으로 바꿨다면 위쪽 바로가기를 덮어쓰지 않는다.
  if (activeProfile()?.id === profile.id) jumps(profile.name, t.advanced.score, [
    ["요약", head], ["할 일", good], ["이번 주", week], ["영역", brief ?? areas[0]],
    ...(diary ? [["기록", diary] as [string, HTMLElement]] : []),
  ]);
  const detail = full ? [
    ...extras,
    ...areas,
    whyScore(t.advanced.factors, t.advanced.score),
    diary,
    card("다가오는 절기·명절", h("ul", { class: "days" }, ...seasons.map((s) =>
      h("li", {}, h("strong", {}, `${s.kind} · ${s.name}`), h("span", { class: "dday" }, s.dday === 0 ? "오늘" : `${s.dday}일 남음`), h("p", {}, s.date))))),
    card("하루 안부", h("p", {}, "잘 지내고 있다고 가족에게 알려 보세요."), withIcon(button("오늘 안부 보내기", hello, "btn big"), "love")),
  ] : [];
  return [
    head,
    familyPicker(),
    newYearLink(),
    // 아주 큰 글자에서는 읽어 주기 버튼을 위에 둔다.
    big ? read : null,
    big ? five : null,
    good,
    card("오늘 하면 좋은 것", advice(overall.advice), h("p", { class: "careful" }, h("b", {}, "조심 "), overall.caution)),
    buttons,
    ways,
    week,
    brief,
    ...detail,
    more,
    h("p", { class: "note" }, chart.disclaimer),
  ].filter((node): node is HTMLElement => !!node);
}
