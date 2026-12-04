/**
 * 산과 호수 배경. 산은 미리 만든 그림(public/sky), 하늘과 비·눈만 움직인다.
 * 날씨는 실제 날씨가 아니라 운세 점수를 표현한다.
 */
import { animate, sceneOf, type Scene } from "./scenes";
import { SKY_FRAG } from "./sky-shader";
import type { Daytime } from "./sky";
import { state } from "./store";

export type Weather = "clear" | "cloud" | "rain" | "snow";
export const WEATHER_NAME: Record<Weather, string> = { clear: "맑음", cloud: "구름", rain: "잔잔한 비", snow: "눈" };

/** 좋은 날은 맑음(겨울에는 눈), 편안한 날은 구름, 쉬어 가는 날은 비. */
export function weatherOf(score: number, month = new Date().getMonth() + 1): Weather {
  if (score < 54) return "rain";
  if (score < 70) return "cloud";
  return month === 12 || month <= 2 ? "snow" : "clear";
}

const W = 248, H = 534; // 하늘은 부드러워서 낮은 해상도로 충분하다
const COVER: Record<Weather, number> = { clear: 0.3, cloud: 0.62, rain: 0.85, snow: 0.64 };
/** 하늘 위, 가운데, 지평선, 구름 밝은 곳, 구름 그늘, 해·달 */
const TONES: Record<Daytime, string[]> = {
  morning: ["#33518f", "#948fc4", "#f6c9bd", "#fff0e6", "#8d78a8", "#ffd9a0"],
  day: ["#1553a8", "#3a8ad6", "#b4dbf3", "#ffffff", "#8aaace", "#fff3cf"],
  evening: ["#222a62", "#7c4a86", "#f29a72", "#ffc7a0", "#5a3a6e", "#ffb35c"],
  night: ["#030616", "#0c1438", "#283262", "#8c98c8", "#141a3a", "#dfe6ff"],
};
/** 바다·밤하늘의 하늘색 (순서는 TONES와 같고, 물빛은 scripts/scenery/terrain.js에서 맞춘다) */
const OTHER_TONES: Record<Exclude<Scene, "mountain">, Record<Daytime, string[]>> = {
  sea: { ...TONES, evening: ["#222a62", "#7c4a86", "#fa9e70", "#ffc7a0", "#5a3a6e", "#ffb35c"], night: ["#030616", "#0d183e", "#2c4276", "#8c98c8", "#141a3a", "#e8efff"] },
  mystic: {
    morning: ["#26286e", "#6e60b0", "#e8b0c8", "#ffe4ee", "#5c4890", "#fff0c8"],
    day: ["#223480", "#526cbc", "#b0ace6", "#f0eeff", "#6a74b8", "#fff6da"],
    evening: ["#18124a", "#522e80", "#ce70a0", "#f0a8c8", "#3a2464", "#ffe3a8"],
    night: ["#04031a", "#0e1040", "#26346c", "#5a68a8", "#0c0c2c", "#ffe9b0"],
  },
};
/** 지평선 높이(아래에서부터의 화면 비율). terrain.js의 horizon과 맞춘다. */
const HORIZON: Record<Scene, number> = { mountain: 0, sea: 0.545, mystic: 0.48 };
/** 해·달의 [가로, 세로] 위치 */
const sunAt = (scene: Scene, time: Daytime): [number, number] =>
  scene === "mountain" ? [0.9, time === "day" || time === "night" ? 0.64 : 0.6]
  : scene === "sea" ? [0.2, { morning: 0.635, day: 0.795, evening: 0.615, night: 0.745 }[time]]
  : [0.8, 0.76];
const GLOWING: Record<Daytime, number> = { night: 1, evening: 0.7, morning: 0.35, day: 0.22 };
const CLEARNESS: Record<Weather, number> = { clear: 1, snow: 0.85, cloud: 0.5, rain: 0.05 };

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

type Sky = { canvas: HTMLCanvasElement; draw: (t: number, time: Daytime, weather: Weather, scene: Scene) => void };
let skyCache: Sky | null | undefined;
let redraw = () => {};

/** WebGL을 못 쓰면 null — CSS 하늘색만 보인다. */
function makeSky(): Sky | null {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true });
  if (!gl) return null;
  let program: WebGLProgram;
  const setup = (): boolean => {
    program = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }"], [gl.FRAGMENT_SHADER, SKY_FRAG]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    let seed = 11;
    const noise = new Uint8Array(256 * 256).map(() => (seed = (seed * 16807) % 2147483647) % 256);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 256, 256, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, noise);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return true;
  };
  if (!setup()) return null;
  // 휴대폰이 그래픽 메모리를 거둬 가도 하늘이 비지 않게 다시 준비해 그린다.
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => { if (setup()) redraw(); });
  const at = (name: string) => gl.getUniformLocation(program, name);
  return {
    canvas,
    draw(t, time, weather, scene) {
      const tones = scene === "mountain" ? TONES : OTHER_TONES[scene];
      gl.viewport(0, 0, W, H);
      gl.uniform2f(at("res"), W, H);
      gl.uniform1f(at("t"), t);
      // 오로라와 달이 보이도록 밤하늘은 비가 아니면 구름을 덜 덮는다.
      gl.uniform1f(at("cover"), COVER[weather] * (scene === "mystic" && weather !== "rain" ? 0.55 : 1));
      gl.uniform1f(at("hz"), HORIZON[scene]);
      gl.uniform1f(at("magic"), scene === "mystic" ? 1 : 0);
      gl.uniform1f(at("glowing"), GLOWING[time] * CLEARNESS[weather]);
      gl.uniform1f(at("wet"), weather === "rain" ? 1 : weather === "snow" ? 0.25 : 0);
      gl.uniform1f(at("night"), time === "night" ? 1 : 0);
      ["top", "mid", "low", "lit", "dark", "sunC"].forEach((name, i) => gl.uniform3fv(at(name), rgb(tones[time][i])));
      gl.uniform2f(at("sunP"), ...sunAt(scene, time));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

const drops = Array.from({ length: 110 }, () => ({ x: Math.random() * (W + 40), y: Math.random() * H, d: Math.random(), p: Math.random() * 7 }));

function fall(g: CanvasRenderingContext2D, t: number, weather: Weather): void {
  g.clearRect(0, 0, W * 2, H * 2);
  g.setTransform(2, 0, 0, 2, 0, 0);
  if (weather === "rain") {
    for (const d of drops) {
      const y = (d.y + t * (320 + d.d * 240)) % H;
      const x = ((((d.x - t * 38) % (W + 40)) + W + 40) % (W + 40)) - 20;
      g.strokeStyle = `rgba(220,235,255,${0.1 + d.d * 0.22})`;
      g.lineWidth = 0.4 + d.d * 0.6;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 2, y + 9 + d.d * 12);
      g.stroke();
    }
  } else if (weather === "snow") {
    for (const d of drops) {
      const y = (d.y + t * (14 + d.d * 28)) % H;
      const x = (d.x + Math.sin(t * (0.4 + d.d) + d.p) * 12) % (W + 16);
      g.fillStyle = `rgba(255,255,255,${0.4 + d.d * 0.5})`;
      g.beginPath();
      g.arc(x, y, 0.6 + d.d * d.d * 1.7, 0, 7);
      g.fill();
    }
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

let run = 0;
let clock = 40;

/** 배경 한 겹. 화면에서 떨어지면 그리기를 멈춘다. */
export function scenery(time: Daytime, weather: Weather): HTMLElement {
  const box = document.createElement("div");
  box.className = `scenery ${time} ${weather}`;
  box.setAttribute("aria-hidden", "true");

  const scene = sceneOf(state.scene);
  // 모든 화면이 움직이는 하늘 위에 미리 그린 땅과 물을 얹는다.
  skyCache ??= makeSky();
  const sky = skyCache;
  const land = new Image();
  land.src = `./sky/${scene === "mountain" ? "" : `${scene}-`}${time}-${weather}.webp`;
  land.alt = "";
  const effects = document.createElement("canvas");
  effects.width = W * 2;
  effects.height = H * 2;
  const g = effects.getContext("2d")!;
  box.append(...(sky ? [sky.canvas] : []), land, effects);

  const draw = () => {
    sky?.draw(clock, time, weather, scene);
    fall(g, clock, weather);
    if (scene !== "mountain") {
      g.setTransform(effects.width / 360, 0, 0, effects.width / 360, 0, 0);
      animate(g, scene, clock, time, weather);
      g.setTransform(1, 0, 0, 1, 0, 0);
    }
  };
  draw();
  redraw = draw;

  const mine = ++run;
  if (!state.motion || matchMedia("(prefers-reduced-motion: reduce)").matches) return box;
  let last = 0, drawn = 0, slow = 0, waited = 0;
  const loop = (now: number) => {
    if (mine !== run) return;
    if (!box.isConnected) {
      // 화면에 붙기 전에는 잠시 기다린다.
      if (!drawn && waited++ < 600) requestAnimationFrame(loop);
      return;
    }
    if (box.parentElement?.classList.contains("still")) {
      last = 0;
      requestAnimationFrame(loop);
      return;
    }
    if (now - last >= 48) { // 초당 약 20번이면 충분하다
      const step = last ? (now - last) / 1000 : 0;
      clock += Math.min(0.1, step);
      // 계속 버벅이는 휴대폰에서는 정지 그림으로 둔다.
      slow = step > 0.12 ? slow + 1 : 0;
      last = now;
      drawn++;
      if (slow > 20) return;
      draw();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return box;
}
