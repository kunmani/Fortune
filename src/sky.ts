/** 시간대 구분과 인사말. */
export type Daytime = "morning" | "day" | "evening" | "night";

export const daytime = (hour = new Date().getHours()): Daytime =>
  hour >= 5 && hour < 11 ? "morning" : hour >= 11 && hour < 17 ? "day" : hour >= 17 && hour < 20 ? "evening" : "night";

export const GREETING: Record<Daytime, string> = {
  morning: "좋은 아침이에요", day: "좋은 오후예요", evening: "좋은 저녁이에요", night: "편안한 밤이에요",
};
