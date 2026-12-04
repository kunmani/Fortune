/** 새해 덕담 카드 만들기 — 고르는 대로 아래 그림이 바뀐다. */
import { sendImage } from "../card-image";
import { ANIMALS, drawGreeting, greetingText, WISHES, type Greeting, type Wish } from "../greeting-card";
import { icon, withIcon } from "../icons";
import { share } from "../share";
import { activeProfile } from "../store";
import { button, card, choices, field, h, select, toast } from "../ui";
import { reportYear } from "./newyear";

/** 다른 메뉴에 다녀와도 적던 내용이 남도록 한다. */
let draft: { to: string; animal: string; wish: Wish; from: string | null } = { to: "", animal: "", wish: "health", from: null };

export async function greetingView(): Promise<HTMLElement[]> {
  const current = (): Greeting => ({ ...draft, from: draft.from ?? activeProfile()!.name, year: reportYear() });
  const canvas = h("canvas", { class: "greeting" });
  canvas.setAttribute("role", "img");
  const redraw = async () => {
    canvas.setAttribute("aria-label", greetingText(current()));
    await drawGreeting(canvas, current());
  };
  const to = h("input", { type: "text", maxLength: 12, value: draft.to, placeholder: "예: 어머니 (안 써도 돼요)" });
  to.oninput = () => { draft.to = to.value.trim(); void redraw(); };
  const from = h("input", { type: "text", maxLength: 12, value: current().from });
  from.oninput = () => { draft.from = from.value.trim(); void redraw(); };
  const send = () => canvas.toBlob((blob) => {
    if (blob) void sendImage(blob, "하루빛-새해덕담.png");
    else toast("그림을 만들지 못했습니다.");
  }, "image/png");

  await redraw();
  return [
    card("새해 덕담 카드",
      field("받는 분", to),
      field("받는 분의 띠", select([["", "고르지 않음"], ...ANIMALS.map((a): [string, string] => [a, `${a}띠`])], draft.animal, (v) => { draft.animal = v; void redraw(); })),
      h("p", { class: "label" }, "어떤 마음을 전할까요?"),
      choices<Wish>("덕담", WISHES, draft.wish, (v) => { draft.wish = v; void redraw(); }),
      field("보내는 사람", from)),
    canvas,
    h("div", { class: "actions" },
      withIcon(button("그림으로 보내기", send, "btn big"), "spark"),
      h("button", { type: "button", class: "btn big secondary", onclick: () => void share(greetingText(current())) }, icon("share"), "글로 보내기")),
  ];
}
