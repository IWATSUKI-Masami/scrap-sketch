// 鉛筆スケッチ風の後処理シェーダー。
// 普通に描いた 3D 画面（色 tC と深度 tD）を受け取り、1 枚の板に貼って次の処理をする。
//   1. 深度の 2 階微分と色の勾配から輪郭線を抽出する
//   2. 明るさに応じて、斜線ハッチングを最大 3 方向重ねる
//   3. 紙の粒（ノイズ）と、色を薄く残した「淡彩」を合成する
//   4. 1 秒に 6 回だけ変わるノイズで線をわずかに揺らし、手描きらしさを出す

export const SKETCH_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`;

export const SKETCH_FRAG = /* glsl */ `
uniform sampler2D tC, tD;
uniform vec2 res;
uniform float t, near, far, dpr;
varying vec2 vUv;

// 深度バッファの値を、カメラからの実際の距離に変換する
float ld(vec2 uv) {
  float z = texture2D(tD, uv).x * 2. - 1.;
  return 2. * near * far / (far + near - z * (far - near));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float lum(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
// v の値に沿って縞を作る。w が大きいほど線が太い
float hatch(float v, float w) {
  float s = abs(sin(v * 3.14159));
  return 1. - smoothstep(w * .55, w + .02, s);
}

void main() {
  vec2 px = 1. / res;
  float boil = floor(t * 6.); // 線の揺れは 1 秒に 6 回だけ更新
  vec2 wob = vec2(noise(vUv * 35. + boil * 1.7), noise(vUv * 35. + boil * 1.7 + 9.)) - .5;
  vec2 uv = vUv + wob * px * 2.2 * dpr;
  vec3 c = texture2D(tC, uv).rgb;
  float L = lum(c);

  // 1. 輪郭線：深度の 2 階微分（面の折れ目）と、色の勾配（模様の境目）
  float d = ld(uv);
  vec2 ox = vec2(px.x, 0.) * dpr, oy = vec2(0., px.y) * dpr;
  float lap = abs(ld(uv + ox) + ld(uv - ox) - 2. * d) + abs(ld(uv + oy) + ld(uv - oy) - 2. * d);
  float de = smoothstep(.015, .05, lap / d);
  float gx = lum(texture2D(tC, uv + ox).rgb) - lum(texture2D(tC, uv - ox).rgb);
  float gy = lum(texture2D(tC, uv + oy).rgb) - lum(texture2D(tC, uv - oy).rgb);
  float ce = smoothstep(.14, .32, length(vec2(gx, gy)));
  float edge = max(de, ce * .8) * (.75 + .25 * noise(gl_FragCoord.xy * .3 / dpr + boil));

  // 2. ハッチング：暗いところほど方向の違う斜線を重ねる
  vec2 q = gl_FragCoord.xy / dpr + wob * 5.;
  float n = noise(q * .015) * 2.;
  float ink = 0.;
  ink += hatch((q.x + q.y) / 7. + n, clamp((.78 - L) * 1.5, 0., .55)) * .6;
  ink += hatch((q.x - q.y) / 6. + n, clamp((.52 - L) * 1.8, 0., .55)) * .6;
  ink += hatch(q.y / 4.5 + n * .5, clamp((.3 - L) * 2.2, 0., .6)) * .55;

  // 3. 紙と淡彩
  vec2 fc = gl_FragCoord.xy / dpr;
  float grain = noise(fc * .8) * .05 + noise(fc * .04) * .06 + noise(fc * vec2(.01, .3)) * .03;
  vec3 paper = vec3(.93, .89, .80) - grain;
  vec3 wash = mix(vec3(L), c, .6) * 1.3;
  vec3 col = paper * mix(vec3(1.), clamp(wash, 0., 1.2), .72);
  col = mix(col, vec3(.19, .15, .12), clamp(ink * .55 + edge * .9, 0., .95));
  gl_FragColor = vec4(col, 1.);
}`;
