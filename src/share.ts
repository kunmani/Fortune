import { toast } from "./ui";

/** 휴대폰의 공유 창을 열고, 없으면 복사한다. */
export async function share(text: string, url?: string): Promise<void> {
  try {
    if (navigator.share) await navigator.share({ text, url });
    else {
      await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
      toast("복사했습니다. 문자나 카카오톡에 붙여 넣으세요.");
    }
  } catch (error) {
    if ((error as Error).name !== "AbortError") toast("보내지 못했습니다.");
  }
}

export const shareApp = () => share("당신의 하루를 밝히는 운세 앱 '하루빛'이에요. 눌러서 열어 보세요.", new URL("./", document.baseURI).href);
