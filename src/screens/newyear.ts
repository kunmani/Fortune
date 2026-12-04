/** 신년 운세 리포트 — 총평, 상·하반기, 영역별, 열두 달 상세. */
import { chartFor } from "../chart";
import { barChart } from "../graphics";
import { activeProfile } from "../store";
import { homeReading, softLevel } from "../text";
import { card, h, shareButton, speakButton } from "../ui";
import { advice, areaCards, scoreHero } from "./today";

/** 가을부터는 다음 해를, 그 전에는 올해를 보여준다. */
export const reportYear = (today = new Date()): number => today.getFullYear() + (today.getMonth() >= 9 ? 1 : 0);

export async function newYearView(): Promise<HTMLElement[]> {
  const profile = activeProfile()!;
  const year = reportYear();
  const chart = await chartFor(profile, year, 1);
  const y = chart.year_un;
  const months = y.months.map((m) => ({ ...m, reading: homeReading("overall", m.stem_shipsin.hangul, m.score, year + m.month) }));
  const list = (picked: number[]) => picked.map((m) => `${m}월`).join(", ") || "없음";
  const overall = y.areas.find((a) => a.key === "overall")!;
  const half = (from: number) => Math.round(months.slice(from, from + 6).reduce((sum, m) => sum + m.score, 0) / 6);
  const text = () => [
    `${profile.name}님의 ${year}년: ${y.advanced.score}점, ${y.advanced.level}.`,
    `${overall.summary} ${overall.advice}`,
    `힘이 실리는 달: ${list(y.highlights.best_months)}`,
    `천천히 갈 달: ${list(y.highlights.caution_months)}`,
    ...months.map((m) => `${m.month}월, ${m.level}. ${m.reading.advice}`),
  ].join("\n");

  return [
    scoreHero(`${profile.name}님의 ${year}년`, y.advanced.score, y.advanced.level),
    h("div", { class: "actions" }, speakButton(text), shareButton(text)),
    card("올해의 총평", h("p", { class: "lead" }, overall.summary), advice(overall.advice),
      h("p", { class: "careful" }, h("b", {}, "조심 "), overall.caution)),
    card("상반기와 하반기",
      h("p", {}, h("b", {}, "1~6월: "), `${half(0)}점 · ${softLevel(half(0))}`),
      h("p", {}, h("b", {}, "7~12월: "), `${half(6)}점 · ${softLevel(half(6))}`)),
    card("열두 달 한눈에",
      barChart(months.map((m) => ({ label: String(m.month), value: m.score, current: false, text: `${m.month}월 ${m.score}점 ${m.level}`, detail: [m.reading.summary, m.reading.advice] }))),
      h("p", {}, h("b", {}, "힘이 실리는 달: "), list(y.highlights.best_months)),
      h("p", {}, h("b", {}, "천천히 갈 달: "), list(y.highlights.caution_months))),
    card("달마다 자세히", ...months.map((m) =>
      h("details", {},
        h("summary", {}, `${m.month}월 · ${m.level} (${m.score}점)`),
        h("p", {}, m.reading.summary),
        advice(m.reading.advice),
        h("p", { class: "careful" }, h("b", {}, "조심 "), m.reading.caution)))),
    ...areaCards(y.areas),
    h("p", { class: "note" }, `${chart.disclaimer} 해는 입춘, 달은 절기를 기준으로 봅니다.`),
  ];
}
