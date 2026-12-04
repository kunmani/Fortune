/** 하늘(구름·해·달·별) WebGL 셰이더. */
export const SKY_FRAG = `
precision highp float;
uniform vec2 res; uniform float t, cover, wet, night;
uniform vec3 top, mid, low, lit, dark, sunC; uniform vec2 sunP;
uniform float hz, magic, glowing; // 지평선 높이, 신비한 밤하늘 여부, 오로라 세기
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
uniform sampler2D tex;
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return texture2D(tex, (i + f + .5)/256.).r; }
float fbm(vec2 p){ float v = 0., a = .5; for(int i = 0; i < 6; i++){ v += a*noise(p); p = mat2(1.6,1.2,-1.2,1.6)*p; a *= .5; } return v; }
float density(vec2 p, float drift){
  vec2 q = vec2(fbm(p + drift*.4), fbm(p + vec2(5.2, 1.3) - drift*.3));
  return fbm(p + 1.1*q + vec2(drift, 0.));
}
/* 구름 한 층: 해 쪽 밀도를 한 번 더 재서 밝은 가장자리와 그늘을 만든다 */
vec3 layer(vec3 col, vec2 uv, vec2 scale, float speed, float amount, float soft, float alpha){
  vec2 p = uv * scale; float d = density(p, t*speed);
  float th = 1. - amount;
  float body = smoothstep(th - soft*.3, th + soft, d + .12);
  vec2 toSun = normalize(sunP * vec2(res.x/res.y, 1.) - uv + .001);
  float d2 = density(p + toSun*.22, t*speed);
  float light = clamp((d - d2)*3.2 + .55, 0., 1.);
  vec3 c = mix(dark, lit, light);
  float near = exp(-length(uv - sunP*vec2(res.x/res.y,1.))*3.);
  c += sunC * near * (1. - body*.7) * .5 * (1. - wet);
  return mix(col, c, body * alpha);
}
/* 오로라 한 자락: 아래 가장자리가 밝고 위로 세로 결을 남기며 옅어진다 */
vec3 curtain(vec2 uv, float base, float seed, vec3 near, vec3 far){
  float x = uv.x*2.2 + seed*7.;
  float edge = base + (fbm(vec2(x*1.3 + t*.025, seed)) - .5)*.34;
  float h = uv.y - edge;
  float shape = smoothstep(-.018, .006, h) * exp(-max(h, 0.)*9.);
  float fold = x + fbm(vec2(x*2., t*.04 + seed))*1.6;
  float rays = .35 + 1.3*noise(vec2(fold*17. - t*.12, seed*3.)) * noise(vec2(fold*6. + t*.07, seed + 4.));
  float span = smoothstep(.28, .7, fbm(vec2(x*.9 - t*.018, seed + 9.)));
  return mix(near, far, smoothstep(0., .14, h)) * shape * rays * span;
}
vec3 sky(vec2 uv){
  float y = clamp((uv.y - hz) / (1. - hz), 0., 1.);
  vec3 col = mix(low, mid, smoothstep(.0, .55, y));
  col = mix(col, top, smoothstep(.45, 1., y));
  vec2 sp = sunP * vec2(res.x/res.y, 1.);
  float r = length(uv - sp);
  float clear = 1. - wet*.85;
  if (magic > .5) {
    // 은하수
    float along = uv.x*.78 + uv.y*.62, across = (uv.y - .8) + (uv.x - .22)*.8;
    float band = exp(-across*across*38.);
    float dust = fbm(vec2(along*7., across*15.));
    col += mix(vec3(.2,.3,.62), vec3(.55,.34,.66), fbm(vec2(along*3., 2.))) * band * smoothstep(.3, .75, dust) * .55 * glowing;
    vec2 g2 = uv*190.; float h2 = hash(floor(g2) + 17.);
    col += step(.972 - band*.05, h2) * smoothstep(.3, .05, length(fract(g2) - .5)) * (.35 + .35*sin(t*2. + h2*90.)) * glowing;
    vec2 g3 = uv*70.; float h3 = hash(floor(g3));
    col += step(.972, h3) * smoothstep(.2, .02, length(fract(g3) - .5)) * (.6 + .4*sin(t*1.3 + h3*80.)) * glowing;
    col += curtain(uv, hz + .17, 1., vec3(.12,.95,.62), vec3(.22,.28,.75)) * .85 * glowing;
    col += curtain(uv, hz + .27, 2., vec3(.2,.8,.85), vec3(.55,.2,.7)) * .65 * glowing;
    col += curtain(uv, hz + .12, 3., vec3(.75,.3,.72), vec3(.3,.15,.55)) * .5 * glowing;
    // 초승달
    float moon = smoothstep(.038, .034, r) * smoothstep(.03, .037, length(uv - sp - vec2(.02, .012)));
    col = mix(col, sunC, moon * clear);
    col += sunC * (exp(-r*16.)*.22 + exp(-r*4.)*.1) * clear;
  } else if (night > .5) {
    vec2 g = uv*90.; vec2 id = floor(g); float h = hash(id);
    float star = step(.965, h) * smoothstep(.22, .02, length(fract(g) - .5)) * (.6 + .4*sin(t*1.5 + h*80.));
    col += star * (1. - cover*.8) * smoothstep(.25, .7, y);
    float disc = smoothstep(.037, .033, r);
    float shade = fbm((uv - sp)*55.);
    col = mix(col, sunC * (.62 + .45*shade), disc * clear);
    col += sunC * (exp(-r*14.)*.35 + exp(-r*3.5)*.14) * clear;
  } else {
    col += sunC * (exp(-r*r*900.)*.9 + exp(-r*13.)*.4 + exp(-r*3.4)*.12) * clear;
    float a = atan(uv.y - sp.y, uv.x - sp.x);
    float rays = noise(vec2(a*9. + t*.05, 1.)) * noise(vec2(a*23. - t*.07, 4.));
    col += sunC * rays * exp(-r*2.8) * .24 * clear * (1. - cover*.6);
  }
  float asp = res.x/res.y;
  col = layer(col, uv, vec2(1.6, 4.6), .006, cover*.75, .34, .45);
  col = layer(col, uv, vec2(2.7, 4.2), .016, cover*.9, .2, .86 * smoothstep(.3, .55, y));
  return col;
}
void main(){
  vec2 st = gl_FragCoord.xy / res;
  vec3 col = sky(vec2(st.x*res.x/res.y, st.y));
  col = mix(col, vec3(dot(col, vec3(.3,.55,.15))) * vec3(.82,.9,1.02), wet*.45);
  col *= 1. - wet*.12;
  col *= 1. - .2*smoothstep(.45, .9, st.y);
  col += (hash(gl_FragCoord.xy) - .5) / 160.;
  gl_FragColor = vec4(col, 1.);
}
`;
