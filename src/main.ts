import "./style.css";
import { renderCalendar } from "./screens/calendar";
import { profileForm } from "./screens/profile";
import { renderReading } from "./screens/reading";
import { applyAppearance, renderSettings } from "./screens/settings";
import { renderTarot } from "./screens/tarot";
import { renderToday } from "./screens/today";
import { activeProfile, localDate, state } from "./store";
import { button, h, stopSpeaking } from "./ui";

const ROUTES = {
  today: { icon: "☀️", label: "오늘", title: "오늘의 운세", render: renderToday },
  reading: { icon: "📖", label: "운세", title: "운세 풀이", render: renderReading },
  calendar: { icon: "📅", label: "좋은 날", title: "좋은 날·기념일", render: renderCalendar },
  tarot: { icon: "🔮", label: "타로", title: "타로", render: renderTarot },
  settings: { icon: "⚙️", label: "설정", title: "설정", render: renderSettings },
};
type Route = keyof typeof ROUTES;

const app = document.getElementById("app")!;
const tabs = document.getElementById("tabs")!;
let turn = 0;
let shownDate = localDate();

const route = (): Route => {
  const key = location.hash.slice(1);
  return key in ROUTES ? (key as Route) : "today";
};

async function show(): Promise<void> {
  const mine = ++turn;
  stopSpeaking();
  shownDate = localDate();

  if (!activeProfile()) {
    tabs.hidden = true;
    app.replaceChildren(h("h1", {}, "반갑습니다 🙏"), profileForm(null, () => {
      location.hash = "#today";
      void show();
    }));
    return;
  }
  const key = route();
  const { title, render } = ROUTES[key];
  const heading = h("h1", {}, title);
  tabs.hidden = false;
  tabs.replaceChildren(...(Object.keys(ROUTES) as Route[]).map((k) => {
    const a = h("a", { href: `#${k}` }, h("span", { ariaHidden: "true" }, ROUTES[k].icon), ROUTES[k].label);
    if (k === key) a.setAttribute("aria-current", "page");
    return a;
  }));
  app.replaceChildren(heading, h("p", { class: "loading" }, "잠시만 기다려 주세요…"));
  try {
    const nodes = await render();
    if (mine !== turn) return;
    app.replaceChildren(heading, ...nodes);
    scrollTo(0, 0);
  } catch (error) {
    if (mine !== turn) return;
    app.replaceChildren(heading, h("p", { class: "error" }, (error as Error).message), button("다시 해 보기", () => void show(), "btn big"));
  }
}

applyAppearance();
addEventListener("hashchange", () => void show());
// 지운 사람이 마지막이었으면 hash가 같아도 첫 화면으로 간다.
addEventListener("profiles-empty", () => void show());
// 켜 둔 채 날짜가 바뀌면 새 날의 운세로 다시 그린다.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && state.profiles.length && shownDate !== localDate()) void show();
});
if (import.meta.env.PROD && "serviceWorker" in navigator) void navigator.serviceWorker.register("./sw.js");
void show();
