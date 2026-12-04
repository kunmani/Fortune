/** 선 아이콘(lucide). 장식용이라 화면 낭독기에서는 숨기고, 항상 글자와 함께 쓴다. */
import {
  BookOpen, CalendarDays, Cake, Coins, createElement, Heart, HeartPulse, House, Lightbulb,
  Lock, Send, Settings, Sparkles, Sun, Users, Volume2, WalletCards, type IconNode,
} from "lucide";

const ICONS = {
  today: Sun, reading: BookOpen, calendar: CalendarDays, tarot: WalletCards, settings: Settings,
  health: HeartPulse, money: Coins, family: House, love: Heart, friend: Users,
  tip: Lightbulb, speak: Volume2, share: Send, spark: Sparkles, cake: Cake, lock: Lock,
} satisfies Record<string, IconNode>;

export type IconName = keyof typeof ICONS;

export function icon(name: IconName): SVGElement {
  const svg = createElement(ICONS[name]);
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("icon");
  return svg;
}

export function withIcon<T extends HTMLElement>(node: T, name: IconName): T {
  node.prepend(icon(name));
  return node;
}
