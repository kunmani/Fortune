/** 기념일을 휴대폰 달력 파일(.ics)로 만든다. 음력은 해마다의 양력 날짜를 따로 넣는다. */
import { download } from "./card-image";
import type { Anniversary } from "./store";

export type Occurrence = Anniversary & { next: string };

const escape = (s: string) => s.replace(/[\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
const compact = (iso: string) => iso.replaceAll("-", "");
const nextDay = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);

export function toCalendar(rows: Occurrence[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const events = rows.flatMap((r) => {
    const title = escape(r.title);
    // 하루 종일 일정: 전날 오전 9시와 당일 오전 9시에 알린다.
    const alarm = (trigger: string) => ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${title}`, `TRIGGER:${trigger}`, "END:VALARM"];
    return [
      "BEGIN:VEVENT",
      // 같은 날짜를 다시 넣어도 겹치지 않도록 늘 같은 번호를 쓴다.
      `UID:${r.id}-${compact(r.next)}@harubit`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(r.next)}`,
      `DTEND;VALUE=DATE:${compact(nextDay(r.next))}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${r.calendar === "lunar" ? "음력" : "양력"} ${r.month}월 ${r.day}일 (하루빛)`,
      ...alarm("-PT15H"),
      ...alarm("PT9H"),
      "END:VEVENT",
    ];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//harubit//KO", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR", ""].join("\r\n");
}

export const saveCalendar = (rows: Occurrence[]): void =>
  download(new Blob([toCalendar(rows)], { type: "text/calendar;charset=utf-8" }), "harubit-days.ics");
