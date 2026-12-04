/**
 * 하루빛 로고 — 해·달·반짝임, 둥근 세 봉우리, 호수 물결.
 * 시작 화면용 큰 그림. 휴대폰이 색을 바꾸지 않도록 캔버스에 그린다 (paint.ts 참고).
 * 앱 아이콘(public/icon.svg)은 선을 줄인 단순형이다.
 */
import { canvas } from "./paint";

const GOLD: [number, string][] = [[0, "#f0c75e"], [0.28, "#fff0b3"], [0.5, "#f2c85a"], [0.74, "#fff6cc"], [1, "#ecc055"]];
// 능선은 물결 아래까지 그려 두고 물결선에서 잘라, 선 끝이 뜨거나 삐져나오지 않게 한다.
const PEAKS: [string, "back" | "front"][] = [
  ["M33 148L40 142C50 130 54 96 69 96S92 132 108 142L117 148Z", "back"],
  ["M83 148L92 142C108 132 116 96 131 96S150 130 160 142L167 148Z", "back"],
  ["M53 148L62 142C80 136 84 80 100 80S120 136 138 142L147 148Z", "front"],
];
const WAVES = ["M42 142q14.5-8 29 0t29 0 29 0 29 0", "M52 154q12-7 24 0t24 0 24 0 24 0", "M70 165q10-6 20 0t20 0 20 0"];
const LAKE = "M40 0V142H42q14.5-8 29 0t29 0 29 0 29 0H160V0Z";
const MOON = "M0-11A11 11 0 1 0 10.5 3.3 9 9 0 0 1 0-11Z";
const STAR = "M100 51Q100 62 111 62Q100 62 100 73Q100 62 89 62Q100 62 100 51Z";
const SIZE = 600;

/** glint: 가운데 별의 [크기, 돌린 각도] */
function draw(g: CanvasRenderingContext2D, glint: [number, number]): void {
  const gradient = (x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) => {
    const fill = g.createLinearGradient(x0, y0, x1, y1);
    for (const [at, color] of stops) fill.addColorStop(at, color);
    return fill;
  };
  const gold = gradient(0, 0, 200, 200, GOLD);
  const circle = (x: number, y: number, r: number) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
  };
  g.setTransform(SIZE / 200, 0, 0, SIZE / 200, 0, 0);
  g.clearRect(0, 0, 200, 200);
  g.lineCap = "round";

  circle(100, 100, 78);
  g.fillStyle = "rgba(11,21,49,0.72)";
  g.fill();
  g.strokeStyle = gold;
  for (const [r, width] of [[78, 3.8], [72, 1.4]]) {
    circle(100, 100, r);
    g.lineWidth = width;
    g.stroke();
  }

  circle(69, 58, 11);
  g.fillStyle = gradient(58, 47, 80, 69, GOLD);
  g.fill();
  g.save();
  g.translate(131, 58);
  g.fillStyle = "#e8ecf8";
  g.fill(new Path2D(MOON));
  g.restore();

  g.save();
  g.clip(new Path2D(LAKE));
  for (const [d, kind] of PEAKS) {
    g.fillStyle = gradient(0, 70, 0, 142, kind === "back"
      ? [[0, "rgba(134,168,232,0.95)"], [1, "rgba(53,88,156,0.9)"]]
      : [[0, "#b4ccfa"], [1, "#4670bc"]]);
    g.fill(new Path2D(d));
    g.lineWidth = 3.2;
    g.stroke(new Path2D(d.slice(0, -1)));
  }
  g.restore();

  const [scale, turn] = glint;
  g.save();
  g.translate(100, 62);
  g.scale(scale, scale);
  const halo = g.createRadialGradient(0, 0, 0, 0, 0, 13);
  halo.addColorStop(0, "rgba(255,233,168,0.8)");
  halo.addColorStop(1, "rgba(255,233,168,0)");
  g.fillStyle = halo;
  circle(0, 0, 13);
  g.fill();
  g.rotate(turn);
  g.translate(-100, -62);
  g.fillStyle = "#fff8e0";
  g.fill(new Path2D(STAR));
  g.restore();

  g.lineWidth = 4;
  for (const d of WAVES) g.stroke(new Path2D(d));
}

/** 4.5초마다 한 번 반짝인다. 별은 90도 돌면 처음 모양과 같아 끊김이 없다. */
function twinkle(el: HTMLCanvasElement, g: CanvasRenderingContext2D): void {
  let from = 0, shown = false, resting = false, waited = 0;
  const loop = (now: number) => {
    if (!el.isConnected) {
      // 화면에 붙기 전에는 잠시 기다리고, 떨어지면 그만둔다.
      if (!shown && waited++ < 600) requestAnimationFrame(loop);
      return;
    }
    shown = true;
    from ||= now;
    const k = (((now - from) / 4500) % 1 - 0.7) / 0.3;
    if (k > 0) draw(g, [1 + 0.45 * Math.sin(Math.PI * k), (Math.PI / 2) * k]);
    else if (!resting) draw(g, [1, 0]);
    resting = k <= 0;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

export function logo(animate: boolean): HTMLElement {
  const box = document.createElement("div");
  box.className = `logo${animate ? " play" : ""}`;
  const [el, g] = canvas(SIZE, SIZE);
  el.removeAttribute("aria-hidden");
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", "하루빛 로고");
  box.append(el);
  if (!g) return box;
  draw(g, [1, 0]);
  if (animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) twinkle(el, g);
  return box;
}
