import { call } from "../engine";
import { localDate, save, state, type TarotCard } from "../store";
import { button, card, h, shareButton, speakButton, toast } from "../ui";

function view(root: HTMLElement): void {
  const today = state.tarot?.date === localDate() ? state.tarot : null;
  if (!today) {
    const draw: HTMLButtonElement = button("🔮 오늘의 카드 뽑기", async () => {
      draw.disabled = true;
      try {
        const result = await call<{ cards: TarotCard[] }>("tarot", { count: 1 });
        state.tarot = { date: localDate(), cards: result.cards };
        save();
        view(root);
      } catch (error) {
        draw.disabled = false;
        toast((error as Error).message);
      }
    }, "btn big");
    root.replaceChildren(card("오늘의 타로", h("p", {}, "마음을 편히 하고, 궁금한 일을 하나 떠올려 보세요."), draw));
    return;
  }
  const c = today.cards[0];
  const reversed = c.orientation === "역위치";
  const text = () => `오늘의 타로: ${c.name}.\n${c.summary}\n${c.advice}`;
  root.replaceChildren(
    h("section", { class: "tarot" },
      h("p", { class: `tarot-face${reversed ? " reversed" : ""}`, ariaHidden: "true" }, "🎴"),
      h("h2", {}, c.name),
      h("p", {}, `${reversed ? "거꾸로 나온 카드" : "바로 나온 카드"} · ${c.keyword}`)),
    card("카드의 말", h("p", {}, c.summary), h("p", { class: "advice" }, `👉 ${c.advice}`)),
    h("div", { class: "actions" }, speakButton(text), shareButton(text)),
    h("p", { class: "note" }, "카드는 하루에 한 번 뽑습니다. 재미로 보는 안내이며 건강·투자 결정은 전문가와 상의하세요."));
}

export async function renderTarot(): Promise<HTMLElement[]> {
  const root = h("div", {});
  view(root);
  return [root];
}
