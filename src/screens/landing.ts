/** 시작 화면 — 영화 포스터 같은 어두운 첫 장. 누를 것은 크게 두세 개만. */
import { icon, withIcon } from "../icons";
import { shareApp } from "../share";
import { backdrop } from "../backdrop";
import { kakaoApp } from "../kakao";
import { logo } from "../logo";
import { weatherOf } from "../scenery";
import { state } from "../store";
import { button, h } from "../ui";

type InstallEvent = Event & { prompt: () => Promise<void> };
let installEvent: InstallEvent | null = null;
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installEvent = e as InstallEvent;
});

export function landing(onStart: () => void): HTMLElement {
  const guide = h("div", { class: "install-guide", hidden: true },
    h("p", {}, h("strong", {}, "아이폰"), " — Safari에서 공유 버튼 → 홈 화면에 추가"),
    h("p", {}, h("strong", {}, "안드로이드"), " — Chrome에서 오른쪽 위 ⋮ → 홈 화면에 추가"));
  const installed = matchMedia("(display-mode: standalone)").matches;
  backdrop(weatherOf(80));
  return h("section", { class: "landing" },
    logo(state.motion),
    h("p", { class: "brand" }, "하루빛"),
    h("p", { class: "en", lang: "en" }, "HARUBIT"),
    h("h1", {}, "당신의 하루를 밝혀 드려요"),
    h("p", {}, "사주 · 운세 · 좋은 날 · 타로"),
    withIcon(button("시작하기", onStart, "btn big gold"), "spark"),
    kakaoApp(),
    withIcon(button("앱 공유", () => void shareApp(), "btn big ghost"), "share"),
    installed ? null : button("휴대폰에 설치하는 법", () => {
      if (installEvent) {
        void installEvent.prompt();
        installEvent = null;
      } else guide.hidden = !guide.hidden;
    }, "btn link"),
    guide,
    h("p", { class: "privacy" }, icon("lock"), "입력한 정보는 이 휴대폰에만 저장됩니다."));
}
