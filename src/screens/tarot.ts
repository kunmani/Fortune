import { call } from "../engine";
import { icon, withIcon } from "../icons";
import { localDate, save, state, type TarotCard } from "../store";
import { button, card, choices, h, shareButton, speakButton, toast } from "../ui";
import { advice } from "./today";

const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];
const TOPICS: [string, string][] = [["오늘 하루", "오늘 하루"], ["건강", "건강"], ["금전", "금전"], ["인간관계", "가족·사람"], ["선택·결정", "선택"]];
let count = 1;
let topic = "오늘 하루";

function cardView(c: TarotCard): HTMLElement[] {
  const reversed = c.orientation === "역위치";
  return [
    h("section", { class: "tarot" },
      count > 1 ? h("p", { class: "position" }, c.position) : "",
      h("div", { class: `tarot-card front${reversed ? " reversed" : ""}`, ariaHidden: "true" },
        h("span", {}, ROMAN[c.id] ?? ""), icon("spark")),
      h("h2", {}, c.name),
      h("p", {}, `${reversed ? "거꾸로 나온 카드" : "바로 나온 카드"} · ${c.keyword}`)),
    card("카드의 말", h("p", {}, c.summary), advice(c.advice)),
  ];
}

function view(root: HTMLElement): void {
  if (state.draws.date !== localDate()) state.draws = { date: localDate(), byKey: {} };
  const key = `${count}:${topic}`;
  const cards = state.draws.byKey[key];
  const redraw = () => view(root);
  const pickers = [
    h("p", { class: "label" }, "무엇이 궁금하세요?"),
    choices("타로 주제", TOPICS, topic, (v) => { topic = v; redraw(); }),
    choices<number>("카드 수", [[1, "한 장"], [3, "세 장 (지난·지금·앞날)"]], count, (v) => { count = v; redraw(); }),
  ];
  if (!cards) {
    const draw: HTMLButtonElement = button("카드 뽑기", async () => {
      draw.disabled = true;
      try {
        const result = await call<{ cards: TarotCard[] }>("tarot", { count, question: topic });
        state.draws.byKey[key] = result.cards;
        save();
        redraw();
      } catch (error) {
        draw.disabled = false;
        toast((error as Error).message);
      }
    }, "btn big");
    root.replaceChildren(...pickers, h("section", { class: "tarot" },
      h("div", { class: "tarot-card back" }, icon("spark")),
      h("p", {}, "마음을 편히 하고, 궁금한 일을 떠올려 보세요."),
      withIcon(draw, "spark")));
    return;
  }
  const text = () => [`타로, ${topic}.`, ...cards.map((c) => `${count > 1 ? `${c.position}: ` : ""}${c.name}. ${c.summary} ${c.advice}`)].join("\n");
  root.replaceChildren(...pickers,
    ...cards.flatMap(cardView),
    h("div", { class: "actions" }, speakButton(text), shareButton(text)),
    h("p", { class: "note" }, "같은 주제는 하루에 한 번 뽑습니다. 재미로 보는 안내이며 건강·투자 결정은 전문가와 상의하세요."));
}

export async function renderTarot(): Promise<HTMLElement[]> {
  const root = h("div", {});
  view(root);
  return [root];
}
