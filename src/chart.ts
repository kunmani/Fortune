import { call } from "./engine";
import { localDate, type Profile } from "./store";

export type Area = { key: string; label: string; summary: string; advice: string };
export type Period = { areas: Area[]; advanced: { score: number; level: string } };
type Rating = { grade: string; tone_label: string; tone_emoji: string; score: number };
export type DayRow = Rating & { date: string; weekday: string; summary: string; purposes: Record<string, Rating> };
export type Chart = {
  disclaimer: string;
  input: { solar: string; lunar: string };
  pillars: Record<"year" | "month" | "day" | "hour", { hangul: string; hanja: string } | null>;
  today_un: Period & { date: string };
  week_un: { days: DayRow[] };
  month_un: Period;
  year_un: Period & { year: number; highlights: { best_months: number[]; caution_months: number[] } };
  life_un: { intro: string; areas: Area[]; daewoon_story: { age_label: string; summary: string; advice: string }[] };
  month_calendar: { days: DayRow[] };
  readings: { ilgan: string };
  ohaeng_balance: { tips: string[] };
};

const cache = new Map<string, Promise<Chart>>();

export function chartFor(p: Profile, targetYear?: number, targetMonth?: number): Promise<Chart> {
  const request = {
    year: p.year, month: p.month, day: p.day, hour: p.hour, minute: p.minute,
    gender: p.gender, city: p.city, calendar: p.calendar, lunar_leap: p.leap,
    target_year: targetYear ?? null, target_month: targetMonth ?? null,
  };
  const key = localDate() + JSON.stringify(request);
  let hit = cache.get(key);
  if (!hit) {
    hit = call<Chart>("chart", request);
    hit.catch(() => cache.delete(key));
    cache.set(key, hit);
  }
  return hit;
}

/** 어르신·가정용 앱이라 직장·동료 영역은 보여주지 않는다. */
const HOME_AREAS = ["health", "money", "family", "love", "friend"];
export const AREA_ICON: Record<string, string> = { health: "💪", money: "💰", family: "🏠", love: "❤️", friend: "🤝" };
export const homeAreas = (areas: Area[]) =>
  HOME_AREAS.map((key) => areas.find((a) => a.key === key)).filter((a): a is Area => !!a);

/** 풀이 문장의 반복 머리말·꼬리말을 덜어 짧게 읽히게 한다. */
export const shortSummary = (text: string) =>
  text.replace(/^.*?흐름 속에서 /, "").replace(/ (하루의 우선순위와|타고난 성향보다).*$/, "");
