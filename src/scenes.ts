/** 배경 화면 종류와, 바다·밤하늘의 땅 그림 위에 얹는 움직임. 하늘은 src/sky-shader.ts가 그린다. */
import type { Daytime } from "./sky";
import type { Weather } from "./scenery";

export type Scene = "mountain" | "sea" | "mystic";
export const SCENES: [Scene, string][] = [["mountain", "산과 호수"], ["sea", "바다와 등대"], ["mystic", "신비한 밤하늘"]];
/** 저장된 값이 낯설면 산과 호수로 본다. */
export const sceneOf = (value: unknown): Scene => (SCENES.some(([s]) => s === value) ? (value as Scene) : "mountain");

// 좌표는 가로 360 × 세로 777. 수평선과 등대 불빛은 scripts/make-scenes.mjs가 그린 위치다.
const LAMP = { x: 304, y: 244 };
const random = (n: number) => Array.from({ length: n }, () => ({ u: Math.random(), v: Math.random(), p: Math.random() * 7, s: 0.5 + Math.random() }));
const GLINTS = random(70);
const FIREFLIES = random(18);

function dot(g: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
}

/** g는 가로 360 좌표로 맞춰져 있다. */
export function animate(g: CanvasRenderingContext2D, scene: Scene, t: number, time: Daytime, weather: Weather): void {
  const dark = time === "night" || time === "evening";
  if (scene === "sea") {
    // 해·달 빛길 위의 윤슬: 가까울수록 넓게 퍼진다.
    if (weather !== "rain") {
      const color = time === "evening" ? "255,196,130" : time === "night" ? "206,226,255" : "255,244,214";
      for (const s of GLINTS) {
        const near = s.v * s.v;
        const x = 72 + (s.u - 0.5) * (18 + near * 150) + Math.sin(t * 0.6 + s.p) * 3;
        g.fillStyle = `rgba(${color},${Math.max(0, Math.sin(t * s.s * 2.4 + s.p)) ** 3 * 0.75})`;
        g.fillRect(x, 357 + near * 230, 1.5 + near * 8, 0.7 + near);
      }
    }
    // 등대 불빛: 어둡거나 궂은 날에 천천히 돌며, 이쪽을 향할 때 반짝인다.
    if (!dark && weather !== "rain") return;
    const turn = t * 0.5;
    const side = Math.sin(turn);
    const reach = 60 + 300 * Math.abs(side);
    const end = LAMP.x + (side > 0 ? -reach : reach);
    const beam = g.createLinearGradient(LAMP.x, LAMP.y, end, LAMP.y);
    beam.addColorStop(0, `rgba(255,238,190,${0.42 * Math.abs(side) + 0.08})`);
    beam.addColorStop(1, "rgba(255,238,190,0)");
    g.globalCompositeOperation = "lighter";
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(LAMP.x, LAMP.y);
    g.lineTo(end, LAMP.y - reach * 0.11);
    g.lineTo(end, LAMP.y + reach * 0.07);
    g.fill();
    const flash = Math.max(0, Math.cos(turn)) ** 12;
    dot(g, LAMP.x, LAMP.y, 9 + flash * 12, `rgba(255,236,170,${0.14 + flash * 0.3})`);
    dot(g, LAMP.x, LAMP.y, 2.4, "#fffbe6");
    g.globalCompositeOperation = "source-over";
  } else if (scene === "mystic" && dark && weather !== "rain") {
    for (const s of FIREFLIES) {
      const x = s.u * 360 + Math.sin(t * 0.3 * s.s + s.p) * 14;
      const y = 415 + s.v * 130 + Math.cos(t * 0.4 * s.s + s.p) * 9;
      const a = 0.25 + 0.75 * Math.abs(Math.sin(t * s.s * 0.8 + s.p));
      dot(g, x, y, 4, `rgba(190,255,225,${a * 0.14})`);
      dot(g, x, y, 0.9, `rgba(232,255,240,${a})`);
    }
  }
}
