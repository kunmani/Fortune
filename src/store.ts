/** 모든 정보는 이 휴대폰(localStorage)에만 저장한다. */
import type { Scene } from "./scenes";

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
  /** 옛 시각(자시~해시)으로 골랐는지. 예전 기록에는 없다. */
  sijin?: boolean;
  gender: "남" | "여";
  city: string;
};

export type Anniversary = { id: string; title: string; month: number; day: number; calendar: "solar" | "lunar" };
export type TarotCard = { position: string; id: number; name: string; keyword: string; orientation: string; summary: string; advice: string };

export type Mood = "good" | "soso" | "hard";
export type DiaryEntry = { mood: Mood; memo: string; score: number };
export type Diary = Record<string, Record<string, DiaryEntry>>; // 사람 id → 날짜 → 기록

export type State = {
  profiles: Profile[];
  activeId: string | null;
  anniversaries: Anniversary[];
  textSize: "normal" | "large" | "xlarge";
  speechRate: number;
  /** 배경 화면 */
  scene: Scene;
  /** 오늘 화면: 간단히 / 자세히 */
  view: "simple" | "detail";
  /** 배경 움직임 */
  motion: boolean;
  /** 시작 화면: 마지막으로 지나간 날짜와 보기 여부 */
  startSeen: string;
  showStart: boolean;
  /** 오늘 뽑은 타로: "장수:주제" → 카드 */
  draws: { date: string; byKey: Record<string, TarotCard[]> };
  diary: Diary;
};

const KEY = "fortune.state.v1";
const DEFAULTS: State = {
  profiles: [],
  activeId: null,
  anniversaries: [],
  textSize: "large",
  speechRate: 0.85,
  scene: "mountain",
  view: "simple",
  motion: true,
  startSeen: "",
  showStart: true,
  draws: { date: "", byKey: {} },
  diary: {},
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
