/** 새해 덕담 카드 — 받는 분의 띠와 바라는 것에 맞춰 그림 한 장(1080×1350)을 그린다. */
export const ANIMALS = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];

export const yearAnimal = (year: number): string => ANIMALS[(((year - 4) % 12) + 12) % 12];

export type Wish = "health" | "fortune" | "family" | "start";
export const WISHES: [Wish, string][] = [["health", "건강"], ["fortune", "복·살림"], ["family", "가족 화목"], ["start", "새 출발"]];

const WISH_TEXT: Record<Wish, string> = {
  health: "올 한 해도 아픈 곳 없이 늘 건강하세요.",
  fortune: "하는 일마다 복이 들고 살림이 넉넉하시길 바랍니다.",
  family: "온 가족이 자주 웃는 따뜻한 한 해 되세요.",
  start: "새로 시작하시는 일마다 좋은 소식이 있기를 바랍니다.",
};

/** ANIMALS와 같은 순서 */
const ANIMAL_TEXT = [
  "부지런한 쥐띠에게 알찬 열매가 가득하기를 바라요.", "듬직한 소띠의 걸음마다 보람이 쌓이기를 바라요.", "씩씩한 호랑이띠에게 힘찬 기운이 함께하기를 바라요.",
  "다정한 토끼띠에게 기쁜 소식이 깡충 찾아오기를 바라요.", "큰 뜻의 용띠에게 바라는 일이 훨훨 이루어지기를 바라요.", "지혜로운 뱀띠에게 좋은 길이 환히 열리기를 바라요.",
  "활기찬 말띠에게 시원하게 달리는 한 해가 되기를 바라요.", "온화한 양띠에게 포근한 행복이 머물기를 바라요.", "재주 많은 원숭이띠에게 즐거운 일이 가득하기를 바라요.",
  "성실한 닭띠에게 새벽처럼 밝은 날이 이어지기를 바라요.", "의리 있는 개띠에게 든든한 인연이 함께하기를 바라요.", "넉넉한 돼지띠에게 복이 넝쿨째 들어오기를 바라요.",
];

export type Greeting = { year: number; to: string; animal: string; wish: Wish; from: string };

export const greetingLines = (g: Greeting): string[] => [
  ...(g.animal ? [ANIMAL_TEXT[ANIMALS.indexOf(g.animal)]] : []),
  WISH_TEXT[g.wish],
];

export const greetingText = (g: Greeting): string =>
  [g.to && `${g.to}께`, `${g.year}년 새해 복 많이 받으세요.`, ...greetingLines(g), g.from && `${g.from} 드림`].filter(Boolean).join("\n");

function wrap(ctx: CanvasRenderingContext2D, text: string, y: number, step: number, width = 800): number {
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      ctx.fillText(line, 540, y);
      y += step;
      line = word;
    } else line = next;
  }
  ctx.fillText(line, 540, y, width);
  return y + step;
}

export async function drawGreeting(canvas: HTMLCanvasElement, g: Greeting): Promise<void> {
  const font = (size: number, weight = 600) => `${weight} ${size}px "Pretendard Variable", sans-serif`;
  await document.fonts.load(font(60), greetingText(g));
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d")!;
  const sky = ctx.createLinearGradient(0, 0, 0, 1350);
  sky.addColorStop(0, "#0b1531");
  sky.addColorStop(0.65, "#1d2f5e");
  sky.addColorStop(1, "#33508a");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1080, 1350);

  // 새해 첫 해와 산 능선
  const glow = ctx.createRadialGradient(540, 1090, 40, 540, 1090, 330);
  glow.addColorStop(0, "#ffe9b0cc");
  glow.addColorStop(1, "#ffe9b000");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 700, 1080, 650);
  ctx.fillStyle = "#f4dca0";
  ctx.beginPath();
  ctx.arc(540, 1100, 90, 0, Math.PI * 2);
  ctx.fill();
  for (const [color, points] of [
    ["#17264d", [0, 1150, 220, 1030, 400, 1150, 560, 1120, 760, 1010, 1080, 1170]],
    ["#0e1a39", [0, 1240, 300, 1130, 540, 1220, 820, 1120, 1080, 1230]],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 1350);
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.lineTo(1080, 1350);
    ctx.fill();
  }

  ctx.strokeStyle = "#d9c190";
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, 1000, 1270);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(58, 58, 964, 1234);

  ctx.textAlign = "center";
  ctx.fillStyle = "#e9d6a8";
  ctx.font = font(42, 500);
  ctx.fillText(`${g.year}년 ${yearAnimal(g.year)}의 해`, 540, 170);
  ctx.fillStyle = "#fbf3df";
  ctx.font = font(104, 800);
  ctx.fillText("새해 복", 540, 320);
  ctx.fillText("많이 받으세요", 540, 450);

  let y = 580;
  ctx.fillStyle = "#e9d6a8";
  ctx.font = font(56, 700);
  if (g.to) y = wrap(ctx, `${g.to}께`, y, 80);
  ctx.fillStyle = "#fff";
  ctx.font = font(46, 500);
  for (const line of greetingLines(g)) y = wrap(ctx, line, y, 66) + 14;
  if (g.from) {
    ctx.fillStyle = "#e9d6a8";
    wrap(ctx, `${g.from} 드림`, y + 24, 66);
  }
  ctx.fillStyle = "#ffffff99";
  ctx.font = font(30, 500);
  ctx.fillText("하루빛", 540, 1272);
}
