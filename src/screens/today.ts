import { AREA_ICON, chartFor, homeAreas, shortSummary, type Area } from "../chart";
import { activeProfile } from "../store";
import { card, h, shareButton, speakButton } from "../ui";

export function scoreHero(title: string, score: number, level: string): HTMLElement {
  const grade = score >= 70 ? "good" : score >= 50 ? "neutral" : "caution";
  const face = grade === "good" ? "😊" : grade === "neutral" ? "🙂" : "🤔";
  return h("section", { class: `hero ${grade}` },
    h("p", {}, title),
    h("p", { class: "hero-face", ariaHidden: "true" }, face),
    h("p", { class: "hero-level" }, level),
    h("p", {}, `${score}점`));
}

export const areaCards = (areas: Area[]): HTMLElement[] =>
  homeAreas(areas).map((a) =>
    card(`${AREA_ICON[a.key]} ${a.label}`,
      h("p", {}, shortSummary(a.summary)),
      h("p", { class: "advice" }, `👉 ${a.advice}`)));

export const readingText = (title: string, head: string, areas: Area[]): string =>
  [title, head, ...homeAreas(areas).map((a) => `${a.label}. ${shortSummary(a.summary)} ${a.advice}`)].join("\n");

export async function renderToday(): Promise<HTMLElement[]> {
  const profile = activeProfile()!;
  const chart = await chartFor(profile);
  const t = chart.today_un;
  const dateText = new Date(`${t.date}T12:00:00`).toLocaleDateString("ko-KR", { month: "long", day: "numeric", weekday: "long" });
  const overall = t.areas.find((a) => a.key === "overall")!;
  const text = () => readingText(
    `${profile.name}님의 ${dateText} 운세`,
    `${t.advanced.score}점, ${t.advanced.level}. ${shortSummary(overall.summary)} ${overall.advice}`,
    t.areas);
  return [
    h("p", { class: "date" }, dateText),
    scoreHero(`${profile.name}님의 오늘`, t.advanced.score, t.advanced.level),
    card("⭐ 오늘의 한마디",
      h("p", {}, shortSummary(overall.summary)),
      h("p", { class: "advice" }, `👉 ${overall.advice}`)),
    h("div", { class: "actions" }, speakButton(text), shareButton(text)),
    ...areaCards(t.areas),
    h("p", { class: "note" }, chart.disclaimer),
  ];
}
