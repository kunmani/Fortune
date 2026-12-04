/** 시간대 구분과 인사말. */
export type Daytime = "morning" | "day" | "evening" | "night";

export const daytime = (hour = new Date().getHours()): Daytime =>
  hour >= 5 && hour < 11 ? "morning" : hour >= 11 && hour < 17 ? "day" : hour >= 17 && hour < 20 ? "evening" : "night";

