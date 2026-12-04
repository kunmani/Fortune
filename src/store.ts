/** 모든 정보는 이 휴대폰(localStorage)에만 저장한다. */
export type Profile = {
  id: string;
  name: string;
  calendar: "solar" | "lunar";
  leap: boolean;
  year: number;
  month: number;
  day: number;
  /** null이면 태어난 시간 모름 */
  hour: number | null;
  minute: number;
  gender: "남" | "여";
  city: string;
};

export type Anniversary = { id: string; title: string; month: number; day: number; calendar: "solar" | "lunar" };
export type TarotCard = { name: string; keyword: string; orientation: string; summary: string; advice: string };

export type State = {
  profiles: Profile[];
  activeId: string | null;
  anniversaries: Anniversary[];
  textSize: "normal" | "large" | "xlarge";
  theme: "light" | "dark" | "contrast";
  speechRate: number;
  tarot: { date: string; cards: TarotCard[] } | null;
};

const KEY = "fortune.state.v1";
const DEFAULTS: State = {
  profiles: [],
  activeId: null,
  anniversaries: [],
  textSize: "large",
  theme: "light",
  speechRate: 0.85,
  tarot: null,
};

function load(): State {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return { ...DEFAULTS };
  }
}

export const state = load();
export const save = (): void => localStorage.setItem(KEY, JSON.stringify(state));
export const activeProfile = (): Profile | null =>
  state.profiles.find((p) => p.id === state.activeId) ?? state.profiles[0] ?? null;
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export function localDate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
