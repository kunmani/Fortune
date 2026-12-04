/** 오늘의 운세를 그림 한 장(1080×1350)으로 만들어 보낸다. */
import { toast } from "./ui";

export type CardData = { title: string; date: string; score: number; level: string; line: string; advice: string };

function wrap(ctx: CanvasRenderingContext2D, text: string, y: number, step: number): number {
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > 880) {
      ctx.fillText(line, 540, y);
      y += step;
      line = word;
    } else line = next;
  }
  ctx.fillText(line, 540, y);
  return y + step;
}

async function draw(d: CardData): Promise<Blob> {
  await document.fonts.ready;
  const canvas = Object.assign(document.createElement("canvas"), { width: 1080, height: 1350 });
  const ctx = canvas.getContext("2d")!;
  const bg = ctx.createLinearGradient(0, 0, 1080, 1350);
  bg.addColorStop(0, "#1c1240");
  bg.addColorStop(1, "#5a3aa8");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.strokeStyle = "#f3c969";
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, 1000, 1270);
  const font = (size: number, weight = 700) => (ctx.font = `${weight} ${size}px "Pretendard Variable", sans-serif`);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  font(44);
  ctx.fillText(d.date, 540, 150);
  font(62, 800);
  ctx.fillText(d.title, 540, 240);
  ctx.beginPath();
  ctx.arc(540, 500, 175, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * d.score) / 100);
  ctx.lineWidth = 30;
  ctx.lineCap = "round";
  ctx.stroke();
  font(150, 800);
  ctx.fillText(String(d.score), 540, 552);
  ctx.fillStyle = "#f3c969";
  font(100, 800);
  ctx.fillText(d.level, 540, 820);
  ctx.fillStyle = "#fff";
  font(50);
  const y = wrap(ctx, d.line, 940, 74);
  ctx.fillStyle = "#f3c969";
  wrap(ctx, d.advice, y + 40, 74);
  ctx.fillStyle = "#ffffffaa";
  font(32, 500);
  ctx.fillText("하루빛 · 참고용 운세", 540, 1270);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("그림을 만들지 못했습니다."))), "image/png"));
}

export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function sendCard(data: CardData): Promise<void> {
  try {
    await sendImage(await draw(data), "하루빛-오늘의운세.png");
  } catch {
    toast("그림을 보내지 못했습니다.");
  }
}

/** 그림을 공유 창으로 보내고, 안 되는 휴대폰에서는 저장한다. */
export async function sendImage(blob: Blob, name: string): Promise<void> {
  try {
    const file = new File([blob], name, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        return await navigator.share({ files: [file] });
      } catch (error) {
        // 그림을 만드는 사이에 공유 창을 열 수 없게 된 휴대폰은 저장으로 돌린다.
        if ((error as Error).name !== "NotAllowedError") throw error;
      }
    }
    download(blob, file.name);
    toast("그림을 저장했습니다. 사진첩이나 다운로드에서 보내세요.");
  } catch (error) {
    if ((error as Error).name !== "AbortError") toast("그림을 보내지 못했습니다.");
  }
}
