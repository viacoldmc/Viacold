/* Plant — the jade plant of the cover, in front of the brand word.
   The plant is a picture (assets/img/hero/plant-v2.webp: polished dark-emerald blades with a cream edge of light, on black; the
   sparser first one is still at plant.webp). It is cut
   out of its black at load, in the browser: a blade's brightness is its opacity, and the dark body of each blade, which is as black
   as the room, is found by flooding in from the borders and keeping whatever the flood cannot reach. So the plant stands in front of
   the glass screens as a real object and does not drag a black rectangle with it.
   It is drawn by a small WebGL2 shader that moves it: it grows from its base on entry, a wind runs up the blades (nothing moves at
   the base, the tips move most), the blades breathe open and closed, the plant leans toward the cursor and the edge light flares
   near it, and now and then a glint of light runs across the edges. Without WebGL2 (or with ?nogl) the same picture is drawn on a
   2D canvas in thin strips that sway in the same way.
   API (the same as the painted plant it replaces): create(canvas) → { ready, onReady(cb), layout(w, h, dpr, stage), draw(dt, t, time, ptr),
   settle(t, time, ptr), clear() }; ptr = { x, y (−1…1, y up), on }. */
(function (VC) {
  const { clamp, lerp, ease } = VC;
  const SRC = 'assets/img/hero/plant-v2.webp';
  const IW = 1672, IH = 941;                  // the picture
  const BASE = [0.52, 0.98];                  // where the blades meet, as a fraction of the picture
  const CORE = [25, 1655];                    // the plant spans these columns of the picture
  const TIP = [0.57, 0.63];                   // how far down the brand word's line the tallest blade reaches: [desktop, phone]. Lower number = higher plant, more of the word covered
  const CUT = [0.22, 0.12];                   // how far past the bottom of the cover the plant may run, in cover heights: it is set low and cropped, so it does not fill the screen
  const TIP_X = [1122, 1096];                 // the column of the picture that goes on the O–L space: [desktop, phone] (a little left of that blade's point moves the plant right)
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------------------------------------------------------------- cutting the plant out of its black */
  function prepare(img) {
    const w = img.naturalWidth, h = img.naturalHeight;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, w, h);
    const d = px.data;
    const sw = w >> 2, sh = h >> 2, n = sw * sh;
    const v = new Float32Array(n);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      let s = 0;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const p = ((y * 4 + j) * w + x * 4 + i) * 4; s += Math.max(d[p], d[p + 1], d[p + 2]); }
      v[y * sw + x] = s / 16;
    }
    const solid = new Uint8Array(n);
    for (let i = 0; i < n; i++) solid[i] = v[i] > 14 ? 1 : 0;
    /* flood in from the borders through everything that is not plant: what it cannot reach is the plant (dark bodies included) */
    const outside = new Uint8Array(n), stack = new Int32Array(n);
    let sp = 0;
    const push = (i) => { if (!solid[i] && !outside[i]) { outside[i] = 1; stack[sp++] = i; } };
    for (let x = 0; x < sw; x++) { push(x); push((sh - 1) * sw + x); }
    for (let y = 0; y < sh; y++) { push(y * sw); push(y * sw + sw - 1); }
    while (sp) {
      const i = stack[--sp], x = i % sw, y = (i / sw) | 0;
      if (x > 0) push(i - 1); if (x < sw - 1) push(i + 1); if (y > 0) push(i - sw); if (y < sh - 1) push(i + sw);
    }
    /* a cell in from the edge, then softened: the rim of light has its own opacity, so nothing is lost, and no black fringe is left */
    const body = new Uint8Array(n);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const i = y * sw + x;
      body[i] = !outside[i] && x > 0 && x < sw - 1 && y > 0 && y < sh - 1 && !outside[i - 1] && !outside[i + 1] && !outside[i - sw] && !outside[i + sw] ? 255 : 0;
    }
    const soft = new Uint8Array(n);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      let s = 0, k = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const xx = x + i, yy = y + j;
        if (xx >= 0 && xx < sw && yy >= 0 && yy < sh) { s += body[yy * sw + xx]; k++; }
      }
      soft[y * sw + x] = s / k;
    }
    return { canvas: c, data: d, w, h, sw, sh, body: soft };
  }

  /* the same cut-out as a plain picture with transparency, for the 2D fallback */
  function straight(p) {
    const { w, h, data: d, sw, sh, body } = p;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    const out = g.createImageData(w, h), o = out.data;
    for (let y = 0; y < h; y++) {
      const fy = Math.min(sh - 1, y / 4), y0 = fy | 0, y1 = Math.min(sh - 1, y0 + 1), ty = fy - y0;
      for (let x = 0; x < w; x++) {
        const fx = Math.min(sw - 1, x / 4), x0 = fx | 0, x1 = Math.min(sw - 1, x0 + 1), tx = fx - x0;
        const b = ((body[y0 * sw + x0] * (1 - tx) + body[y0 * sw + x1] * tx) * (1 - ty) + (body[y1 * sw + x0] * (1 - tx) + body[y1 * sw + x1] * tx) * ty) / 255;
        const i = (y * w + x) * 4, r = d[i], gg = d[i + 1], bb = d[i + 2];
        const a = Math.max(Math.max(r, gg, bb) / 255, b);
        if (a < 0.004) { o[i + 3] = 0; continue; }
        o[i] = Math.min(255, r / a); o[i + 1] = Math.min(255, gg / a); o[i + 2] = Math.min(255, bb / a); o[i + 3] = a * 255;
      }
    }
    g.putImageData(out, 0, 0);
    return c;
  }

  /* ---------------------------------------------------------------- the shader */
  const VS = `#version 300 es
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
  const FS = `#version 300 es
precision highp float;
uniform sampler2D uImg, uBody;
uniform vec2 uRes, uOrigin, uImgSize;
uniform float uScale, uTime, uReveal, uPtrOn, uSweep, uGain;
uniform vec2 uPtr, uLean;
out vec4 o;
const vec2 B = vec2(${BASE[0]}, ${BASE[1]});
/* Catmull-Rom (bicubic) in four taps: the picture is enlarged on tall screens, and bilinear would soften the edges of light */
vec4 cubic(sampler2D tex, vec2 uv, vec2 size) {
  vec2 p = uv * size - 0.5, i = floor(p), f = fract(p);
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 s0 = w0 + w1, s1 = w2 + w3;
  vec2 a = (i - 1.0 + w1 / s0 + 0.5) / size, b = (i + 1.0 + w3 / s1 + 0.5) / size;
  return s0.y * (s0.x * texture(tex, vec2(a.x, a.y)) + s1.x * texture(tex, vec2(b.x, a.y)))
       + s1.y * (s0.x * texture(tex, vec2(a.x, b.y)) + s1.x * texture(tex, vec2(b.x, b.y)));
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = (px - uOrigin) / (uImgSize * uScale);
  float e = 1.0 - pow(1.0 - clamp(uReveal, 0.0, 1.0), 3.0);
  /* growth: the plant opens out of its base */
  vec2 q = uv - B;
  q = vec2(q.x / mix(0.45, 1.0, e), q.y / mix(0.3, 1.0, e));
  vec2 s = B + q;
  float h = clamp((B.y - s.y) / 0.85, 0.0, 1.0);
  /* wind runs up the blades; the base does not move */
  float w = sin(uTime * 0.55 + s.y * 4.0 + s.x * 2.5) * 0.6 + sin(uTime * 1.25 + s.y * 8.0 - s.x * 3.0) * 0.22;
  float dx = 0.0085 * w * pow(h, 1.4) + uLean.x * 0.03 * h * h;
  dx += (s.x - B.x) * 0.022 * sin(uTime * 0.45) * h * h;        // the blades breathe open and closed
  float dy = uLean.y * 0.012 * h * h + abs(s.x - B.x) * 0.012 * sin(uTime * 0.45 + 1.3) * h;
  s -= vec2(dx, dy);
  vec4 t = cubic(uImg, s, uImgSize);
  vec2 e1 = 0.9 / uImgSize;                                      // and a light unsharp mask on top, to bring the edges back
  vec3 bl = (texture(uImg, s + vec2(e1.x, 0.0)).rgb + texture(uImg, s - vec2(e1.x, 0.0)).rgb + texture(uImg, s + vec2(0.0, e1.y)).rgb + texture(uImg, s - vec2(0.0, e1.y)).rgb) * 0.25;
  t.rgb = max(t.rgb + (t.rgb - bl) * 0.45, 0.0);
  float lum = dot(t.rgb, vec3(0.3, 0.59, 0.11));
  float rim = smoothstep(0.22, 0.7, lum);
  float body = smoothstep(0.01, 0.25, lum);
  /* light: a glint that runs across the edges, and a flare where the cursor is */
  float band = exp(-pow((s.x + s.y * 0.45 - uSweep) * 6.0, 2.0));
  vec3 c = t.rgb;
  c += vec3(1.0, 0.95, 0.8) * rim * band * uGain * 0.85 + vec3(0.05, 0.2, 0.14) * body * band * uGain * 0.4;
  float pd = length((s - uPtr) * vec2(1.78, 1.0));
  float pf = exp(-pd * pd * 12.0) * uPtrOn;
  c += vec3(1.0, 0.96, 0.84) * rim * pf * 0.55 + vec3(0.05, 0.22, 0.15) * body * pf * 0.3;
  c *= 1.0 + 0.05 * sin(uTime * 0.8);
  float a = max(max(max(t.r, t.g), t.b), texture(uBody, s).r);
  a = max(a, max(max(c.r, c.g), c.b));
  /* the front of the growth, and the borders of the picture */
  float front = mix(-0.2, 1.35, e);
  float vis = (1.0 - smoothstep(front - 0.2, front, h)) * smoothstep(0.0, 0.12, uReveal);
  float f = smoothstep(0.0, 0.018, s.x) * smoothstep(1.0, 0.982, s.x) * smoothstep(0.0, 0.012, s.y) * smoothstep(1.0, 0.988, s.y);
  /* what seats the plant in the scene: its foot sinks into the dark of the room, and it throws a soft shadow on whatever is behind
     it (above all, on the letters of the brand word) */
  c *= mix(0.3, 1.0, smoothstep(0.0, 0.2, gl_FragCoord.y / uRes.y));   // measured on the cover, not the picture: the picture's own foot is cropped
  float sh = 0.0;
  for (int k = 0; k < 8; k++) {
    float an = float(k) * 0.7854;
    sh += texture(uBody, s - vec2(0.011, 0.016) + vec2(cos(an) * 0.009, sin(an) * 0.016)).r;
  }
  sh *= 0.085 * (1.0 - a);
  o = vec4(c, a + sh) * vis * f;
}`;

  function glProgram(gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  /* ---------------------------------------------------------------- the plant on a canvas */
  function create(canvas) {
    const params = new URLSearchParams(location.search);
    let gl = null;
    if (!params.has('nogl')) { try { gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); } catch (e) { gl = null; } }
    const ctx2d = gl ? null : canvas.getContext('2d');
    if (!gl && !ctx2d) return null;

    const api = { ready: false, mode: gl ? 'webgl2' : '2d' };
    const readyCbs = [];
    let W = 2, H = 2, dpr = 1, ox = 0, oy = 0, sc = 1;
    let prog = null, U = null, texImg = null, texBody = null, rgba = null;
    const ptr = { x: 0, y: 0, on: 0 };

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const prep = prepare(img);
      if (gl) {
        try {
          prog = glProgram(gl);
          U = {}; ['uImg', 'uBody', 'uRes', 'uOrigin', 'uImgSize', 'uScale', 'uTime', 'uReveal', 'uPtrOn', 'uSweep', 'uGain', 'uPtr', 'uLean'].forEach((k) => { U[k] = gl.getUniformLocation(prog, k); });
          gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
          texImg = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texImg);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, prep.canvas);
          [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
          texBody = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texBody);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, prep.sw, prep.sh, 0, gl.RED, gl.UNSIGNED_BYTE, prep.body);
          [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        } catch (e) { console.warn('plant: shader failed', e); return; }
      } else {
        rgba = straight(prep);
      }
      api.ready = true;
      readyCbs.splice(0).forEach((f) => { try { f(api); } catch (e) { console.warn(e); } });
    };
    img.onerror = () => console.warn('plant: picture missing');
    img.src = SRC;

    api.onReady = (cb) => { if (api.ready) cb(api); else readyCbs.push(cb); };

    /* where the picture sits on the cover: low, running past the bottom edge, with the points of the blades crossing the lower part
       of the brand word, with the tallest one going up the space between the O and the L (over the O it would
       read as Ø or Q). Both come from stage.word, measured on the page. */
    api.layout = (w, h, d, stage) => {
      W = w; H = h; dpr = d;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const narrow = VC.isNarrow();
      const coreW = CORE[1] - CORE[0], coreC = (CORE[0] + CORE[1]) / 2;
      const word = stage && stage.word;
      const tip = word ? word.top + word.height * TIP[narrow ? 1 : 0] : H * 0.46;
      const foot = H * (1 + CUT[narrow ? 1 : 0]);
      sc = Math.min(Math.max(foot - tip, H * 0.25) / IH, W * (narrow ? 2.6 : 1.75) / coreW);
      const cx = narrow ? W * 0.5 : stage && stage.cx ? stage.cx + W * 0.04 : W * 0.54;
      ox = word && word.gap != null ? word.gap - TIP_X[narrow ? 1 : 0] * sc : cx - coreC * sc;
      oy = Math.max(tip - 12 * sc, H * 1.02 - IH * sc);   // the tallest point stays on the word even when the width caps the size; never a gap under the plant
    };

    /* pointer: eased, so the plant leans and lets go like something with weight */
    function follow(dt, p) {
      const tx = p ? p.x : 0, ty = p ? p.y : 0, to = p ? (p.on || 0) : 0;
      if (dt > 0) { const k = 1 - Math.exp(-dt * 3.2); ptr.x += (tx - ptr.x) * k; ptr.y += (ty - ptr.y) * k; ptr.on += (to - ptr.on) * (1 - Math.exp(-dt * 4)); }
      else { ptr.x = tx; ptr.y = ty; ptr.on = to; }
    }

    function sweepAt(t, time) {
      let u = -1;
      if (t < 7) u = (t - 2.2) / 3.2;
      else u = (((time - 7) % 9.5) + 9.5) % 9.5 / 3.2;
      if (u < 0 || u > 1) return { pos: -1, gain: 0 };
      return { pos: lerp(-0.5, 1.7, ease.inOut(u)), gain: Math.sin(Math.PI * u) };
    }

    function render(t, time) {
      const reveal = clamp((t - 0.12) / 2.7, 0, 1);
      if (gl) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(prog);
        const sw = sweepAt(t, time);
        const px = (ptr.x * 0.5 + 0.5) * W, py = (0.5 - ptr.y * 0.5) * H;
        gl.uniform1i(U.uImg, 0); gl.uniform1i(U.uBody, 1);
        gl.uniform2f(U.uRes, canvas.width, canvas.height);
        gl.uniform2f(U.uOrigin, ox * dpr, oy * dpr);
        gl.uniform2f(U.uImgSize, IW, IH);
        gl.uniform1f(U.uScale, sc * dpr);
        gl.uniform1f(U.uTime, time);
        gl.uniform1f(U.uReveal, reveal);
        gl.uniform1f(U.uPtrOn, ptr.on);
        gl.uniform1f(U.uSweep, sw.pos); gl.uniform1f(U.uGain, sw.gain);
        gl.uniform2f(U.uPtr, (px - ox) / (IW * sc), (py - oy) / (IH * sc));
        gl.uniform2f(U.uLean, ptr.x * ptr.on, ptr.y * ptr.on);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      } else {
        const c = ctx2d;
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
        c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        const e = 1 - Math.pow(1 - reveal, 3);
        const bx = ox + BASE[0] * IW * sc, by = oy + BASE[1] * IH * sc;
        c.globalAlpha = sstep(0, 0.12, reveal);
        const strip = 6, kx = lerp(0.45, 1, e), ky = lerp(0.3, 1, e);
        for (let y = 0; y < IH; y += strip) {
          const hh = clamp((BASE[1] * IH - y) / (0.85 * IH), 0, 1);
          const wv = (Math.sin(time * 0.55 + (y / IH) * 4 + 1.6) * 0.6 + Math.sin(time * 1.25 + (y / IH) * 8 - 2) * 0.22) * 0.0085 + ptr.x * ptr.on * 0.03 * hh;
          const dxp = wv * Math.pow(hh, 1.4) * IW * sc;
          const sy = by + (oy + y * sc - by) * ky;
          const sh = Math.max(1, strip * sc * ky + 0.6);
          c.drawImage(rgba, 0, y, IW, strip, (bx + (ox - bx) * kx + dxp) * dpr, sy * dpr, IW * sc * kx * dpr, sh * dpr);
        }
        c.globalAlpha = 1;
      }
    }

    api.draw = (dt, t, time, p) => { if (!api.ready) return; follow(dt, p); render(t, time); };
    api.settle = (t, time, p) => { if (!api.ready) return; follow(0, p); render(t, time); };
    api.clear = () => { if (gl) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } else { ctx2d.setTransform(1, 0, 0, 1, 0, 0); ctx2d.clearRect(0, 0, canvas.width, canvas.height); } };
    return api;
  }

  VC.plant = { create };
})((window.VIACOLD = window.VIACOLD || {}));
