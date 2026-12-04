import { chartFor, shortSummary, type Chart, type Period } from "../chart";
import { activeProfile, type Profile } from "../store";
import { card, choices, h, shareButton, speakButton, stopSpeaking } from "../ui";
import { areaCards, readingText, scoreHero } from "./today";

type Tab = "week" | "month" | "year" | "life" | "saju";
let tab: Tab = "week";

function periodView(title: string, period: Period, extra: HTMLElement[] = []): HTMLElement[] {
  const { score, level } = period.advanced;
  const text = () => readingText(title, `${score}점, ${level}.`, period.areas);
  return [
    scoreHero(title, score, level),
    h("div", { class: "actions" }, speakButton(text), shareButton(text)),
    ...extra,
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
      card("📅 올해의 달",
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
      card("🌱 10년마다 바뀌는 흐름", ...c.life_un.daewoon_story.map((s) =>
        h("details", {},
          h("summary", {}, `${s.age_label}부터`),
          h("p", {}, shortSummary(s.summary)),
          h("p", { class: "advice" }, `👉 ${s.advice}`)))),
    ];
  }
  const pillars = ([["hour", "시"], ["day", "일"], ["month", "월"], ["year", "연"]] as const).map(([key, label]) => {
    const p = c.pillars[key];
    return h("div", { class: "pillar" },
      h("span", {}, `${label}주`),
      h("strong", {}, p ? p.hanja : "—"),
      h("span", {}, p ? p.hangul : "모름"));
  });
  return [
    card("내 사주 네 기둥",
      h("div", { class: "pillars" }, ...pillars),
      h("p", { class: "note" }, `양력 ${c.input.solar.slice(0, 10)} · 음력 ${c.input.lunar}`)),
    card("나는 어떤 사람", h("p", {}, c.readings.ilgan)),
    card("다섯 기운의 균형", ...c.ohaeng_balance.tips.map((t) => h("p", {}, t))),
  ];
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
  return [picker, content];
}
