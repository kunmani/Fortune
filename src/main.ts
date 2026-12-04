import "pretendard/dist/web/variable/pretendardvariable.css";
import "./style.css";
import { backdrop, mini, onScroll } from "./backdrop";
import { icon } from "./icons";
import { logo } from "./logo";
import { renderCalendar } from "./screens/calendar";
import { profileForm } from "./screens/profile";
import { renderReading } from "./screens/reading";
import { applyAppearance, renderSettings } from "./screens/settings";
import { renderFun } from "./screens/fun";
import { landing } from "./screens/landing";
import { renderToday } from "./screens/today";
import { activeProfile, localDate, state } from "./store";
import { button, h, stopSpeaking, whoPicker } from "./ui";

const ROUTES = {
  today: { icon: "today" as const, label: "오늘", title: "오늘의 운세", render: renderToday },
  reading: { icon: "reading" as const, label: "운세", title: "운세 풀이", render: renderReading },
  calendar: { icon: "calendar" as const, label: "좋은 날", title: "좋은 날·기념일", render: renderCalendar },
  fun: { icon: "tarot" as const, label: "재미", title: "타로·궁합·띠", render: renderFun },
  settings: { icon: "settings" as const, label: "설정", title: "설정", render: renderSettings },
};
type Route = keyof typeof ROUTES;

const app = document.getElementById("app")!;
const tabs = document.getElementById("tabs")!;
let turn = 0;
let started = false;
/** 설정에서 「처음 화면 보기」를 누른 상태 */
let revisit = false;
let shownDate = localDate();

const route = (): Route => {
  const key = location.hash.slice(1);
  return key in ROUTES ? (key as Route) : "today";
};

async function show(): Promise<void> {
  const mine = ++turn;
  stopSpeaking();
  shownDate = localDate();
  applyAppearance();
  app.dataset.route = "";
  backdrop();
  mini.replaceChildren();
  mini.classList.remove("show");

  // 앱을 열 때마다 로고가 있는 시작 화면부터 보여준다.
  if (revisit || !started) {
    tabs.hidden = true;
    app.replaceChildren(landing(() => {
      started = true;
      // 설정에서 다시 본 처음 화면은 오늘 화면으로 이어진다.
      if (revisit) {
        revisit = false;
        location.hash = "#today";
      } else void show();
    }, !revisit && !!activeProfile()));
    onScroll();
    return;
  }

  started = true;

  if (!activeProfile()) {
    tabs.hidden = true;
    app.replaceChildren(h("header", { class: "welcome" },
      logo(state.motion),
      h("h1", {}, "반갑습니다"),
      h("p", {}, "당신의 하루를 밝힐 첫걸음이에요")), profileForm(null, () => {
      location.hash = "#today";
      void show();
    }));
    return;
  }
  const key = route();
  const { title, render } = ROUTES[key];
  const heading = h("header", { class: "appbar" }, h("h1", {}, title), whoPicker());
  tabs.hidden = false;
  tabs.replaceChildren(...(Object.keys(ROUTES) as Route[]).map((k) => {
    const a = h("a", { href: `#${k}` }, icon(ROUTES[k].icon), ROUTES[k].label);
    if (k === key) a.setAttribute("aria-current", "page");
    return a;
  }));
  app.replaceChildren(heading, h("div", { class: "loading", role: "status" }, h("span", { class: "spinner" }), "잠시만 기다려 주세요…"));
  try {
    const nodes = await render();
    if (mine !== turn) return;
    app.dataset.route = key;
    app.replaceChildren(heading, ...nodes);
    scrollTo(0, 0);
    onScroll();
  } catch (error) {
    if (mine !== turn) return;
    app.replaceChildren(heading, h("p", { class: "error" }, (error as Error).message), button("다시 해 보기", () => void show(), "btn big"));
  }
}

applyAppearance();
addEventListener("hashchange", () => {
  revisit = false;
  void show();
});
addEventListener("show-landing", () => {
  revisit = true;
  void show();
});
addEventListener("redraw", () => void show());
// 지운 사람이 마지막이었으면 hash가 같아도 첫 화면으로 간다.
addEventListener("profiles-empty", () => void show());
// 켜 둔 채 날짜가 바뀌면 새 날의 운세로 다시 그린다.
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && state.profiles.length && shownDate !== localDate()) void show();
});
// 새 버전 안내: 새 서비스워커가 자리를 잡으면 눌러서 바꿀 수 있게 알린다.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  const sw = navigator.serviceWorker;
  let had = !!sw.controller; // 처음 설치할 때는 알리지 않는다.
  sw.addEventListener("controllerchange", () => {
    if (had && !document.querySelector(".update")) document.body.append(button("새 내용이 있어요 · 눌러서 바꾸기", () => location.reload(), "btn update"));
    had = true;
  });
  void sw.register("./sw.js").then((reg) => document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void reg.update().catch(() => {});
  }));
}
void show();
