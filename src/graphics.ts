/** 점수 고리·막대 그래프. 값은 색만이 아니라 글자로도 보여준다. */
import { h } from "./ui";

export function scoreRing(score: number): HTMLElement {
  const ring = h("div", { class: "ring" }, h("strong", {}, String(score)), h("span", {}, "점"));
  ring.style.setProperty("--score", String(score));
  return ring;
}

export function barChart(items: { label: string; value: number; current: boolean; text: string }[]): HTMLElement {
  const list = h("ol", { class: "bars" }, ...items.map((item) => {
    const bar = h("i", {});
    bar.style.height = `${item.value}%`;
    const row = h("li", { class: item.current ? "current" : "" },
      h("b", {}, String(item.value)), h("span", { class: "track" }, bar), h("small", {}, item.label));
    row.setAttribute("aria-label", item.text + (item.current ? " (지금)" : ""));
    return row;
  }));
  list.style.setProperty("--count", String(items.length));
  return list;
}

export function elementBars(items: { element: string; count: number }[]): HTMLElement {
  const total = Math.max(1, ...items.map((i) => i.count));
  const keys: Record<string, string> = { 목: "wood", 화: "fire", 토: "earth", 금: "metal", 수: "water" };
  return h("ul", { class: "elements" }, ...items.map((i) => {
    const bar = h("i", {});
    bar.style.width = `${(i.count / total) * 100}%`;
    return h("li", { class: keys[i.element] ?? "" }, h("span", {}, i.element), h("span", { class: "track" }, bar), h("b", {}, `${i.count}개`));
  }));
}
