/** 시작 화면 — 영화 포스터 같은 어두운 첫 장. 누를 것은 크게 두세 개만. */
import { icon, withIcon } from "../icons";
import { installBox } from "../install";
import { smsApp } from "../share";
import { backdrop } from "../backdrop";
import { kakaoTile } from "../kakao";
import { logo } from "../logo";
import { state } from "../store";
import { button, h, tile } from "../ui";

export function landing(onStart: () => void): HTMLElement {
  backdrop("clear"); // 첫 화면은 눈·비 없이 차분하게
  return h("section", { class: "landing" },
    logo(state.motion),
    h("p", { class: "brand" }, "하루빛"),
    h("h1", {}, "당신의 하루를 밝혀 드려요"),
    withIcon(button("시작하기", onStart, "btn big gold"), "spark"),
    h("div", { class: "more" },
      kakaoTile(),
      tile("✉️", "문자", "문자로 보내기", smsApp),
      installBox(true)),
    h("p", { class: "privacy" }, icon("lock"), "입력한 정보는 이 휴대폰에만 저장됩니다."));
}
