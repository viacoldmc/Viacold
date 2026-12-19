/* Glass mark — the Viacold logo as an object. The three blades of the official mark (left, right, sprout) are traced
   from the same vector paths the rest of the site uses and inflated into solid, smoked-emerald glass:
     · each blade is rasterised once, turned into a signed distance field, and the height of the glass over every point
       is an elliptical section scaled by the local half-width — round on the spine, razor-thin at the tips;
     · the mesh is a grid whose outer vertices are snapped onto the outline, so the silhouette is exact and anti-aliased;
     · render passes: back faces (normal + depth) → scene (backdrop and polished floor, glass screens, mirrored copies,
       the glass itself with Fresnel, two-surface refraction, dispersion, emerald absorption by thickness, and — when
       screens are present — a refracted look at what is behind it) → dust and bokeh → bloom → tone-mapping.
   Optional "panels" are thin glass screens that carry pictures; they hang in the same room, reflect on the same floor
   and can be blurred like out-of-focus glass, so the mark can sit among real work.
   WebGL2, no libraries. VC.glassmark.create(canvas, { panels: n }) → api, or null when WebGL2 is not available. */
(function (VC) {
  const K = 3.0 / 478.5;          // logo units → world units (the mark is 3 units tall)
  const CX = 224, CY = 239.25;    // centre of the mark in logo units
  const PPU = 1.5;                // distance-field texels per logo unit
  const PAD = 30;                 // margin around each blade, in logo units
  const CFG = { ratio: 0.78, cap: 30 };   // glass section: half-thickness = ratio × local half-width, never above cap

  /* bounding boxes of the three blades in logo units: x, y, w, h */
  const BLADES = [
    { key: 'left', bb: [1.6, 136.4, 220.9, 339.8] },
    { key: 'right', bb: [222.5, 131.3, 223.8, 345.7] },
    { key: 'top', bb: [222.0, 1.8, 217.6, 284.2] }
  ];

  const GLSL_COMMON = `
const float PI = 3.14159265359;
const float TAU = 6.28318530718;
`;

  /* ------------------------------------------------------------------ studio environment (shared) */
  const GLSL_ENV = `
uniform float uEnvRot;
uniform vec3 uSweepDir;
uniform float uSweepGain;
uniform float uGlow;
float rectL(vec3 d, vec3 c, vec3 up, vec2 hs, float soft) {
  float k = dot(d, c);
  if (k <= 0.0) return 0.0;
  vec3 r = normalize(cross(up, c));
  vec3 u = cross(c, r);
  vec2 p = vec2(dot(d, r), dot(d, u)) / k;
  vec2 q = abs(p) - hs;
  float m = max(q.x, q.y);
  return 1.0 - smoothstep(-soft, soft, m);
}
vec3 env(vec3 d0) {
  float cr = cos(uEnvRot), sr = sin(uEnvRot);
  vec3 d = vec3(cr * d0.x + sr * d0.z, d0.y, -sr * d0.x + cr * d0.z);
  vec3 col = mix(vec3(0.0025, 0.0075, 0.006), vec3(0.012, 0.040, 0.031), smoothstep(-0.25, 0.9, d.y));
  col += vec3(0.010, 0.095, 0.064) * (1.0 - smoothstep(-0.85, 0.0, d.y)) * 0.85 * uGlow;
  vec3 up = vec3(0.0, 1.0, 0.0);
  col += vec3(1.0, 0.95, 0.86) * 4.6 * rectL(d, normalize(vec3(-0.62, 0.66, 0.5)), up, vec2(0.50, 0.30), 0.22);
  col += vec3(0.80, 1.0, 0.93) * 12.0 * rectL(d, normalize(vec3(0.92, 0.10, 0.40)), up, vec2(0.030, 0.90), 0.032);
  col += vec3(0.62, 1.0, 0.84) * 14.0 * rectL(d, normalize(vec3(-0.50, 0.08, -0.86)), up, vec2(0.045, 1.0), 0.04);
  col += vec3(0.90, 1.0, 0.96) * 3.4 * rectL(d, normalize(vec3(0.15, 1.0, -0.12)), vec3(0.0, 0.0, 1.0), vec2(0.60, 0.22), 0.20);
  col += vec3(0.95, 1.0, 0.97) * 4.6 * rectL(d, normalize(vec3(-0.82, -0.02, 0.58)), up, vec2(0.34, 0.035), 0.03);
  col += vec3(1.0, 0.97, 0.9) * 2.6 * rectL(d, normalize(vec3(0.0, 0.18, 1.0)), up, vec2(0.62, 0.10), 0.16);
  col += vec3(0.90, 1.0, 0.97) * 5.5 * uSweepGain * rectL(d, uSweepDir, up, vec2(0.016, 1.4), 0.022);
  return col;
}
/* what a slightly rough floor shows of the same room: the big softbox and the strips, smeared into a glow */
vec3 envSoft(vec3 d0) {
  float cr = cos(uEnvRot), sr = sin(uEnvRot);
  vec3 d = vec3(cr * d0.x + sr * d0.z, d0.y, -sr * d0.x + cr * d0.z);
  vec3 col = mix(vec3(0.0025, 0.0075, 0.006), vec3(0.012, 0.040, 0.031), smoothstep(-0.25, 0.9, d.y));
  vec3 up = vec3(0.0, 1.0, 0.0);
  col += vec3(1.0, 0.95, 0.86) * 1.1 * rectL(d, normalize(vec3(-0.62, 0.66, 0.5)), up, vec2(0.50, 0.30), 0.7);
  col += vec3(0.80, 1.0, 0.93) * 0.55 * rectL(d, normalize(vec3(0.92, 0.10, 0.40)), up, vec2(0.10, 0.9), 0.55);
  col += vec3(0.62, 1.0, 0.84) * 0.6 * rectL(d, normalize(vec3(-0.50, 0.08, -0.86)), up, vec2(0.12, 1.0), 0.55);
  return col;
}
`;

  /* ------------------------------------------------------------------ blades */
  const GLSL_PROF = `
uniform vec2 uProf;   // ratio, cap
float prof(float d, float R) {
  R = max(R, 0.6);
  float x = clamp(d / R, 0.0, 1.0);
  float a = min(uProf.x * R, uProf.y);
  return a * sqrt(max(0.0, 1.0 - (1.0 - x) * (1.0 - x)));
}
`;

  const BLADE_VERT = `#version 300 es
precision highp float;
precision highp sampler2D;
layout(location = 0) in vec2 aUV;
uniform mat4 uProj, uView, uModel;
uniform sampler2D uSdf;
uniform vec4 uBox;        // left, top (logo units, relative to the blade centre), width, height
uniform float uSide, uMirror, uFloorY, uPpu;
out vec3 vViewPos;
out vec2 vUv;
out float vH;
${GLSL_PROF}
void main() {
  vec2 ts = 1.0 / vec2(textureSize(uSdf, 0));
  vec2 uv = aUV;
  vec2 s = textureLod(uSdf, uv, 0.0).rg;
  float d = s.x, R = s.y;
  if (d < 0.0) {
    /* outside the outline: slide the vertex onto it, so the silhouette is geometry (and gets multisampled) */
    float gx = textureLod(uSdf, uv + vec2(ts.x, 0.0), 0.0).r - textureLod(uSdf, uv - vec2(ts.x, 0.0), 0.0).r;
    float gy = textureLod(uSdf, uv + vec2(0.0, ts.y), 0.0).r - textureLod(uSdf, uv - vec2(0.0, ts.y), 0.0).r;
    vec2 g = vec2(gx, gy);
    float gl = length(g);
    if (gl > 1e-5) uv += (-d) * (g / gl) * ts * uPpu;
    d = 0.0;
  }
  float h = prof(d, R);
  vec3 pl = vec3(uBox.x + uv.x * uBox.z, uBox.y - uv.y * uBox.w, uSide * h) * ${(K).toFixed(8)};
  vec4 pw = uModel * vec4(pl, 1.0);
  vH = pw.y - uFloorY;
  if (uMirror > 0.5) pw.y = 2.0 * uFloorY - pw.y;
  vec4 vp = uView * pw;
  vViewPos = vp.xyz;
  vUv = uv;
  gl_Position = uProj * vp;
}`;

  const BLADE_COMMON = `
precision highp float;
precision highp sampler2D;
in vec3 vViewPos;
in vec2 vUv;
in float vH;
uniform sampler2D uSdf;
uniform mat4 uView;
uniform mat3 uRot;
uniform float uSide, uMirror, uPpu;
${GLSL_PROF}
/* the surface of the glass is z = ±h(d): the direction it leans comes from the field's own gradient and the slope of the
   section, taken analytically, so the shading stays clean right up to the rim */
vec3 bladeNormalView() {
  vec2 ts = 1.0 / vec2(textureSize(uSdf, 0));
  vec2 s = texture(uSdf, vUv).rg;
  float d = max(s.x, 0.0), R = max(s.y, 0.6);
  vec2 o = ts * 1.6;
  float dx = texture(uSdf, vUv + vec2(o.x, 0.0)).r - texture(uSdf, vUv - vec2(o.x, 0.0)).r;
  float dy = texture(uSdf, vUv + vec2(0.0, o.y)).r - texture(uSdf, vUv - vec2(0.0, o.y)).r;
  vec2 g = vec2(dx, -dy);
  float gl = length(g);
  g = gl > 1e-5 ? g / gl : vec2(0.0);
  float a = min(uProf.x * R, uProf.y);
  float xx = clamp(max(d, 0.45) / R, 0.0, 1.0);
  float hp = (a / R) * (1.0 - xx) / sqrt(max(1.0 - (1.0 - xx) * (1.0 - xx), 0.002));
  vec3 nl = normalize(vec3(-g * hp, uSide));
  vec3 nw = uRot * nl;
  if (uMirror > 0.5) nw.y = -nw.y;
  return normalize(mat3(uView) * nw);
}
`;

  const FRAG_BACK = `#version 300 es
${BLADE_COMMON}
uniform vec2 uNearFar;
out vec4 o;
void main() {
  if (texture(uSdf, vUv).r < -0.3) discard;
  vec3 n = bladeNormalView();
  float d = clamp((-vViewPos.z - uNearFar.x) / (uNearFar.y - uNearFar.x), 0.0, 1.0);
  float v = d * 65535.0;
  float hi = floor(v / 256.0);
  float lo = v - hi * 256.0;
  o = vec4(n.xy * 0.5 + 0.5, hi / 255.0, lo / 255.0);
}`;

  const FRAG_FRONT = `#version 300 es
${BLADE_COMMON}
#ifndef MIRROR
uniform sampler2D uBack;
#endif
#ifdef SCENE
uniform sampler2D uScene;
uniform float uSceneK, uSceneDepth;
uniform vec2 uTanFov, uShift;
#endif
uniform vec2 uRes;
uniform vec2 uNearFar;
uniform mat3 uInvView;
uniform float uFade;
out vec4 o;
${GLSL_COMMON}
${GLSL_ENV}
vec3 absorb(float d) { return exp(-vec3(4.4, 1.15, 2.3) * d * 3.4); }
#ifdef SCENE
vec3 sceneAt(vec3 r2, float thick, float dFront) {
  vec3 pe = vViewPos * (1.0 + thick / max(dFront, 0.1));
  float L = max(uSceneDepth + pe.z, 0.0) / max(-r2.z, 0.08);
  vec3 pt = pe + r2 * L;
  vec2 ndc = vec2(pt.x / (-pt.z) / uTanFov.x, pt.y / (-pt.z) / uTanFov.y) + uShift;
  return texture(uScene, clamp(ndc * 0.5 + 0.5, 0.002, 0.998)).rgb;
}
#endif
void main() {
  if (texture(uSdf, vUv).r < -0.3) discard;
  vec3 n = bladeNormalView();
  vec3 v = normalize(vViewPos);
  if (dot(n, v) > 0.0) n = -n;
  float cosT = clamp(dot(-v, n), 0.0, 1.0);
  float F = 0.045 + 0.955 * pow(1.0 - cosT, 5.0);
  vec3 refl = reflect(v, n);
  vec3 spec = env(uInvView * refl);
#ifdef MIRROR
  vec2 sd = texture(uSdf, vUv).rg;
  float tA = 2.0 * prof(max(sd.x, 0.0), sd.y) * ${(K).toFixed(8)} / max(cosT, 0.25);
  vec3 col = spec * F * 1.2 + vec3(0.075, 0.40, 0.27) * absorb(tA) * (1.0 - F) * 0.9;
  float a = uFade * 0.55 * (1.0 - smoothstep(0.0, 1.6, vH));
  o = vec4(col * a, a);
#else
  vec4 b = texture(uBack, gl_FragCoord.xy / uRes);
  vec3 nb = vec3(b.rg * 2.0 - 1.0, 0.0);
  nb.z = -sqrt(max(0.0, 1.0 - dot(nb.xy, nb.xy)));
  float dBack = ((b.b * 255.0 * 256.0 + b.a * 255.0) / 65535.0) * (uNearFar.y - uNearFar.x) + uNearFar.x;
  float dFront = -vViewPos.z;
  float thick = clamp(dBack - dFront, 0.012, 1.0);
  if (b.b > 0.999 && b.a > 0.999) thick = 0.1;
  vec3 iorV = vec3(1.478, 1.50, 1.524);
  vec3 trans = vec3(0.0);
  vec3 r2s[3];
  for (int k = 0; k < 3; k++) {
    vec3 r1 = refract(v, n, 1.0 / iorV[k]);
    vec3 r2 = refract(r1, -nb, iorV[k]);
    if (dot(r2, r2) < 0.5) r2 = reflect(r1, -nb);
    r2 = normalize(r2);
    r2s[k] = r2;
    vec3 e = env(uInvView * r2);
    trans[k] = e[k];
  }
#ifdef SCENE
  for (int k = 0; k < 3; k++) trans[k] += sceneAt(r2s[k], thick, dFront)[k] * uSceneK;
#endif
  trans *= absorb(thick);
  vec3 r1g = refract(v, n, 1.0 / 1.5);
  vec3 inner = env(uInvView * reflect(r1g, -nb)) * absorb(thick * 1.9) * (0.04 + 0.5 * pow(1.0 - abs(dot(r1g, nb)), 3.0));
  vec3 glow = vec3(0.006, 0.15, 0.095) * (1.0 - exp(-thick * 6.0)) * (0.30 + 0.70 * smoothstep(-0.6, 0.9, -nb.y * 0.5 + 0.4)) * uGlow;
  vec3 col = trans * (1.0 - F) + spec * F * 1.25 + inner + glow;
  o = vec4(col * uFade, uFade);
#endif
}`;

  /* ------------------------------------------------------------------ glass screens (panels) */
  const PANEL_VERT = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aUV;
uniform mat4 uProj, uView, uModel;
uniform vec2 uSize;
uniform float uMirror, uFloorY;
out vec2 vUv;
out vec3 vViewPos;
out vec3 vViewN;
out float vH;
void main() {
  vec4 pw = uModel * vec4((aUV - 0.5) * uSize, 0.0, 1.0);
  vec3 nw = mat3(uModel) * vec3(0.0, 0.0, 1.0);
  vH = pw.y - uFloorY;
  if (uMirror > 0.5) { pw.y = 2.0 * uFloorY - pw.y; nw.y = -nw.y; }
  vec4 vp = uView * pw;
  vViewPos = vp.xyz;
  vViewN = mat3(uView) * nw;
  vUv = aUV;
  gl_Position = uProj * vp;
}`;

  const PANEL_FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
in vec3 vViewPos;
in vec3 vViewN;
in float vH;
uniform sampler2D uTex;
uniform mat3 uInvView;
uniform vec2 uSize;
uniform float uLod, uAlpha, uBright, uTexAspect, uMirror;
out vec4 o;
${GLSL_COMMON}
${GLSL_ENV}
void main() {
  vec2 p = (vUv - 0.5) * uSize;
  vec2 hs = uSize * 0.5;
  float r = 0.075 * min(uSize.x, uSize.y);
  vec2 q = abs(p) - hs + r;
  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;      // < 0 inside, in world units
  float blur = clamp(uLod / 5.0, 0.0, 1.0);
  float soft = mix(0.004, 0.10, blur) * min(uSize.x, uSize.y);
  float a = 1.0 - smoothstep(-soft, soft * 0.4, sd);
  if (a < 0.003) discard;
  vec3 n = normalize(vViewN);
  vec3 v = normalize(vViewPos);
  bool back = dot(n, v) > 0.0;
  if (back) n = -n;
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  float pa = uSize.x / uSize.y;
  vec2 s = pa > uTexAspect ? vec2(1.0, uTexAspect / pa) : vec2(pa / uTexAspect, 1.0);
  uv = (uv - 0.5) * s + 0.5;
  vec3 c = textureLod(uTex, uv, uLod).rgb;
  c = pow(c, vec3(1.55)) * uBright;
  float cosT = clamp(dot(-v, n), 0.0, 1.0);
  float F = 0.04 + 0.96 * pow(1.0 - cosT, 5.0);
  vec3 spec = env(uInvView * reflect(v, n));
  /* a polished face: the picture, a soft sheen across it, the studio's reflection on top */
  float sheen = smoothstep(0.15, 0.95, vUv.x * 0.55 + vUv.y * 0.45);
  c *= 0.9 + 0.2 * sheen;
  c = c * (1.0 - 0.45 * F) + spec * F * 0.8 + spec * 0.05;
  float inside = -sd;
  float rim = 1.0 - smoothstep(0.0, 0.016 * min(uSize.x, uSize.y) + soft * 0.6, inside);
  c += vec3(0.50, 1.0, 0.84) * rim * (0.30 + 0.9 * sheen) * (1.0 - 0.7 * blur);
  if (back) c = vec3(0.012, 0.04, 0.03) + spec * F + vec3(0.2, 0.6, 0.45) * rim * 0.4;
  float al = a * uAlpha;
  if (uMirror > 0.5) al *= 0.5 * (1.0 - smoothstep(0.0, 2.4, vH));
  o = vec4(c * al, al);
}`;

  /* ------------------------------------------------------------------ full-screen helpers */
  const VERT_FS = `#version 300 es
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  /* backdrop + floor: a volume of dark emerald air with a soft glow behind the mark, and a polished floor with a green pool */
  const FRAG_BG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform mat3 uInvView;
uniform vec3 uEye;
uniform vec2 uTan;
uniform vec2 uShift;
uniform float uFloorY;
uniform float uTime;
uniform vec2 uCentre;
uniform float uPool;
out vec4 o;
${GLSL_COMMON}
${GLSL_ENV}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec2 ndc = vUv * 2.0 - 1.0;
  vec3 rv = normalize(vec3((ndc.x - uShift.x) * uTan.x, (ndc.y - uShift.y) * uTan.y, -1.0));
  vec3 rd = normalize(uInvView * rv);
  vec3 col = mix(vec3(0.0030, 0.0085, 0.0068), vec3(0.0115, 0.032, 0.026), smoothstep(-0.2, 0.6, rd.y));
  /* a wide, soft glow behind the piece, and a slower haze drifting through the room */
  vec2 q = (vUv - uCentre) * vec2(uTan.x / uTan.y, 1.0);
  col += vec3(0.020, 0.135, 0.090) * exp(-dot(q, q) * 3.2) * 0.34 * uGlow;
  col += vec3(0.075, 0.400, 0.270) * exp(-dot(q, q) * 13.0) * 1.0 * uGlow;
  float haze = 0.5 + 0.5 * noise(vec2(rd.x * 3.0 + uTime * 0.012, rd.y * 5.0 - uTime * 0.01));
  col += vec3(0.010, 0.040, 0.030) * haze * smoothstep(-0.1, 0.5, rd.y) * uGlow;
  if (rd.y < -0.0005) {
    float t = (uFloorY - uEye.y) / rd.y;
    vec3 fp = uEye + rd * t;
    float pool = exp(-dot(fp.xz, fp.xz) * 0.16);
    vec3 fl = vec3(0.004, 0.011, 0.0095);
    fl += vec3(0.016, 0.24, 0.16) * pool * uPool * uGlow;
    vec3 rr = reflect(rd, vec3(0.0, 1.0, 0.0));
    fl += envSoft(rr) * 0.05;
    float fog = 1.0 - exp(-t * 0.115);
    col = mix(fl, col * 1.15, clamp(fog, 0.0, 1.0) * 0.8);
  }
  o = vec4(col, 1.0);
}`;

  /* dust motes (and, when uBig is on, a few large soft discs close to the lens — bokeh) */
  const VERT_PTS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aP;
uniform mat4 uProj;
uniform mat4 uView;
uniform float uTime, uFloorY, uPx, uBig;
out float vA;
out float vS;
void main() {
  float t = uTime * (0.016 + 0.026 * aP.w) + aP.y * 7.0;
  vec3 p;
  p.x = (aP.x - 0.5) * 7.0 + sin(uTime * 0.19 + aP.z * 12.0) * 0.22;
  p.z = (aP.z - 0.5) * 6.0 + 0.6 + cos(uTime * 0.15 + aP.x * 10.0) * 0.22;
  p.y = uFloorY + fract(t) * 5.2;
  vec4 vp = uView * vec4(p, 1.0);
  gl_Position = uProj * vp;
  float depth = max(-vp.z, 0.5);
  float tw = 0.5 + 0.5 * sin(uTime * (0.8 + aP.w * 2.0) + aP.x * 40.0);
  float life = smoothstep(0.0, 0.12, fract(t)) * (1.0 - smoothstep(0.7, 1.0, fract(t)));
  if (uBig > 0.5) {
    gl_PointSize = (16.0 + 34.0 * aP.w) * uPx * (6.0 / depth);
    vA = (0.35 + 0.65 * tw) * life * (0.25 + 0.75 * aP.w);
  } else {
    gl_PointSize = max(1.0, (0.6 + 2.6 * aP.w) * uPx * (7.0 / depth));
    vA = (0.25 + 0.75 * tw) * life * (0.35 + 0.65 * aP.w);
  }
  vS = aP.w;
}`;
  const FRAG_PTS = `#version 300 es
precision highp float;
in float vA;
in float vS;
uniform float uGain, uBig;
out vec4 o;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float d = dot(c, c);
  if (d > 1.0) discard;
  float a;
  if (uBig > 0.5) a = (0.35 + 0.65 * smoothstep(0.35, 0.95, d)) * (1.0 - smoothstep(0.9, 1.0, d)) * vA * uGain * 0.07;
  else a = (1.0 - d) * (1.0 - d) * vA * uGain;
  o = vec4(mix(vec3(0.55, 1.0, 0.85), vec3(1.0, 0.98, 0.92), vS) * a, a);
}`;

  /* bloom: bright pass + separable blur at quarter resolution */
  const FRAG_BRIGHT = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uThr;
out vec4 o;
void main() {
  vec3 c = vec3(0.0);
  vec2 px = 1.0 / vec2(textureSize(uTex, 0));
  c += texture(uTex, vUv + px * vec2(-1.5, -1.5)).rgb;
  c += texture(uTex, vUv + px * vec2(1.5, -1.5)).rgb;
  c += texture(uTex, vUv + px * vec2(-1.5, 1.5)).rgb;
  c += texture(uTex, vUv + px * vec2(1.5, 1.5)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  float k = max(0.0, l - uThr) / max(l, 1e-4);
  o = vec4(c * k, 1.0);
}`;
  const FRAG_BLUR = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDir;
out vec4 o;
void main() {
  vec2 px = uDir / vec2(textureSize(uTex, 0));
  vec3 c = texture(uTex, vUv).rgb * 0.2270270270;
  c += (texture(uTex, vUv + px * 1.3846153846).rgb + texture(uTex, vUv - px * 1.3846153846).rgb) * 0.3162162162;
  c += (texture(uTex, vUv + px * 3.2307692308).rgb + texture(uTex, vUv - px * 3.2307692308).rgb) * 0.0702702703;
  o = vec4(c, 1.0);
}`;
  const FRAG_COMP = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomK;
uniform float uTime;
uniform float uExposure;
uniform float uVig;
out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main() {
  vec2 q = vUv - 0.5;
  float ca = dot(q, q) * 0.012;
  vec3 c;
  c.r = texture(uScene, vUv + q * ca).r;
  c.g = texture(uScene, vUv).g;
  c.b = texture(uScene, vUv - q * ca).b;
  vec3 bl = texture(uBloom, vUv).rgb;
  c += bl * uBloomK;
  c *= uExposure;
  c = aces(c);
  c = pow(c, vec3(0.94));
  c *= 1.0 - uVig * smoothstep(0.35, 0.95, length(q * vec2(1.05, 1.0)) * 1.25);
  c += (hash(vUv * 1531.0 + fract(uTime) * 97.0) - 0.5) / 170.0;
  o = vec4(c, 1.0);
}`;

  /* ------------------------------------------------------------------ small matrix helpers (column-major) */
  function perspective(fov, aspect, near, far, ox, oy) {
    const f = 1 / Math.tan(fov / 2);
    const m = new Float32Array(16);
    m[0] = f / aspect; m[5] = f;
    m[8] = -ox; m[9] = -oy;
    m[10] = (far + near) / (near - far); m[11] = -1;
    m[14] = (2 * far * near) / (near - far);
    return m;
  }
  function lookAt(eye, target, roll) {
    let fx = target[0] - eye[0], fy = target[1] - eye[1], fz = target[2] - eye[2];
    let l = Math.hypot(fx, fy, fz); fx /= l; fy /= l; fz /= l;
    let rx = -fz, ry = 0, rz = fx;
    l = Math.hypot(rx, ry, rz) || 1; rx /= l; ry /= l; rz /= l;
    let ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx;
    if (roll) {
      const c = Math.cos(roll), s = Math.sin(roll);
      const nrx = rx * c + ux * s, nry = ry * c + uy * s, nrz = rz * c + uz * s;
      const nux = -rx * s + ux * c, nuy = -ry * s + uy * c, nuz = -rz * s + uz * c;
      rx = nrx; ry = nry; rz = nrz; ux = nux; uy = nuy; uz = nuz;
    }
    const m = new Float32Array(16);
    m[0] = rx; m[4] = ry; m[8] = rz;
    m[1] = ux; m[5] = uy; m[9] = uz;
    m[2] = -fx; m[6] = -fy; m[10] = -fz;
    m[12] = -(rx * eye[0] + ry * eye[1] + rz * eye[2]);
    m[13] = -(ux * eye[0] + uy * eye[1] + uz * eye[2]);
    m[14] = fx * eye[0] + fy * eye[1] + fz * eye[2];
    m[15] = 1;
    return m;
  }
  function invRotT(v) { return new Float32Array([v[0], v[4], v[8], v[1], v[5], v[9], v[2], v[6], v[10]]); }
  function mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
    return o;
  }
  const trans = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const scaleM = (s) => new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]);
  const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
  const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
  const rotZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
  const rot3 = (m) => new Float32Array([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]);

  /* ------------------------------------------------------------------ distance field of a blade */
  function edt1d(f, n, d, v, z) {
    let k = 0;
    v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < n; q++) {
      let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      }
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      d[q] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
  }
  /* squared distance to the nearest "feature" pixel (feature = 0 in f), in place */
  function edt2d(f, w, h) {
    const n = Math.max(w, h);
    const col = new Float64Array(n), out = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let x = 0; x < w; x++) {
      for (let y = 0; y < h; y++) col[y] = f[y * w + x];
      edt1d(col, h, out, v, z);
      for (let y = 0; y < h; y++) f[y * w + x] = out[y];
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) col[x] = f[y * w + x];
      edt1d(col, w, out, v, z);
      for (let x = 0; x < w; x++) f[y * w + x] = out[x];
    }
  }
  function blurSep(a, w, h, rad, tmp, weights) {
    /* horizontal then vertical, with the given symmetric kernel (weights[0] is the centre) */
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = a[y * w + x] * weights[0];
        for (let k = 1; k <= rad; k++) {
          s += (a[y * w + Math.max(0, x - k)] + a[y * w + Math.min(w - 1, x + k)]) * weights[k];
        }
        tmp[y * w + x] = s;
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let s = tmp[y * w + x] * weights[0];
        for (let k = 1; k <= rad; k++) {
          s += (tmp[Math.max(0, y - k) * w + x] + tmp[Math.min(h - 1, y + k) * w + x]) * weights[k];
        }
        a[y * w + x] = s;
      }
    }
  }
  function kernel(sigma) {
    const rad = Math.max(1, Math.ceil(sigma * 2.5));
    const wts = new Float32Array(rad + 1);
    let sum = 0;
    for (let k = 0; k <= rad; k++) { wts[k] = Math.exp(-(k * k) / (2 * sigma * sigma)); sum += k ? 2 * wts[k] : wts[k]; }
    for (let k = 0; k <= rad; k++) wts[k] /= sum;
    return { rad, wts };
  }
  const tick = () => new Promise((r) => setTimeout(r, 0));

  /* Builds, in slices small enough not to stall an animation that is already running, the field of one blade:
     R = signed distance to the outline (logo units, positive inside), G = half-width of the blade at the nearest
     spine point (what the glass section is scaled by). */
  async function buildField(pathD, bb) {
    const bx = bb[0] - PAD, by = bb[1] - PAD;
    const w = Math.ceil((bb[2] + PAD * 2) * PPU), h = Math.ceil((bb[3] + PAD * 2) * PPU);
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    cx.setTransform(PPU, 0, 0, PPU, -bx * PPU, -by * PPU);
    cx.fillStyle = '#fff';
    cx.fill(new Path2D(pathD));
    const px = cx.getImageData(0, 0, w, h).data;
    const N = w * h;
    const inside = new Uint8Array(N);
    const fIn = new Float64Array(N), fOut = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      const on = px[i * 4 + 3] > 127;
      inside[i] = on ? 1 : 0;
      fIn[i] = on ? 1e12 : 0;      // distance to the nearest outside pixel
      fOut[i] = on ? 0 : 1e12;     // distance to the nearest inside pixel
    }
    await tick();
    edt2d(fIn, w, h);
    await tick();
    edt2d(fOut, w, h);
    await tick();
    const d = new Float32Array(N);
    for (let i = 0; i < N; i++) d[i] = inside[i] ? (Math.sqrt(fIn[i]) - 0.5) : -(Math.sqrt(fOut[i]) - 0.5);
    const tmp = new Float32Array(N);
    const k1 = kernel(1.1);
    blurSep(d, w, h, k1.rad, tmp, k1.wts);
    await tick();

    /* half-width of the blade along each steepest-ascent path of the distance: process pixels from deepest to shallowest */
    const R = new Float32Array(N);
    let dmax = 0;
    for (let i = 0; i < N; i++) if (d[i] > dmax) dmax = d[i];
    const BIN = 32;
    const nb = Math.ceil(dmax * BIN) + 2;
    const counts = new Int32Array(nb + 1);
    for (let i = 0; i < N; i++) if (d[i] > 0) counts[Math.min(nb, (d[i] * BIN) | 0)]++;
    const starts = new Int32Array(nb + 2);
    for (let b = nb; b >= 0; b--) starts[b] = (b === nb ? 0 : starts[b + 1] + counts[b + 1]);
    const order = new Int32Array(starts[0] + counts[0]);
    const fillp = starts.slice();
    for (let i = 0; i < N; i++) if (d[i] > 0) order[fillp[Math.min(nb, (d[i] * BIN) | 0)]++] = i;
    const done = new Uint8Array(N);
    for (let a = 0; a < order.length; a++) {
      const i = order[a];
      const x = i % w, y = (i / w) | 0;
      let best = -1, bd = -1, higher = false;
      for (let oy = -1; oy <= 1; oy++) {
        const yy = y + oy;
        if (yy < 0 || yy >= h) continue;
        for (let ox = -1; ox <= 1; ox++) {
          if (!ox && !oy) continue;
          const xx = x + ox;
          if (xx < 0 || xx >= w) continue;
          const j = yy * w + xx;
          if (d[j] > d[i]) { higher = true; if (done[j] && d[j] > bd) { bd = d[j]; best = j; } }
        }
      }
      R[i] = !higher || best < 0 ? d[i] : R[best];
      done[i] = 1;
      if ((a & 0x7fff) === 0x7fff) await tick();
    }
    /* smooth the half-width so neighbouring paths do not leave steps, keeping it zero outside the blade */
    const wgt = new Float32Array(N);
    for (let i = 0; i < N; i++) wgt[i] = d[i] > 0 ? 1 : 0;
    const k2 = kernel(3.2);
    blurSep(R, w, h, k2.rad, tmp, k2.wts);
    blurSep(wgt, w, h, k2.rad, tmp, k2.wts);
    for (let i = 0; i < N; i++) R[i] = d[i] > 0 && wgt[i] > 1e-3 ? Math.max(R[i] / wgt[i], d[i]) : 0;
    await tick();

    const data = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { data[i * 2] = d[i] / PPU; data[i * 2 + 1] = R[i] / PPU; }
    return { w, h, data, units: { w: w / PPU, h: h / PPU }, bx, by };
  }

  let supportCache = null;
  function supported() {
    if (supportCache != null) return supportCache;
    if (/[?&]nogl\b/.test(location.search)) return (supportCache = false);   // review: see the still-poster path
    try {
      const c = document.createElement('canvas');
      supportCache = !!c.getContext('webgl2') && typeof Path2D !== 'undefined';
    } catch (e) { supportCache = false; }
    return supportCache;
  }

  function create(canvas, opts) {
    opts = opts || {};
    /* default: the three blades of the official mark. opts.shapes = [{ key, d, bb }] builds other pieces of glass instead
       (d = SVG path in logo units, bb = its bounding box x, y, w, h); opts.centre = the point those coordinates are centred on */
    const shapes = opts.shapes || (VC.logo && VC.logo.parts ? BLADES.map((b) => ({ key: b.key, d: VC.logo.parts[b.key], bb: b.bb })) : null);
    const centre = opts.centre || [CX, CY];
    if (!supported() || !shapes) return null;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.keepBuffer });
    if (!gl) return null;
    const api = { ready: false, error: '', panelCount: 0 };
    const readyCbs = [];

    const extF = gl.getExtension('EXT_color_buffer_float');
    const extH = gl.getExtension('EXT_color_buffer_half_float');
    const hdr = !!(extF || extH);
    gl.getExtension('OES_texture_float_linear');
    const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const sceneFmt = hdr ? gl.RGBA16F : gl.RGBA8;
    const sceneType = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    const maxSamples = gl.getParameter(gl.MAX_SAMPLES) || 0;
    const samples = Math.min(4, maxSamples);
    const usesScene = !!(opts.panels || opts.refract);

    function compile(type, src, defs) {
      const s = gl.createShader(type);
      gl.shaderSource(s, defs ? src.replace(/(precision highp float;)/, '$1\n' + defs) : src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        api.error = gl.getShaderInfoLog(s) || 'shader error';
        console.warn('[viacold] glass shader:', api.error);
        return null;
      }
      return s;
    }
    function program(vs, fs, defs) {
      const v = compile(gl.VERTEX_SHADER, vs), f = compile(gl.FRAGMENT_SHADER, fs, defs);
      if (!v || !f) return null;
      const p = gl.createProgram();
      gl.attachShader(p, v); gl.attachShader(p, f);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { api.error = gl.getProgramInfoLog(p) || 'link error'; console.warn('[viacold] glass link:', api.error); return null; }
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
      return { p, u };
    }

    const P = {
      back: program(BLADE_VERT, FRAG_BACK),
      front: program(BLADE_VERT, FRAG_FRONT, usesScene ? '#define SCENE 1' : ''),
      mirror: program(BLADE_VERT, FRAG_FRONT, '#define MIRROR 1'),
      panel: opts.panels ? program(PANEL_VERT, PANEL_FRAG) : { p: null, u: {} },
      bg: program(VERT_FS, FRAG_BG),
      pts: program(VERT_PTS, FRAG_PTS),
      bright: program(VERT_FS, FRAG_BRIGHT),
      blur: program(VERT_FS, FRAG_BLUR),
      comp: program(VERT_FS, FRAG_COMP)
    };
    if (Object.values(P).some((x) => !x)) return null;

    /* motes + a quad for the panels + the empty VAO for full-screen triangles */
    const NP = 260, NB = 16;
    const rr = VC.rng(91);
    const pdata = new Float32Array(NP * 4);
    for (let i = 0; i < NP * 4; i++) pdata[i] = rr();
    const bdata = new Float32Array(NB * 4);
    for (let i = 0; i < NB * 4; i++) bdata[i] = rr();
    const vaoPts = gl.createVertexArray();
    gl.bindVertexArray(vaoPts);
    const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, pdata, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    const vaoBig = gl.createVertexArray();
    gl.bindVertexArray(vaoBig);
    const bb2 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bb2); gl.bufferData(gl.ARRAY_BUFFER, bdata, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    const vaoQuad = gl.createVertexArray();
    gl.bindVertexArray(vaoQuad);
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const vaoFs = gl.createVertexArray();
    gl.bindVertexArray(null);

    /* the blades: fields → textures → meshes (built in the background; the first frame waits for them) */
    const blades = [];
    async function buildBlades() {
      for (const b of shapes) {
        const f = await buildField(b.d, b.bb);
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, f.w, f.h, 0, gl.RG, gl.FLOAT, f.data);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        /* grid: one vertex every two texels; keep the cells that touch the blade */
        const step = 2;
        const nx = Math.ceil((f.w - 1) / step), ny = Math.ceil((f.h - 1) / step);
        const gx = nx + 1, gy = ny + 1;
        const verts = new Float32Array(gx * gy * 2);
        const dd = new Float32Array(gx * gy);
        for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) {
          const tx = Math.min(f.w - 1, i * step), ty = Math.min(f.h - 1, j * step);
          const k = j * gx + i;
          verts[k * 2] = (tx + 0.5) / f.w; verts[k * 2 + 1] = (ty + 0.5) / f.h;
          dd[k] = f.data[(ty * f.w + tx) * 2];
        }
        const front = [], back = [];
        const keep = -step / PPU * 1.2;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const a = j * gx + i, b2 = a + 1, c = a + gx, e = c + 1;
          if (Math.max(dd[a], dd[b2], dd[c], dd[e]) < keep) continue;
          front.push(a, c, b2, b2, c, e);
          back.push(a, b2, c, b2, e, c);
        }
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        const ibF = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibF); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(front), gl.STATIC_DRAW);
        const ibB = gl.createBuffer();
        const bcx = b.bb[0] + b.bb[2] / 2, bcy = b.bb[1] + b.bb[3] / 2;
        blades.push({
          key: b.key, tex, vao, ibF, ibB, back: new Uint32Array(back), nF: front.length, nB: back.length,
          box: [f.bx - bcx, bcy - f.by, f.units.w, f.units.h],       // left, top (relative to centre, y up), width, height
          home: [(bcx - centre[0]) * K, (centre[1] - bcy) * K, 0]
        });
        gl.bindVertexArray(vao);
        const last = blades[blades.length - 1];
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibB); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, last.back, gl.STATIC_DRAW);
        last.back = null;
        gl.bindVertexArray(null);
        await tick();
      }
      api.blades = blades.map((b) => ({ key: b.key, home: b.home.slice() }));
      api.ready = true;
      readyCbs.splice(0).forEach((f) => { try { f(api); } catch (e) { console.warn(e); } });
    }

    /* panel textures */
    const panelTex = [];
    api.addPanelImage = function (src) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      const w = src.naturalWidth || src.videoWidth || src.width || 1, h = src.naturalHeight || src.videoHeight || src.height || 1;
      panelTex.push({ t, aspect: w / h });
      api.panelCount = panelTex.length;
      return panelTex.length - 1;
    };

    /* targets */
    let W = 2, H = 2;
    const T = {};
    function tex(w, h, fmt, type, internal) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, fmt, type, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    function fbo(color, depthRB) {
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
      if (depthRB) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRB);
      return f;
    }
    function free() {
      Object.keys(T).forEach((k) => {
        const o = T[k];
        if (o instanceof WebGLTexture) gl.deleteTexture(o);
        else if (o instanceof WebGLFramebuffer) gl.deleteFramebuffer(o);
        else if (o instanceof WebGLRenderbuffer) gl.deleteRenderbuffer(o);
        delete T[k];
      });
    }
    function depthRB(w, h, ms) {
      const r = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, r);
      if (ms) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH_COMPONENT24, w, h);
      else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      return r;
    }
    function resize(w, h) {
      W = Math.max(2, w | 0); H = Math.max(2, h | 0);
      canvas.width = W; canvas.height = H;
      free();
      T.backTex = tex(W, H, gl.RGBA, gl.UNSIGNED_BYTE, gl.RGBA8);
      T.backDepth = depthRB(W, H, 0);
      T.back = fbo(T.backTex, T.backDepth);
      T.sceneTex = tex(W, H, gl.RGBA, sceneType, sceneFmt);
      T.sceneRes = fbo(T.sceneTex, null);
      T.ms = 0;
      if (samples > 1) {
        try {
          T.msColor = gl.createRenderbuffer();
          gl.bindRenderbuffer(gl.RENDERBUFFER, T.msColor);
          gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, sceneFmt, W, H);
          T.msDepth = depthRB(W, H, samples);
          T.sceneMS = gl.createFramebuffer();
          gl.bindFramebuffer(gl.FRAMEBUFFER, T.sceneMS);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.msColor);
          gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.msDepth);
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) T.ms = samples;
        } catch (e) { T.ms = 0; }
      }
      if (!T.ms) {
        T.sceneDepth = depthRB(W, H, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.sceneRes);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.sceneDepth);
      }
      const bw = Math.max(2, W >> 2), bh = Math.max(2, H >> 2);
      T.bw = bw; T.bh = bh;
      T.bloomA = tex(bw, bh, gl.RGBA, sceneType, sceneFmt); T.fA = fbo(T.bloomA, null);
      T.bloomB = tex(bw, bh, gl.RGBA, sceneType, sceneFmt); T.fB = fbo(T.bloomB, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    const set1f = (pr, n, v) => { if (pr.u[n] != null) gl.uniform1f(pr.u[n], v); };

    /* state: { time, fade, glow, floor, motes, bokeh, floorY, bloom, exposure, vignette, centre:[x,y], pool,
                cam:{d, el, az, fov, ox, oy, roll, target}, env:{rot, sweepAz, sweepGain}, yaw,
                blades:[{pos:[x,y,z], rot:[x,y,z], scale, alpha}], sceneK, sceneDepth,
                panels:[{tex, pos, rot, size:[w,h], alpha, lod, bright}] } */
    function bladeModel(st, i) {
      const bl = blades[i], s = (st.blades && st.blades[i]) || {};
      const pos = s.pos || [0, 0, 0], rot = s.rot || [0, 0, 0], sc = s.scale != null ? s.scale : 1;
      const R = mul(rotY(st.yaw || 0), mul(rotZ(rot[2]), mul(rotY(rot[1]), rotX(rot[0]))));
      const M = mul(rotY(st.yaw || 0), mul(trans(bl.home[0] + pos[0], bl.home[1] + pos[1], bl.home[2] + pos[2]),
        mul(mul(rotZ(rot[2]), mul(rotY(rot[1]), rotX(rot[0]))), scaleM(sc))));
      return { M, R3: rot3(R), alpha: s.alpha != null ? s.alpha : 1 };
    }

    function draw(st) {
      if (!api.ready) return;
      const cam = st.cam;
      const asp = W / H;
      const fov = cam.fov;
      const near = 0.5, far = 40;
      const proj = perspective(fov, asp, near, far, cam.ox || 0, cam.oy || 0);
      const el = cam.el, az = cam.az || 0;
      const tg = cam.target || [0, 0, 0];
      const eye = [tg[0] + cam.d * Math.sin(az) * Math.cos(el), tg[1] + cam.d * Math.sin(el), tg[2] + cam.d * Math.cos(az) * Math.cos(el)];
      const view = lookAt(eye, tg, cam.roll || 0);
      const inv = invRotT(view);
      const floorY = st.floorY != null ? st.floorY : -1.64;
      const e = st.env || {};
      const sweepDir = (() => { const a = e.sweepAz || 0; const x = Math.sin(a) * 0.95, z = Math.cos(a) * 0.95, y = 0.12; const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; })();
      const fade = st.fade != null ? st.fade : 1;
      const floorK = st.floor != null ? st.floor : 1;
      const panels = (st.panels || []).filter((p) => p.alpha > 0.002 && panelTex[p.tex]);
      const mods = blades.map((_, i) => bladeModel(st, i));

      function envU(pr) {
        set1f(pr, 'uEnvRot', e.rot || 0);
        if (pr.u.uSweepDir) gl.uniform3fv(pr.u.uSweepDir, sweepDir);
        set1f(pr, 'uSweepGain', e.sweepGain || 0);
        set1f(pr, 'uGlow', st.glow != null ? st.glow : 1);
      }
      function bladeU(pr, b, m) {
        gl.uniformMatrix4fv(pr.u.uProj, false, proj);
        gl.uniformMatrix4fv(pr.u.uView, false, view);
        gl.uniformMatrix4fv(pr.u.uModel, false, m.M);
        gl.uniformMatrix3fv(pr.u.uRot, false, m.R3);
        gl.uniform4fv(pr.u.uBox, b.box);
        gl.uniform2f(pr.u.uProf, CFG.ratio, CFG.cap);
        set1f(pr, 'uFloorY', floorY);
        set1f(pr, 'uPpu', PPU);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, b.tex);
        gl.uniform1i(pr.u.uSdf, 2);
      }
      function drawBlades(pr, mirror, alphaK) {
        for (let i = 0; i < blades.length; i++) {
          const b = blades[i], m = mods[i];
          if (m.alpha * alphaK < 0.002) continue;
          gl.bindVertexArray(b.vao);
          bladeU(pr, b, m);
          set1f(pr, 'uMirror', mirror ? 1 : 0);
          if (pr.u.uFade != null) set1f(pr, 'uFade', fade * m.alpha * alphaK);
          set1f(pr, 'uSide', 1);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ibF);
          gl.drawElements(gl.TRIANGLES, b.nF, gl.UNSIGNED_INT, 0);
          set1f(pr, 'uSide', -1);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.ibB);
          gl.drawElements(gl.TRIANGLES, b.nB, gl.UNSIGNED_INT, 0);
        }
      }
      function panelU(pr, p, mirror) {
        const model = mul(trans(p.pos[0], p.pos[1], p.pos[2]), mul(rotY((p.rot || [0, 0, 0])[1]), mul(rotX((p.rot || [0, 0, 0])[0]), rotZ((p.rot || [0, 0, 0])[2]))));
        gl.uniformMatrix4fv(pr.u.uModel, false, model);
        gl.uniform2f(pr.u.uSize, p.size[0], p.size[1]);
        set1f(pr, 'uLod', p.lod || 0);
        set1f(pr, 'uAlpha', p.alpha * (st.panelFade != null ? st.panelFade : 1));
        set1f(pr, 'uBright', p.bright != null ? p.bright : 1);
        set1f(pr, 'uTexAspect', panelTex[p.tex].aspect);
        set1f(pr, 'uMirror', mirror ? 1 : 0);
        gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, panelTex[p.tex].t);
        gl.uniform1i(pr.u.uTex, 3);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      function drawPanels(list, mirror) {
        if (!list.length || !P.panel.p) return;
        gl.useProgram(P.panel.p);
        gl.bindVertexArray(vaoQuad);
        gl.uniformMatrix4fv(P.panel.u.uProj, false, proj);
        gl.uniformMatrix4fv(P.panel.u.uView, false, view);
        gl.uniformMatrix3fv(P.panel.u.uInvView, false, inv);
        set1f(P.panel, 'uFloorY', floorY);
        envU(P.panel);
        for (const p of list) panelU(P.panel, p, mirror);
      }
      /* far to near, split into what sits behind the glass and what sits in front of it */
      const depthOf = (p) => view[2] * p.pos[0] + view[6] * p.pos[1] + view[10] * p.pos[2] + view[14];
      const sorted = panels.map((p) => ({ p, z: depthOf(p) })).sort((a, b) => a.z - b.z);
      const dMark = view[14];
      const behind = sorted.filter((o) => o.z <= dMark).map((o) => o.p);
      const infront = sorted.filter((o) => o.z > dMark).map((o) => o.p);

      gl.disable(gl.BLEND);
      gl.viewport(0, 0, W, H);

      /* 1 · back faces */
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.back);
      gl.clearColor(0.5, 0.5, 1, 1);
      gl.clearDepth(1);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
      gl.useProgram(P.back.p);
      gl.uniform2f(P.back.u.uNearFar, near, far);
      drawBlades(P.back, false, 1);

      /* 2 · scene: backdrop, floor, mirrored copies */
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms ? T.sceneMS : T.sceneRes);
      gl.clearColor(0, 0, 0, 1);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      gl.useProgram(P.bg.p);
      gl.bindVertexArray(vaoFs);
      gl.uniformMatrix3fv(P.bg.u.uInvView, false, inv);
      gl.uniform3fv(P.bg.u.uEye, eye);
      gl.uniform2f(P.bg.u.uTan, Math.tan(fov / 2) * asp, Math.tan(fov / 2));
      gl.uniform2f(P.bg.u.uShift, cam.ox || 0, cam.oy || 0);
      set1f(P.bg, 'uFloorY', floorY);
      set1f(P.bg, 'uTime', st.time);
      set1f(P.bg, 'uPool', st.pool != null ? st.pool : 0.95);
      gl.uniform2fv(P.bg.u.uCentre, st.centre || [0.5, 0.5]);
      envU(P.bg);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      if (floorK > 0.01) {
        gl.disable(gl.CULL_FACE);
        drawPanels(behind.concat(infront), true);
        gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT);
        gl.useProgram(P.mirror.p);
        gl.uniformMatrix3fv(P.mirror.u.uInvView, false, inv);
        gl.uniform2f(P.mirror.u.uNearFar, near, far);
        gl.uniform2f(P.mirror.u.uRes, W, H);
        envU(P.mirror);
        drawBlades(P.mirror, true, floorK);
        gl.disable(gl.DEPTH_TEST);
      }
      /* the screens behind the glass */
      gl.disable(gl.CULL_FACE);
      drawPanels(behind, false);

      /* what the glass will look through */
      if (usesScene && T.ms) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.sceneMS);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.sceneRes);
        gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.sceneMS);
      }

      /* the glass */
      gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
      gl.useProgram(P.front.p);
      gl.uniformMatrix3fv(P.front.u.uInvView, false, inv);
      gl.uniform2f(P.front.u.uNearFar, near, far);
      gl.uniform2f(P.front.u.uRes, W, H);
      envU(P.front);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.backTex);
      gl.uniform1i(P.front.u.uBack, 0);
      if (usesScene) {
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.ms ? T.sceneTex : T.backTex);
        gl.uniform1i(P.front.u.uScene, 1);
        set1f(P.front, 'uSceneK', T.ms ? (st.sceneK != null ? st.sceneK : 1) : 0);
        set1f(P.front, 'uSceneDepth', st.sceneDepth != null ? st.sceneDepth : cam.d + 4);
        gl.uniform2f(P.front.u.uTanFov, Math.tan(fov / 2) * asp, Math.tan(fov / 2));
        gl.uniform2f(P.front.u.uShift, cam.ox || 0, cam.oy || 0);
      }
      drawBlades(P.front, false, 1);

      /* screens in front of it, then dust and bokeh */
      gl.disable(gl.CULL_FACE); gl.depthMask(false);
      gl.disable(gl.DEPTH_TEST);
      drawPanels(infront, false);
      const motes = st.motes == null ? 1 : st.motes;
      if (motes > 0.01) {
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.useProgram(P.pts.p);
        gl.uniformMatrix4fv(P.pts.u.uProj, false, proj);
        gl.uniformMatrix4fv(P.pts.u.uView, false, view);
        set1f(P.pts, 'uTime', st.time); set1f(P.pts, 'uFloorY', floorY);
        set1f(P.pts, 'uPx', Math.max(1, H / 700));
        set1f(P.pts, 'uGain', motes * 0.9);
        set1f(P.pts, 'uBig', 0);
        gl.bindVertexArray(vaoPts);
        gl.drawArrays(gl.POINTS, 0, NP);
        const bokeh = st.bokeh == null ? 1 : st.bokeh;
        if (bokeh > 0.01) {
          set1f(P.pts, 'uBig', 1);
          set1f(P.pts, 'uGain', bokeh);
          gl.bindVertexArray(vaoBig);
          gl.drawArrays(gl.POINTS, 0, NB);
        }
      }
      gl.disable(gl.BLEND);
      gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);

      if (T.ms) {
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.sceneMS);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.sceneRes);
        gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      }

      /* 3 · bloom */
      gl.bindVertexArray(vaoFs);
      gl.viewport(0, 0, T.bw, T.bh);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.fA);
      gl.useProgram(P.bright.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.sceneTex);
      gl.uniform1i(P.bright.u.uTex, 0);
      set1f(P.bright, 'uThr', st.bloomThr != null ? st.bloomThr : 1.5);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(P.blur.p);
      gl.uniform1i(P.blur.u.uTex, 0);
      for (let k = 0; k < 2; k++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.fB);
        gl.bindTexture(gl.TEXTURE_2D, T.bloomA);
        gl.uniform2f(P.blur.u.uDir, 1.6 + k * 1.4, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.fA);
        gl.bindTexture(gl.TEXTURE_2D, T.bloomB);
        gl.uniform2f(P.blur.u.uDir, 0, 1.6 + k * 1.4);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      /* 4 · to the screen */
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(P.comp.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.sceneTex);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.bloomA);
      gl.uniform1i(P.comp.u.uScene, 0); gl.uniform1i(P.comp.u.uBloom, 1);
      set1f(P.comp, 'uBloomK', st.bloom != null ? st.bloom : 0.7);
      set1f(P.comp, 'uTime', st.time);
      set1f(P.comp, 'uExposure', st.exposure != null ? st.exposure : 1);
      set1f(P.comp, 'uVig', st.vignette != null ? st.vignette : 0.55);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
    }

    /* where each panel of a state lands on the screen, in CSS pixels of a w × h box, with the same camera draw() uses:
       [{ ok, z, pts: [top-left, top-right, bottom-right, bottom-left] }] in the order of st.panels (z = distance from the eye).
       Used to lay real links over the glass. */
    api.project = function (st, w, h) {
      const cam = st.cam, asp = W / H;
      const proj = perspective(cam.fov, asp, 0.5, 40, cam.ox || 0, cam.oy || 0);
      const el = cam.el, az = cam.az || 0, tg = cam.target || [0, 0, 0];
      const eye = [tg[0] + cam.d * Math.sin(az) * Math.cos(el), tg[1] + cam.d * Math.sin(el), tg[2] + cam.d * Math.cos(az) * Math.cos(el)];
      const view = lookAt(eye, tg, cam.roll || 0);
      const vp = mul(proj, view);
      return (st.panels || []).map((p) => {
        const r = p.rot || [0, 0, 0];
        const m = mul(vp, mul(trans(p.pos[0], p.pos[1], p.pos[2]), mul(rotY(r[1]), mul(rotX(r[0]), rotZ(r[2])))));
        const hw = p.size[0] / 2, hh = p.size[1] / 2;
        const pts = [];
        let ok = true;
        for (const c of [[-hw, hh], [hw, hh], [hw, -hh], [-hw, -hh]]) {
          const cw = m[3] * c[0] + m[7] * c[1] + m[15];
          if (cw <= 0.05) { ok = false; break; }
          const nx = (m[0] * c[0] + m[4] * c[1] + m[12]) / cw, ny = (m[1] * c[0] + m[5] * c[1] + m[13]) / cw;
          pts.push([(nx * 0.5 + 0.5) * w, (0.5 - ny * 0.5) * h]);
        }
        return { ok, z: -(view[2] * p.pos[0] + view[6] * p.pos[1] + view[10] * p.pos[2] + view[14]), pts };
      });
    };
    api.resize = resize;
    api.draw = draw;
    api.hdr = hdr;
    api.samples = () => T.ms;
    api.onReady = (f) => { if (api.ready) f(api); else readyCbs.push(f); };
    api.lost = false;
    canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); api.ready = false; api.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { api.lost = false; resize(W, H); buildBlades(); });
    resize(canvas.width || 2, canvas.height || 2);
    buildBlades().catch((err) => { api.error = String(err); console.warn('[viacold] glass mark:', err); });
    return api;
  }

  VC.glassmark = { create, supported, cfg: CFG };
})((window.VIACOLD = window.VIACOLD || {}));
