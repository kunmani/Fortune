/**
 * 산과 호수 배경. 산은 미리 만든 그림(public/sky), 하늘과 비·눈만 움직인다.
 * 날씨는 실제 날씨가 아니라 운세 점수를 표현한다.
 */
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
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

type Sky = { canvas: HTMLCanvasElement; draw: (t: number, time: Daytime, weather: Weather) => void };
let skyCache: Sky | null | undefined;

/** WebGL을 못 쓰면 null — CSS 하늘색만 보인다. */
function makeSky(): Sky | null {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }"], [gl.FRAGMENT_SHADER, SKY_FRAG]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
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
  const at = (name: string) => gl.getUniformLocation(program, name);
  return {
    canvas,
    draw(t, time, weather) {
      gl.viewport(0, 0, W, H);
      gl.uniform2f(at("res"), W, H);
      gl.uniform1f(at("t"), t);
      gl.uniform1f(at("cover"), COVER[weather]);
      gl.uniform1f(at("wet"), weather === "rain" ? 1 : weather === "snow" ? 0.25 : 0);
      gl.uniform1f(at("night"), time === "night" ? 1 : 0);
      ["top", "mid", "low", "lit", "dark", "sunC"].forEach((name, i) => gl.uniform3fv(at(name), rgb(TONES[time][i])));
      gl.uniform2f(at("sunP"), 0.9, time === "day" || time === "night" ? 0.64 : 0.6);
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
  box.className = `scenery ${time}`;
  box.setAttribute("aria-hidden", "true");
  if (state.theme === "contrast") return box;

  skyCache ??= makeSky();
  const sky = skyCache;
  const land = new Image();
  land.src = `./sky/${time}-${weather}.webp`;
  land.alt = "";
  const effects = document.createElement("canvas");
  effects.width = W * 2;
  effects.height = H * 2;
  const g = effects.getContext("2d")!;
  box.append(...(sky ? [sky.canvas] : []), land, effects);

  const draw = () => {
    sky?.draw(clock, time, weather);
    fall(g, clock, weather);
  };
  draw();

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
