/*
 * 입체 지형으로 산을 그린다. 산은 움직이지 않으므로 한 번만 그려 두고,
 * 그 뒤의 하늘과 비·눈만 움직인다. 하늘 부분은 투명하게 남긴다.
 */
const Terrain = (() => {
  let seed = 5;
  const P = new Float32Array(256 * 256);
  for (let i = 0; i < P.length; i++) P[i] = (seed = (seed * 16807) % 2147483647) / 2147483647;
  const at = (x, y) => P[((y & 255) << 8) | (x & 255)];

  /* 값 잡음과 그 기울기 */
  let nv = 0, ndx = 0, ndy = 0;
  function noised(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const a = at(ix, iy), b = at(ix + 1, iy), c = at(ix, iy + 1), d = at(ix + 1, iy + 1);
    const k = a - b - c + d;
    nv = a + (b - a) * ux + (c - a) * uy + k * ux * uy;
    ndx = 6 * fx * (1 - fx) * (b - a + k * uy);
    ndy = 6 * fy * (1 - fy) * (c - a + k * ux);
  }
  const noise = (x, y) => (noised(x, y), nv);
  function fbm(x, y, n) {
    let v = 0, a = 0.5;
    for (let i = 0; i < n; i++) { v += a * noise(x, y); const t = 1.6 * x + 1.2 * y; y = -1.2 * x + 1.6 * y; x = t; a *= 0.5; }
    return v;
  }
  /* 침식된 산: 가파른 곳일수록 잔주름이 덜 쌓여 골짜기와 산줄기가 생긴다 */
  function eroded(x, y, octaves) {
    let v = 0, amp = 1, dx = 0, dy = 0;
    for (let i = 0; i < octaves; i++) {
      noised(x, y);
      dx += ndx; dy += ndy;
      v += (amp * nv) / (1 + dx * dx + dy * dy);
      amp *= 0.5;
      const t = 1.6 * x + 1.2 * y; y = -1.2 * x + 1.6 * y; x = t;
    }
    return v;
  }
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const dome = (x, z, cx, cz, rx, rz) => Math.exp(-Math.pow(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 + 0.02, 0.75) * 1.6);

  /* 네 가지 지형. 카메라는 (0, eye, 0)에서 +z 쪽을 본다. */
  const SCENES = {
    peak: { eye: 0.62, water: null, snowline: 1.12, height: (x, z, o) => {
      const rise = smooth(1.2, 4.5, z);
      const hero = dome(x, z, 0.15, 7.2, 2.2, 2.4);
      return rise * (eroded(x * 0.75 + 11, z * 0.75, o) * 0.5 + hero * (0.75 + eroded(x * 0.95 + 3, z * 0.95, o) * 0.85)) - 0.05;
    } },
    range: { eye: 0.7, water: null, snowline: 1.55, height: (x, z, o) =>
      smooth(1.1, 6, z) * (eroded(x * 0.52 + 31.7, z * 0.52 + 4.2, o) * 1.45 - 0.12) + eroded(x * 1.7, z * 1.7, o - 2) * 0.12 },
    lake: { eye: 0.42, water: 0, snowline: 1.05, height: (x, z, o) => {
      const far = smooth(3.2, 6.5, z);
      const side = smooth(0.5, 2.2, Math.abs(x + 0.1) + (z - 3) * 0.05) * smooth(1.4, 3.2, z);
      const big = dome(x, z, -0.35, 7.5, 2.4, 2.2);
      return -0.12 + far * (eroded(x * 0.8 + 5.5, z * 0.8, o) * 0.55 + big * (0.7 + eroded(x + 8, z, o) * 0.75)) + side * eroded(x * 1.1 + 19, z * 1.1, o) * 0.42;
    } },
    ridges: { eye: 0.75, water: null, snowline: 9, height: (x, z, o) => {
      let best = -0.2;
      for (const [rz, base, amp, k] of [[2.6, 0.16, 0.3, 1], [4.2, 0.35, 0.45, 2], [6.4, 0.62, 0.7, 3], [9.4, 0.95, 1.1, 4]]) {
        const d = (z - rz) / (0.22 + rz * 0.085);
        if (d > 3 || d < -3) continue;
        const crest = base + (eroded(x * (1.15 - k * 0.12) + k * 17, rz * 0.3 + z * 0.35, o) - 0.62) * amp;
        best = Math.max(best, crest * Math.exp(-d * d * 0.7));
      }
      return best + (eroded(x * 3.1, z * 3.1, o - 3) - 0.6) * 0.05;
    } },
  };

  /*
   * 바다와 신비한 밤하늘. ripple이 있는 지형은 물을 파도 기울기로 계산한다.
   * sky는 [지평선, 가운데, 위] 색(src/scenery.ts의 TONES와 같게), moon은 해·달의 [가로, 지평선 위 높이] 화면 비율.
   */
  SCENES.coast = {
    eye: 0.24, water: 0, snowline: 9, horizon: 0.455, ripple: 1,
    height: (x, z, o) => {
      const head = dome(x, z, 0.88, 4.35, 0.5, 0.6), rock = dome(x, z, 0.5, 3.5, 0.13, 0.2), isle = dome(x, z, -2.3, 12.5, 1.1, 1.2);
      const crag = eroded(x * 3.2 + 7, z * 3.2, o);
      return -0.09 + head * (0.34 + crag * 0.5) + rock * (0.05 + crag * 0.3) + isle * (0.55 + eroded(x * 1.2 + 3, z * 1.2, o) * 0.9);
    },
    light: {
      morning: { sun: [1.5, 1.02, 0.74], sky: [0.34, 0.4, 0.64], haze: [214, 180, 190], dir: [-0.8, 0.34, -0.3] },
      day: { sun: [1.36, 1.28, 1.12], sky: [0.36, 0.52, 0.8], haze: [164, 204, 236], dir: [-0.6, 0.66, -0.4] },
      evening: { sun: [1.65, 0.8, 0.42], sky: [0.3, 0.25, 0.52], haze: [206, 126, 130], dir: [-0.86, 0.26, -0.15] },
      night: { sun: [0.3, 0.4, 0.66], sky: [0.08, 0.12, 0.28], haze: [34, 52, 98], dir: [-0.7, 0.55, -0.3] },
    },
    water_colors: {
      morning: { sky: [[246, 201, 189], [148, 143, 196], [51, 81, 143]], deep: [26, 48, 84], glint: [255, 226, 178], moon: [0.2, 0.09] },
      day: { sky: [[180, 219, 244], [58, 138, 214], [21, 83, 168]], deep: [8, 54, 92], glint: [255, 248, 224], moon: [0.2, 0.25] },
      evening: { sky: [[250, 158, 112], [124, 74, 134], [34, 42, 98]], deep: [26, 26, 62], glint: [255, 184, 108], moon: [0.2, 0.07] },
      night: { sky: [[44, 66, 118], [13, 24, 62], [3, 6, 22]], deep: [4, 12, 30], glint: [206, 224, 255], moon: [0.2, 0.2] },
    },
  };
  SCENES.aurora = {
    eye: 0.2, water: 0, snowline: 0.62, horizon: 0.52, ripple: 0.22,
    height: (x, z, o) => {
      const far = smooth(3.4, 6.4, z);
      const a = dome(x, z, -1.0, 7.6, 1.0, 1.2), b = dome(x, z, 0.85, 8.4, 1.1, 1.3), c = dome(x, z, 0.05, 10.5, 1.0, 1.2);
      const crag = eroded(x * 1.25 + 41, z * 1.25, o);
      return -0.14 + far * (eroded(x * 0.9 + 2.5, z * 0.9, o) * 0.34 + a * (0.5 + crag * 0.7) + b * (0.36 + crag * 0.6) + c * (0.3 + crag * 0.5));
    },
    light: {
      morning: { sun: [1.2, 0.86, 1.0], sky: [0.34, 0.34, 0.7], haze: [170, 140, 200], dir: [0.8, 0.4, -0.2] },
      day: { sun: [1.1, 1.08, 1.25], sky: [0.34, 0.44, 0.82], haze: [140, 160, 222], dir: [0.7, 0.6, -0.3] },
      evening: { sun: [1.25, 0.56, 0.86], sky: [0.26, 0.2, 0.6], haze: [128, 76, 150], dir: [0.85, 0.3, -0.15] },
      night: { sun: [0.3, 0.52, 0.66], sky: [0.07, 0.13, 0.3], haze: [30, 46, 92], dir: [0.7, 0.55, -0.2] },
    },
    water_colors: {
      morning: { sky: [[232, 176, 200], [110, 96, 176], [38, 40, 110]], deep: [30, 28, 72], glint: [255, 232, 214], moon: [0.8, 0.28], aurora: 0.3 },
      day: { sky: [[176, 172, 230], [82, 108, 188], [34, 52, 128]], deep: [20, 34, 82], glint: [240, 240, 255], moon: [0.8, 0.28], aurora: 0.2 },
      evening: { sky: [[206, 112, 160], [82, 46, 128], [24, 18, 74]], deep: [20, 12, 48], glint: [255, 214, 170], moon: [0.8, 0.28], aurora: 0.65 },
      night: { sky: [[38, 52, 108], [14, 16, 64], [4, 3, 26]], deep: [5, 6, 26], glint: [198, 236, 255], moon: [0.8, 0.28], aurora: 1 },
    },
  };

  const LIGHT = {
    morning: { sun: [1.5, 1.0, 0.72], sky: [0.34, 0.38, 0.62], haze: [190, 166, 196], dir: [0.82, 0.36, -0.2] },
    day: { sun: [1.35, 1.27, 1.1], sky: [0.36, 0.52, 0.78], haze: [150, 192, 232], dir: [0.7, 0.62, -0.3] },
    evening: { sun: [1.6, 0.82, 0.46], sky: [0.32, 0.27, 0.55], haze: [172, 112, 152], dir: [0.88, 0.28, -0.1] },
    night: { sun: [0.28, 0.36, 0.6], sky: [0.09, 0.12, 0.27], haze: [34, 44, 88], dir: [0.7, 0.55, -0.2] },
  };

  function draw(width, height, kind, time, weather) {
    const scene = SCENES[kind], lt = (scene.light ?? LIGHT)[time];
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const out = canvas.getContext("2d");
    const img = out.createImageData(width, height), px = img.data;
    const horizon = height * (scene.horizon ?? 0.625), focal = height * 0.92, zNear = 0.55, zFar = 15;
    const wet = weather === "rain", snowy = weather === "snow", cloudy = weather === "cloud";
    const sunPower = wet ? 0.28 : snowy ? 0.7 : cloudy ? 0.62 : 1;
    const ll = Math.hypot(...lt.dir), L = lt.dir.map((v) => v / ll);
    let haze = lt.haze;
    if (wet || cloudy || snowy) {
      const gray = (haze[0] + haze[1] + haze[2]) / 3, m = wet ? 0.6 : 0.35, up = snowy && time !== "night" ? 28 : 0;
      haze = haze.map((v) => v + (gray - v) * m + up);
    }
    const h = (x, z, o) => scene.height(x, z, o);
    const out3 = [0, 0, 0];

    /** 지형 한 점의 색 */
    function shade(x, z, y, dist) {
      const e = Math.max(0.011, dist * 0.0032), o = 8;
      const y0 = h(x, z, o);
      let nx = y0 - h(x + e, z, o), nz = y0 - h(x, z + e, o), ny = e;
      const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
      // 해를 가리는 산이 있으면 그늘
      let shadow = 1;
      for (let s = 0.08; s < 2.2; s *= 1.38) {
        const gap = y0 + L[1] * s - h(x + L[0] * s, z + L[2] * s, 4);
        shadow = Math.min(shadow, smooth(-0.05, 0.09, gap + 0.025));
        if (shadow <= 0) break;
      }
      const grain = fbm(x * 9, z * 9, 3), fine = noise(x * 70, z * 70);
      // 바위
      let r = 0.30 + grain * 0.16, g = 0.27 + grain * 0.13, b = 0.25 + grain * 0.11;
      const strata = noise(y0 * 38 + grain * 3, 7.3) * 0.12 - 0.06; r += strata; g += strata; b += strata;
      // 풀과 숲: 낮고 덜 가파른 곳
      const green = smooth(0.52, 0.8, ny + (grain - 0.45) * 0.45) * (1 - smooth(scene.snowline * 0.66, scene.snowline * 0.98, y0 + (grain - 0.45) * 0.5));
      const meadow = smooth(0.4, 0.62, fbm(x * 2.3 + 4, z * 2.3, 4));
      const gr = 0.05 + meadow * 0.085, gg = 0.165 + meadow * 0.115, gb = 0.09 + meadow * 0.01;
      const cover = kind === "ridges" ? Math.max(green, 0.9) : green;
      r += (gr - r) * cover; g += (gg - g) * cover; b += (gb - b) * cover;
      // 나무 하나하나의 밝고 어두움
      const trees = cover * (1 - meadow * 0.8);
      if (trees > 0.05) {
        const f = Math.min(1, 3.2 / dist);
        const crown = (noise(x * 38, z * 38) - 0.5) * 0.8 + (fine - 0.5) * 0.3;
        const m = 1 + crown * trees * f;
        r *= m; g *= m; b *= m;
      }
      // 눈
      let snow = 0;
      if (snowy) snow = smooth(0.4, 0.66, ny + (grain - 0.45) * 0.5 + (fine - 0.5) * 0.12) * (1 - trees * 0.38 * smooth(0.5, 0.68, noise(x * 38, z * 38)));
      else if (!wet) snow = smooth(scene.snowline - 0.08, scene.snowline + 0.14, y0 + (grain - 0.45) * 0.65) * smooth(0.28, 0.58, ny + (fine - 0.5) * 0.25);
      if (snow > 0) { r += (0.86 - r) * snow; g += (0.89 - g) * snow; b += (0.95 - b) * snow; }
      if (wet) { r *= 0.72; g *= 0.74; b *= 0.8; }

      const diffuse = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) * shadow * sunPower;
      const ambient = (0.55 + 0.45 * ny) * (wet ? 1.15 : 1.05);
      const bounce = Math.max(0, -nx * L[0] + 0.25) * 0.12;
      const lit = (c, i) => c * (lt.sun[i] * (diffuse * 1.25 + bounce * sunPower) + lt.sky[i] * ambient * 1.25);
      let cr = lit(r, 0), cg = lit(g, 1), cb = lit(b, 2);
      // 톤 보정
      cr = Math.pow(cr / (1 + cr * 0.18), 0.82) * 255;
      cg = Math.pow(cg / (1 + cg * 0.18), 0.82) * 255;
      cb = Math.pow(cb / (1 + cb * 0.18), 0.82) * 255;
      // 거리와 골짜기 안개
      const air = 1 - Math.exp(-Math.max(0, dist - 1.2) * (wet ? 0.15 : cloudy ? 0.095 : snowy ? 0.085 : 0.062));
      const pool = Math.exp(-Math.max(0, y0) * (kind === "ridges" ? 5.5 : 8)) * smooth(1.6, 4.5, dist) *
        (kind === "ridges" ? 0.85 : wet ? 0.75 : cloudy ? 0.55 : time === "morning" ? 0.55 : 0.22) * smooth(0.25, 0.65, fbm(x * 1.4 + 9, z * 1.4, 4) + 0.12);
      const fog = Math.min(0.97, air + pool * (1 - air));
      out3[0] = cr + (haze[0] - cr) * fog;
      out3[1] = cg + (haze[1] - cg) * fog;
      out3[2] = cb + (haze[2] - cb) * fog;
      return out3;
    }

    /** 파도 한 점: 기울기에 따라 하늘·산이 비치고, 해·달 쪽으로 빛길이 생긴다. */
    function ripples(col, row, rTop, reflect) {
      const w = scene.water_colors[time], depth = Math.max(0.0015, (row + 0.5 - horizon) / focal);
      const z = scene.eye / depth, x = ((col - width / 2) / focal) * z, calm = scene.ripple;
      let sx = 0, sz = 0;
      for (const [fx, fz, amp] of [[1.6, 2.6, 0.3], [5, 11, 0.26], [15, 32, 0.26], [44, 90, 0.2]]) {
        const fade = Math.min(1, 14 / (z * fz * 0.2)); // 먼 곳의 잔물결은 뭉개 얼룩을 막는다
        noised(x * fx + 3.1, z * fz);
        sx += ndx * amp * fade * 0.12 * calm;
        sz += ndy * amp * fade * 0.12 * calm;
      }
      if (wet) { sx += (noise(x * 40, z * 40) - 0.5) * 0.1; sz += (noise(x * 33 + 7, z * 33) - 0.5) * 0.1; }
      const up = Math.max(0.004, depth + sz * 0.9), side = sx * 0.9;
      // 비친 하늘색
      const v = Math.min(1, up * 3.2), a = v < 0.4 ? 0 : 1, t = v < 0.4 ? v / 0.4 : (v - 0.4) / 0.6;
      let c = [0, 1, 2].map((k) => w.sky[a][k] + (w.sky[a + 1][k] - w.sky[a][k]) * t);
      if (w.aurora && !wet) {
        const band = (center, wide) => Math.exp(-(((up - center - noise((x / z) * 9 + side * 6, 3) * 0.07) / wide) ** 2));
        const rays = 0.55 + 0.9 * noise((x / z + side) * 130, 11);
        const g1 = band(0.13, 0.045) * w.aurora * rays * (cloudy ? 0.4 : 0.8), g2 = band(0.23, 0.055) * w.aurora * rays * (cloudy ? 0.3 : 0.6);
        c = [c[0] + 120 * g2, c[1] + 160 * g1 + 40 * g2, c[2] + 90 * g1 + 150 * g2];
      }
      // 땅이 비치는 곳
      const src = Math.round(row + sz * focal * 0.05 * Math.min(1, depth * 9));
      const at = Math.round(Math.max(0, Math.min(height - 1, src)));
      if (reflect && at < rTop && (reflect[at * 3] || reflect[at * 3 + 1] || reflect[at * 3 + 2])) c = [0, 1, 2].map((k) => reflect[at * 3 + k]);
      // 비스듬히 볼수록(멀수록) 하늘이, 가까울수록 물속 색이 보인다
      const fresnel = 0.28 + 0.72 * Math.pow(1 - Math.min(1, depth * 2.4 + Math.abs(sz) * 0.8), 3);
      c = c.map((v, k) => w.deep[k] + (v - w.deep[k]) * fresnel);
      // 해·달 빛길
      const toward = (col / width - w.moon[0]) * (width / focal) + side * 0.55;
      const lane = Math.exp(-((toward / (0.016 + depth * 0.22)) ** 2));
      const spark = smooth(0.62, 0.84, noise(x * 55 + sx * 40, z * 120)) * 1.6 + smooth(0.52, 0.9, 0.5 + sz * 9) * 0.25;
      const light = lane * (0.1 + spark * 0.7) * Math.max(0.3, 1 - depth * 1.5) * (wet ? 0.08 : cloudy ? 0.35 : 1);
      const air = Math.max(0, 1 - depth * 28);
      return c.map((v, k) => {
        let out = v + (w.glint[k] - v) * Math.min(1, light);
        out += (haze[k] - out) * air * (wet ? 0.85 : 0.5);
        return wet || cloudy ? out * 0.9 : out;
      });
    }

    for (let col = 0; col < width; col++) {
      const sx = (col - width / 2) / focal;
      let top = height;           // 이 줄에서 이미 칠한 가장 높은 곳
      let rTop = 0;               // 물에 비친 모습이 칠해진 가장 낮은 곳
      const reflect = scene.water === null ? null : new Uint8ClampedArray(height * 3);
      const isWater = scene.water === null ? null : new Float32Array(height);
      let prev = null;
      for (let z = zNear; z < zFar; z += Math.max(0.006, z * 0.0042)) {
        const x = sx * z;
        let y = h(x, z, 6), water = false;
        if (scene.water !== null && y < scene.water) { y = scene.water; water = true; }
        const sy = horizon - ((y - scene.eye) / z) * focal;
        if (scene.water !== null && !water) {
          // 물에 비친 모습: 높이를 뒤집어 아래로 쌓는다
          const ry = Math.min(height, Math.ceil(horizon + ((y + scene.eye) / z) * focal));
          if (ry > rTop) {
            const c = shade(x, z, y, z);
            const from = scene.ripple ? Math.max(rTop, Math.floor(horizon + (scene.eye / z) * focal)) : Math.max(0, rTop);
            for (let row = from; row < ry; row++) reflect.set(c, row * 3);
            rTop = ry;
          }
        }
        if (sy < top) {
          const y1 = Math.max(0, Math.floor(sy));
          const edge = Math.ceil(top) - sy;
          let c;
          if (water) c = null;
          else c = shade(x, z, y, z).slice();
          for (let row = Math.min(height, Math.ceil(top)) - 1; row >= y1; row--) {
            const i = (row * width + col) * 4;
            const alpha = row === y1 ? Math.min(1, row + 1 - sy) : 1;
            if (water) { isWater[row] = z; px[i + 3] = 255; continue; }
            const t = prev && edge > 1 ? Math.min(1, Math.max(0, (top - row) / edge)) : 1;
            const wy = scene.eye + ((horizon - row) / focal) * z;
            const detail = 1 + ((noise(x * 22 + wy * 9, wy * 34) - 0.5) * 0.2 + (noise(x * 61, wy * 83) - 0.5) * 0.12) * Math.min(1, 4 / z);
            for (let k = 0; k < 3; k++) px[i + k] = (prev ? prev[k] + (c[k] - prev[k]) * t : c[k]) * detail;
            px[i + 3] = Math.max(px[i + 3], alpha * 255);
          }
          top = sy;
          prev = c;
        }
        if (top <= 0) break;
      }
      if (scene.ripple) {
        for (let row = Math.floor(horizon); row < height; row++) {
          const i = (row * width + col) * 4;
          if (!isWater[row] && px[i + 3] === 255) continue; // 땅
          const c = ripples(col, row, rTop, reflect);
          const alpha = px[i + 3] / 255;
          for (let k = 0; k < 3; k++) px[i + k] = !isWater[row] && alpha ? px[i + k] * alpha + c[k] * (1 - alpha) : c[k];
          px[i + 3] = 255;
        }
      } else if (scene.water !== null) {
        for (let row = Math.floor(horizon); row < height; row++) {
          const z = isWater[row];
          if (!z) continue;
          const depth = (row - horizon) / (height - horizon);
          const wave = noise(col * 0.025 / (depth + 0.12), 18 / (depth + 0.06)) - 0.5;
          const src = Math.min(height - 1, Math.max(0, Math.round(row + wave * 26 * depth)));
          const i = (row * width + col) * 4;
          const has = src < rTop && src >= 0 && (reflect[src * 3] || reflect[src * 3 + 1] || reflect[src * 3 + 2]);
          const sparkle = Math.max(0, wave - 0.2) * 120 * sunPower;
          for (let k = 0; k < 3; k++) {
            const base = has ? reflect[src * 3 + k] : haze[k] * 0.92;
            px[i + k] = base * (0.82 - depth * 0.35) + lt.sky[k] * 40 * depth + sparkle * lt.sun[k];
          }
          px[i + 3] = 255;
        }
      }
    }
    out.putImageData(img, 0, 0);
    return canvas;
  }
  /** 곶 위의 등대 — 해가 비치는 쪽을 밝게, 반대쪽을 어둡게 칠하고 물에도 비춘다. 불빛 위치를 돌려준다. */
  function lighthouse(canvas, time, weather) {
    const g = canvas.getContext("2d"), scene = SCENES.coast, lt = scene.light[time];
    const { width, height } = canvas, horizon = height * scene.horizon, focal = height * 0.92;
    const wx = 0.73, wz = 4.2, ground = scene.height(wx, wz, 8);
    const k = focal / wz, cx = width / 2 + wx * k, base = horizon - (ground - scene.eye) * k + 5;
    const tall = 0.52 * k, bottom = 0.052 * k, top = 0.033 * k;
    const dim = weather === "rain" ? 0.55 : weather === "cloud" ? 0.8 : 1;
    const tone = (rgb, amount) => `rgb(${rgb.map((v, i) => Math.round(Math.min(255, v * (lt.sun[i] * amount * dim + lt.sky[i] * 0.85)))).join()})`;
    const round = (rgb, left, right) => {
      const l = g.createLinearGradient(left, 0, right, 0);
      [[0, 0.62], [0.22, 0.86], [0.55, 0.45], [0.82, 0.1], [1, 0.03]].forEach(([at, amount]) => l.addColorStop(at, tone(rgb, amount)));
      return l;
    };
    const part = (rgb, y0, y1, w0, w1) => {
      g.fillStyle = round(rgb, cx - w0, cx + w0);
      g.beginPath();
      g.moveTo(cx - w0, y0);
      g.lineTo(cx - w1, y1);
      g.quadraticCurveTo(cx, y1 + w1 * 0.16, cx + w1, y1);
      g.lineTo(cx + w0, y0);
      g.quadraticCurveTo(cx, y0 + w0 * 0.34, cx - w0, y0);
      g.fill();
    };
    const white = [214, 208, 198], red = [150, 48, 52], dark = [44, 44, 56];
    const widthAt = (f) => bottom + (top - bottom) * f;
    // 관리동
    g.fillStyle = tone(white, 0.5);
    g.fillRect(cx + bottom * 0.5, base - tall * 0.13, bottom * 2.1, tall * 0.13);
    g.fillStyle = tone(red, 0.55);
    g.beginPath();
    g.moveTo(cx + bottom * 0.35, base - tall * 0.13);
    g.lineTo(cx + bottom * 1.55, base - tall * 0.21);
    g.lineTo(cx + bottom * 2.75, base - tall * 0.13);
    g.fill();
    part(white, base, base - tall, bottom, top);
    for (const [from, to] of [[0.2, 0.36], [0.58, 0.74]]) part(red, base - tall * from, base - tall * to, widthAt(from), widthAt(to));
    g.fillStyle = tone(dark, 0.4);
    for (const f of [0.1, 0.46, 0.83]) g.fillRect(cx - top * 0.35, base - tall * f - 8, 5, 9);
    // 전망대, 등실, 지붕
    const deck = base - tall;
    part(dark, deck + 3, deck - 5, top * 1.55, top * 1.55);
    g.strokeStyle = tone(dark, 0.5);
    g.lineWidth = 1.5;
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(cx + (i * top) / 2.1, deck - 5); g.lineTo(cx + (i * top) / 2.1, deck - 16); g.stroke(); }
    g.beginPath(); g.moveTo(cx - top * 1.5, deck - 16); g.lineTo(cx + top * 1.5, deck - 16); g.stroke();
    const lamp = deck - 5 - tall * 0.075;
    const lit = time === "night" || time === "evening" || weather === "rain";
    g.fillStyle = lit ? "#fff1b8" : tone([150, 180, 200], 0.6);
    g.fillRect(cx - top * 0.85, deck - 5 - tall * 0.15, top * 1.7, tall * 0.15);
    g.fillStyle = tone(dark, 0.4);
    for (const dx of [-0.85, -0.3, 0.25, 0.8]) g.fillRect(cx + top * dx, deck - 5 - tall * 0.15, 1.8, tall * 0.15);
    g.fillStyle = round(red, cx - top, cx + top);
    g.beginPath();
    g.moveTo(cx - top * 1.12, deck - 5 - tall * 0.15);
    g.quadraticCurveTo(cx, deck - 5 - tall * 0.31, cx + top * 1.12, deck - 5 - tall * 0.15);
    g.fill();
    g.fillStyle = tone(dark, 0.4);
    g.fillRect(cx - 1, deck - 5 - tall * 0.29, 2, tall * 0.06);
    if (lit) {
      const halo = g.createRadialGradient(cx, lamp, 0, cx, lamp, top * 5);
      halo.addColorStop(0, "rgba(255,236,170,.75)");
      halo.addColorStop(1, "rgba(255,236,170,0)");
      g.fillStyle = halo;
      g.fillRect(cx - top * 5, lamp - top * 5, top * 10, top * 10);
      // 불빛이 물에 길게 흔들린다
      for (let y = horizon + 40, i = 0; y < horizon + 190; y += 5, i++) {
        g.fillStyle = `rgba(255,226,150,${0.4 * (1 - i / 30)})`;
        const w = 5 + ((i * 37) % 17);
        g.fillRect(cx - w / 2 + Math.sin(i * 2.3) * 6, y, w, 1.8);
      }
    }
    return { x: cx / width, y: lamp / height };
  }

  return { draw, lighthouse };
})();
