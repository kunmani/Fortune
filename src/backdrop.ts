/** 모든 화면이 함께 쓰는 산과 호수 배경, 그리고 스크롤에 따른 흐림·위쪽 바로가기. */
import { scenery, type Weather } from "./scenery";
import { daytime } from "./sky";
import { state } from "./store";

const bg = document.getElementById("bg")!;
const veil = document.getElementById("veil")!;
export const mini = document.getElementById("mini")!;
const app = document.getElementById("app")!;

let weather: Weather = "clear";
let key = "";

/** 날씨를 주지 않으면 마지막 날씨를 이어 간다. 달라진 것이 있을 때만 다시 만든다. */
export function backdrop(next: Weather = weather): void {
  weather = next;
  const time = daytime();
  const wanted = [time, weather, state.theme === "contrast", state.motion].join();
  if (wanted === key) return;
  key = wanted;
  bg.replaceChildren(scenery(time, weather));
}

export function onScroll(): void {
  const today = app.dataset.route === "today";
  const landing = !!app.querySelector(".landing");
  const k = landing ? 0 : today ? Math.min(1, scrollY / 460) : 1;
  veil.style.opacity = String(k * 0.42);
  bg.style.filter = k ? `blur(${(k * 7).toFixed(1)}px)` : "";
  // 흐려진 뒤에는 움직임이 보이지 않으므로 그리기를 쉰다.
  bg.classList.toggle("still", k > 0.6);
  mini.classList.toggle("show", today && scrollY > 260);
  if (!today) return;
  let current = "";
  for (const el of app.querySelectorAll<HTMLElement>("[data-jump]")) if (el.getBoundingClientRect().top < 160) current = el.dataset.jump!;
  for (const b of mini.querySelectorAll("button")) b.classList.toggle("on", b.textContent === current);
}
addEventListener("scroll", onScroll, { passive: true });
