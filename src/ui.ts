/** 화면 조각 — 사용자 입력은 항상 글자(textContent)로만 넣는다. */
import { icon, withIcon, type IconName } from "./icons";
import { share } from "./share";
import { save, state } from "./store";

type Child = Node | string | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> & { class?: string } = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  const { class: cls, ...rest } = props;
  if (cls) node.className = cls;
  Object.assign(node, rest);
  node.append(...children.filter((c): c is Node | string => typeof c === "string" || !!c));
  return node;
}

export const button = (label: string, onclick: () => void, cls = "btn") =>
  h("button", { type: "button", class: cls, onclick }, label);

/** 시작 화면의 작은 버튼 — 동그란 그림 아래에 짧은 글자. name은 화면 낭독기가 읽는 전체 이름. */
export function tile(picture: IconName, label: string, name: string, onclick: () => void, cls = ""): HTMLButtonElement {
  const circle = h("span", { class: "tile-picture" }, icon(picture));
  circle.setAttribute("aria-hidden", "true");
  const b = h("button", { type: "button", class: `mini-tile ${cls}`, onclick }, circle, label);
  b.setAttribute("aria-label", name);
  return b;
}

export const card = (title: string, ...children: Child[]) => h("section", { class: "card" }, h("h2", {}, title), ...children);

/** 여러 개 중 하나 고르기 — 드롭다운보다 누르기 쉽다. */
export function choices<T extends string | number>(
  label: string,
  options: [T, string][],
  value: T,
  onpick: (v: T) => void,
): HTMLElement {
  const group = h("div", { class: "choices" });
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", label);
  const buttons: HTMLButtonElement[] = options.map(([v, text]) => {
    const b: HTMLButtonElement = button(text, () => {
      for (const other of buttons) other.setAttribute("aria-pressed", String(other === b));
      onpick(v);
    }, "choice");
    b.setAttribute("aria-pressed", String(v === value));
    return b;
  });
  group.append(...buttons);
  return group;
}

/** 여러 칸이 한 줄로 붙은 선택 막대 */
export function segmented<T extends string | number>(label: string, options: [T, string][], value: T, onpick: (v: T) => void): HTMLElement {
  const group = choices(label, options, value, onpick);
  group.classList.add("seg");
  return group;
}

/** 위쪽 막대의 「○○님」 — 누르면 다른 가족으로 바꾸거나 가족 관리로 간다. */
export function whoPicker(): HTMLSelectElement | null {
  const current = state.profiles.find((p) => p.id === state.activeId) ?? state.profiles[0];
  if (!current) return null;
  const manage = "+";
  const el = select([...state.profiles.map((p): [string, string] => [p.id, `${p.name}님`]), [manage, "가족 추가·관리"]], current.id, (id) => {
    if (id === manage) {
      el.value = current.id;
      location.hash = "#settings";
      return;
    }
    state.activeId = id;
    save();
    dispatchEvent(new Event("redraw"));
  });
  el.className = "who";
  el.setAttribute("aria-label", "누구의 운세");
  return el;
}

export function select(options: [string, string][], value: string, onchange: (v: string) => void): HTMLSelectElement {
  const el = h("select", {}, ...options.map(([v, text]) => h("option", { value: v }, text)));
  el.value = value;
  el.onchange = () => onchange(el.value);
  return el;
}

export function field(label: string, control: HTMLElement): HTMLLabelElement {
  control.setAttribute("aria-label", label);
  return h("label", { class: "field" }, h("span", {}, label), control);
}

let toastTimer = 0;
export function toast(message: string): void {
  const box = document.getElementById("toast")!;
  box.textContent = message;
  box.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => box.classList.remove("show"), 4000);
}

export const stopSpeaking = (): void => window.speechSynthesis?.cancel();

/** 「읽어 주기」 — 휴대폰의 음성 합성을 쓴다. 다시 누르면 멈춘다. */
export function speakButton(text: () => string): HTMLElement | null {
  if (!("speechSynthesis" in window)) return null;
  return withIcon(button("읽어 주기", () => {
    if (speechSynthesis.speaking) return stopSpeaking();
    // 긴 글은 중간에 끊기는 휴대폰이 있어 문장 단위로 나눠 읽는다.
    for (const sentence of text().split(/(?<=[.!?])\s+|\n+/).filter(Boolean)) {
      const u = new SpeechSynthesisUtterance(sentence);
      u.lang = "ko-KR";
      u.rate = state.speechRate;
      speechSynthesis.speak(u);
    }
  }, "btn secondary"), "speak");
}

export function shareButton(text: () => string): HTMLElement {
  return withIcon(button("가족에게 보내기", () => void share(text()), "btn secondary"), "share");
}
