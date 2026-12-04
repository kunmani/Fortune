import { activeProfile, save, state } from "../store";
import { button, card, choices, h, speakButton } from "../ui";
import { profileForm } from "./profile";

export function applyAppearance(): void {
  document.documentElement.dataset.size = state.textSize;
  document.documentElement.dataset.theme = state.theme;
}

export async function renderSettings(): Promise<HTMLElement[]> {
  const root = h("div", {});
  const draw = () => {
    const current = activeProfile();
    root.replaceChildren(
      card("👀 보기 편하게",
        h("p", { class: "label" }, "글자 크기"),
        choices<typeof state.textSize>("글자 크기", [["normal", "보통"], ["large", "크게"], ["xlarge", "아주 크게"]], state.textSize, (v) => {
          state.textSize = v;
          save();
          applyAppearance();
        }),
        h("p", { class: "label" }, "화면 색"),
        choices<typeof state.theme>("화면 색", [["light", "밝게"], ["dark", "어둡게"], ["contrast", "또렷하게"]], state.theme, (v) => {
          state.theme = v;
          save();
          applyAppearance();
        }),
        h("p", { class: "label" }, "읽어 주는 빠르기"),
        choices<number>("읽기 속도", [[0.7, "천천히"], [0.85, "보통"], [1.05, "빠르게"]], state.speechRate, (v) => {
          state.speechRate = v;
          save();
        }),
        speakButton(() => "이 빠르기로 읽어 드립니다.")),
      card("👨‍👩‍👧 가족 정보",
        ...state.profiles.map((p) => h("div", { class: "person" },
          h("strong", {}, p.name),
          h("p", {}, `${p.calendar === "lunar" ? "음력" : "양력"} ${p.year}.${p.month}.${p.day}`),
          h("div", { class: "actions" },
            button(p.id === current?.id ? "✔ 보는 중" : "이 사람 보기", () => {
              state.activeId = p.id;
              save();
              draw();
            }, p.id === current?.id ? "btn" : "btn secondary"),
            button("고치기", () => edit(p.id), "btn secondary"),
            button("지우기", () => {
              if (!confirm(`${p.name}님의 정보를 지울까요?`)) return;
              state.profiles = state.profiles.filter((x) => x.id !== p.id);
              state.activeId = state.profiles[0]?.id ?? null;
              save();
              if (state.profiles.length) draw();
              else dispatchEvent(new Event("profiles-empty"));
            }, "btn secondary")))),
        button("＋ 가족 추가", () => edit(null), "btn big")));
  };
  const edit = (id: string | null) => {
    root.replaceChildren(
      button("◀ 돌아가기", draw, "btn secondary"),
      profileForm(state.profiles.find((p) => p.id === id) ?? null, draw));
    scrollTo(0, 0);
  };
  draw();
  return [root];
}
