/**
 * 하루빛 로고 — 해·달·반짝임, 둥근 세 봉우리, 호수 물결.
 * 시작 화면용 큰 그림. 앱 아이콘(public/icon.svg)은 선을 줄인 단순형이다.
 */
const GOLD = ["0 #8a6a2f", ".28 #f7e3a8", ".5 #b98f45", ".74 #fff2c8", "1 #9c7736"]
  .map((s) => s.split(" ")).map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("");
// 능선은 물결 아래까지 그려 두고 물결선에서 잘라, 선 끝이 뜨거나 삐져나오지 않게 한다.
const PEAKS: [string, string][] = [
  ["M33 148L40 142C50 130 54 96 69 96S92 132 108 142L117 148Z", "back"],
  ["M83 148L92 142C108 132 116 96 131 96S150 130 160 142L167 148Z", "back"],
  ["M53 148L62 142C80 136 84 80 100 80S120 136 138 142L147 148Z", "front"],
];
const WAVES = ["M42 142q14.5-8 29 0t29 0 29 0 29 0", "M52 154q12-7 24 0t24 0 24 0 24 0", "M70 165q10-6 20 0t20 0 20 0"];

export function logo(animate: boolean): HTMLElement {
  const gold = "url(#logo-gold)";
  const fade = (id: string, top: string, a: number, bottom: string, b: number) =>
    `<linearGradient id="logo-${id}" x1="0" y1="70" x2="0" y2="142" gradientUnits="userSpaceOnUse"><stop stop-color="${top}" stop-opacity="${a}"/><stop offset="1" stop-color="${bottom}" stop-opacity="${b}"/></linearGradient>`;
  const ring = (r: number, width: number) =>
    `<circle class="ring" pathLength="1" transform="rotate(-90 100 100)" cx="100" cy="100" r="${r}" fill="none" stroke="${gold}" stroke-width="${width}"/>`;
  const box = document.createElement("div");
  box.className = `logo${animate ? " play" : ""}`;
  box.innerHTML = `<svg viewBox="0 0 200 200" role="img" aria-label="하루빛 로고">
    <defs>
      <linearGradient id="logo-gold" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">${GOLD}</linearGradient>
      <linearGradient id="logo-sun" x1="0" y1="0" x2="1" y2="1">${GOLD}</linearGradient>
      ${fade("back", "#3d5c9c", 0.8, "#14264f", 0.65)}${fade("front", "#5d7fc4", 1, "#142a58", 1)}
      <radialGradient id="logo-halo"><stop stop-color="#ffe9a8" stop-opacity=".8"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>
      <clipPath id="logo-lake"><path d="M40 0V142H42q14.5-8 29 0t29 0 29 0 29 0H160V0Z"/></clipPath>
    </defs>
    <circle cx="100" cy="100" r="78" fill="#0b1531" fill-opacity=".72"/>
    ${ring(78, 1.6)}${ring(73, 0.6)}
    <g class="sun"><circle cx="69" cy="58" r="11" fill="url(#logo-sun)"/></g>
    <g class="moon"><path transform="translate(131 58)" d="M0-11A11 11 0 1 0 10.5 3.3 9 9 0 0 1 0-11Z" fill="#e8ecf8"/></g>
    <g clip-path="url(#logo-lake)"><g class="peaks">${PEAKS.map(([d, fill]) =>
      `<path d="${d}" fill="url(#logo-${fill})"/><path d="${d.slice(0, -1)}" fill="none" stroke="${gold}" stroke-width="1.9" stroke-linecap="round"/>`).join("")}</g></g>
    <g class="spark"><circle cx="100" cy="62" r="13" fill="url(#logo-halo)"/><path d="M100 51Q100 62 111 62Q100 62 100 73Q100 62 89 62Q100 62 100 51Z" fill="#fff8e0"/></g>
    <g class="waves" fill="none" stroke="${gold}" stroke-width="2.4" stroke-linecap="round">${WAVES.map((d) => `<path d="${d}"/>`).join("")}</g>
  </svg>`;
  return box;
}
