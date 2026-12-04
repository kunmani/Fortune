import { backdrop } from "../backdrop";
import { exportBackup, importBackup } from "../backup";
import { withIcon } from "../icons";
import { kakaoApp } from "../kakao";
import { installBox } from "../install";
import { shareApp, smsApp } from "../share";
import { activeProfile, save, state } from "../store";
import { button, card, choices, h, speakButton, toast } from "../ui";
import { profileForm } from "./profile";

export function applyAppearance(): void {
  document.documentElement.dataset.size = state.textSize;
  // 예전의 밝게·어둡게는 산과 호수 화면 하나로 합쳤다.
  document.documentElement.dataset.theme = state.theme === "contrast" ? "contrast" : "glass";
}

/** 휴대폰을 바꿀 때를 위한 내보내기·가져오기. */
function backupCard(done: () => void): HTMLElement {
  const file = h("input", { type: "file", accept: ".json,application/json", hidden: true });
  file.onchange = async () => {
    const picked = file.files?.[0];
    if (!picked) return;
    try {
      const n = importBackup(await picked.text());
      toast(`가족 ${n.profiles}명, 날짜 ${n.anniversaries}개를 가져왔습니다.`);
      done();
    } catch (error) {
      toast((error as Error).message);
    }
    file.value = ""; // 같은 파일을 다시 골라도 반응하게 한다.
  };
  return card("백업·옮기기",
    h("p", {}, "휴대폰을 바꾸기 전에 저장해 두세요. 파일에는 가족의 생년월일이 들어 있으니 조심해서 보관하세요."),
    h("div", { class: "actions" },
      button("파일로 저장", exportBackup, "btn secondary"),
      button("파일에서 가져오기", () => file.click(), "btn secondary")),
    file);
}

export async function renderSettings(): Promise<HTMLElement[]> {
  const root = h("div", {});
  const draw = () => {
    const current = activeProfile();
    root.replaceChildren(
      card("오늘 화면",
        choices<typeof state.view>("오늘 화면", [["simple", "간단히"], ["detail", "자세히"]], state.view, (v) => {
          state.view = v;
          save();
        }),
        h("p", { class: "note" }, "간단히: 점수, 할 일, 일주일, 영역 한 줄. 자세히: 모든 내용.")),
      card("보기 편하게",
        h("p", { class: "label" }, "글자 크기"),
        choices<typeof state.textSize>("글자 크기", [["normal", "보통"], ["large", "크게"], ["xlarge", "아주 크게"]], state.textSize, (v) => {
          state.textSize = v;
          save();
          applyAppearance();
        }),
        h("p", { class: "label" }, "화면 색"),
        choices<typeof state.theme>("화면 색", [["auto", "산과 호수"], ["contrast", "또렷하게"]], state.theme === "contrast" ? "contrast" : "auto", (v) => {
          state.theme = v;
          save();
          applyAppearance();
          backdrop();
        }),
        h("p", { class: "label" }, "배경 움직임"),
        choices<number>("배경 움직임", [[1, "켜기"], [0, "끄기"]], state.motion ? 1 : 0, (v) => {
          state.motion = v === 1;
          save();
          backdrop();
        }),
        h("p", { class: "label" }, "읽어 주는 빠르기"),
        choices<number>("읽기 속도", [[0.7, "천천히"], [0.85, "보통"], [1.05, "빠르게"]], state.speechRate, (v) => {
          state.speechRate = v;
          save();
        }),
        speakButton(() => "이 빠르기로 읽어 드립니다."),
        h("p", { class: "label" }, "시작 화면"),
        choices<number>("시작 화면", [[1, "하루 한 번"], [0, "보지 않기"]], state.showStart ? 1 : 0, (v) => {
          state.showStart = v === 1;
          save();
        })),
      card("가족 정보",
        ...state.profiles.map((p) => h("div", { class: "person" },
          h("strong", {}, p.name),
          h("p", {}, `${p.calendar === "lunar" ? "음력" : "양력"} ${p.year}.${p.month}.${p.day}`),
          h("div", { class: "actions" },
            button(p.id === current?.id ? "✔ 보는 중" : "이 사람 보기", () => {
              state.activeId = p.id;
              save();
              draw();
            }, p.id === current?.id ? "btn" : "btn secondary"),
            button("고치기", () => edit(p.id), "btn secondary"),
            button("지우기", () => {
              if (!confirm(`${p.name}님의 정보를 지울까요?`)) return;
              state.profiles = state.profiles.filter((x) => x.id !== p.id);
              delete state.diary[p.id];
              if (state.activeId === p.id) state.activeId = state.profiles[0]?.id ?? null;
              save();
              if (state.profiles.length) draw();
              else dispatchEvent(new Event("profiles-empty"));
            }, "btn secondary")))),
        button("＋ 가족 추가", () => edit(null), "btn big")),
      backupCard(draw),
      card("앱 알려주기",
        kakaoApp(),
        withIcon(button("문자로 보내기", smsApp, "btn big"), "share"),
        button("다른 방법으로 공유", () => void shareApp(), "btn big secondary")),
      card("처음 화면·설치",
        button("처음 화면 보기", () => dispatchEvent(new Event("show-landing")), "btn big secondary"),
        installBox()));
  };
  const edit = (id: string | null) => {
    root.replaceChildren(
      button("◀ 돌아가기", draw, "btn secondary"),
      profileForm(state.profiles.find((p) => p.id === id) ?? null, draw));
    scrollTo(0, 0);
  };
  draw();
  return [root];
}
