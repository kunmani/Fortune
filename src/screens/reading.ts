import { chartFor, type Chart, type Period } from "../chart";
import { activeProfile, localDate, type Profile } from "../store";
import { fact, monthDay } from "../facts";
import { card, choices, h, shareButton, speakButton, stopSpeaking } from "../ui";
import { barChart } from "../graphics";
import { sajuView } from "./saju";
import { advice, areaCards, readingText, scoreHero, whyScore } from "./today";

type Tab = "week" | "month" | "year" | "life" | "saju";
let tab: Tab = "week";

function periodView(title: string, period: Period, extra: HTMLElement[] = []): HTMLElement[] {
  const { score, level } = period.advanced;
  const text = () => readingText(title, `${score}점, ${level}.`, period.areas);
  return [
    scoreHero(title, score, level),
    h("div", { class: "actions" }, speakButton(text), shareButton(text)),
    ...extra,
    whyScore(period.advanced.factors, score),
    ...areaCards(period.areas),
  ];
}

function body(profile: Profile, c: Chart): HTMLElement[] {
  const who = `${profile.name}님`;
  if (tab === "week") {
    const rows = c.week_un.days.map((d) =>
      h("li", {},
        h("strong", {}, `${Number(d.date.slice(8))}일 (${d.weekday})`),
        ` ${d.tone_emoji} ${d.tone_label}`,
        h("p", {}, d.summary)));
    return [card("이번 주", h("ul", { class: "days" }, ...rows))];
  }
  if (tab === "month") return periodView(`${who}의 이번 달`, c.month_un);
  if (tab === "year") {
    const months = (list: number[]) => list.map((m) => `${m}월`).join(", ") || "없음";
    const { year, highlights } = c.year_un;
    return periodView(`${who}의 ${year}년`, c.year_un, [
      card("올해 열두 달",
        barChart(c.year_un.months.map((m) => ({
          label: String(m.month), value: m.score, current: m.month === new Date().getMonth() + 1 && year === new Date().getFullYear(),
          text: `${m.month}월 ${m.score}점 ${m.level}`,
        }))),
        h("p", {}, `힘이 실리는 달: ${months(highlights.best_months)}`),
        h("p", {}, `조심할 달: ${months(highlights.caution_months)}`)),
    ]);
  }
  if (tab === "life") {
    const text = () => readingText(`${who}의 평생 운세`, c.life_un.intro, c.life_un.areas);
    return [
      card("타고난 성향", h("p", {}, c.life_un.intro)),
      h("div", { class: "actions" }, speakButton(text), shareButton(text)),
      ...areaCards(c.life_un.areas),
      card("10년마다 바뀌는 흐름", ...c.life_un.daewoon_story.map((s) =>
        h("details", {},
          h("summary", {}, `${s.age_label}부터`),
          h("p", {}, s.summary),
          advice(s.advice)))),
    ];
  }
  return sajuView(c);
}

/** 맨 위: 이번 달 날마다의 점수와 가장 좋은 날·쉬어 갈 날 */
async function monthFlow(profile: Profile): Promise<HTMLElement> {
  const now = new Date();
  const month = now.getMonth() + 1;
  const days = (await chartFor(profile, now.getFullYear(), month)).month_calendar.days;
  const sorted = [...days].sort((a, b) => b.score - a.score);
  const spark = h("div", { class: "spark" }, ...days.map((d) => {
    const bar = h("i", { class: d.date === localDate() ? "today" : "", title: `${monthDay(d.date)} ${d.score}점` });
    bar.style.height = `${d.score}%`;
    return bar;
  }));
  spark.setAttribute("role", "img");
  spark.setAttribute("aria-label", `${month}월 날마다의 점수 흐름`);
  const [best, rest] = [sorted[0], sorted[sorted.length - 1]];
  return card(`${month}월 점수 흐름`, spark, h("div", { class: "facts" },
    fact("가장 좋은 날", monthDay(best.date), `${best.score}점`),
    fact("쉬어 갈 날", monthDay(rest.date), `${rest.score}점`)));
}

export async function renderReading(): Promise<HTMLElement[]> {
  const profile = activeProfile()!;
  const chart = await chartFor(profile);
  const content = h("div", {});
  const draw = () => content.replaceChildren(...body(profile, chart), h("p", { class: "note" }, chart.disclaimer));
  draw();
  const picker = choices<Tab>("기간", [["week", "주간"], ["month", "이번 달"], ["year", "올해"], ["life", "평생"], ["saju", "내 사주"]], tab, (v) => {
    tab = v;
    stopSpeaking();
    draw();
  });
  return [await monthFlow(profile), picker, content];
}
