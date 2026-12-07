/* The bent edges of the case row, drawn with WebGL2.

   Two passes, every frame the row moves:
   1. the cards near the screen edges are drawn as rounded pictures (each card's own video,
      its current frame, so the edge is always live) into an offscreen picture of the row,
      with mipmaps so it can be blurred cheaply;
   2. that picture is drawn back through a "glass rim": towards each side the row is pulled
      wider (more and more, like an exponential lens), taller (a flare), blurrier and
      smeared sideways, the colours split a little, and a soft coloured halo follows the
      flare's outline. The middle of the screen is left to the real cards (the DOM).

   All lengths in the shaders are in the canvas' own 0…1 space. */

export const EDGE = {
  zone: 0.84, // where the bend starts (0 = middle, 1 = screen edge), at rest
  zoneSpeed: 0.14, // the bend reaches further in while the row moves
  stretch: 2, // how hard the edge pulls the row wider
  flare: 0.62, // how much taller it gets at the very edge
  flarePow: 1.8,
  split: 0, // no colour split: the rim stays in greys, no rainbow fringe
  blur: 4.6, // mip levels of blur at the very edge
  smear: 0.14,
  vivid: 0, // no extra colour towards the edge (greys only)
  halo: 0.9,
  haloWidth: 0.2,
  haloHue: (52 * Math.PI) / 180,
  // the rim glows in soft greys (a warm charcoal fading into white), whatever the picture's colours
  tint: [0.4, 0.39, 0.37] as [number, number, number],
  tintMix: 1,
  seamPx: 64, // the real cards fade into the drawn ones over this many pixels
  introMs: 700,
  heightFactor: 2.8, // the canvas is this many cards tall, so the flare has room
};

const CARD_VS = `#version 300 es
in vec2 corner;
uniform vec2 centre, size, view;
out vec2 uv;
void main() {
  uv = corner + 0.5;
  vec2 px = centre + corner * size;
  gl_Position = vec4(px / view * 2.0 - 1.0, 0.0, 1.0);
}`;

const CARD_FS = `#version 300 es
precision highp float;
uniform sampler2D pic;
uniform vec2 size;
uniform float radius, picAspect, ready, span, anchor;
in vec2 uv;
out vec4 outColor;
void main() {
  // a rounded rectangle, its edge smoothed by one screen pixel
  vec2 p = (uv - 0.5) * size;
  vec2 q = abs(p) - (0.5 * size - radius);
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  float px = max(fwidth(dist), 1e-5);
  float inside = 1.0 - smoothstep(-px, px, dist);
  // the picture covers the card (or, with span < 1, only part of it from the anchored side,
  // its last pixels dragged out over the rest), cropped if its shape differs
  vec2 at = uv;
  at.x = anchor < 0.5 ? uv.x / span : 1.0 - (1.0 - uv.x) / span;
  float cardAspect = size.x * span / size.y;
  vec2 fit = picAspect > cardAspect ? vec2(cardAspect / picAspect, 1.0) : vec2(1.0, picAspect / cardAspect);
  vec3 c = mix(vec3(1.0), texture(pic, clamp((at - 0.5) * fit + 0.5, 0.0, 1.0)).rgb, ready);
  outColor = vec4(c * inside, inside);
}`;

const FULL_VS = `#version 300 es
in vec2 corner;
out vec2 uv;
void main() {
  uv = corner + 0.5;
  gl_Position = vec4(corner * 2.0, 0.0, 1.0);
}`;

const RIM_FS = `#version 300 es
precision highp float;
uniform sampler2D row;
uniform float zone, pull, flare, flarePow, split, blur, smear, vividness, halo, haloWidth, haloHue, reveal, seam, tintMix;
uniform vec3 tint;
in vec2 uv;
out vec4 outColor;

// where on the flat row a point of the bent edge looks: t is 0 where the bend starts, 1 at the edge
vec2 lens(float y, float t, float pullScale, float flareScale) {
  float k = max(pull * pullScale, 1e-3);
  float across = zone + (1.0 - zone) * (1.0 - exp(-k * t)) / k;
  float taller = 1.0 + flare * flareScale * pow(t, flarePow);
  return vec2(across, 0.5 + (y - 0.5) / taller);
}

vec4 look(vec2 at, float side, float lod) {
  return textureLod(row, vec2(0.5 + 0.5 * side * at.x, at.y), lod);
}

// the bent, blurred, smeared and colour-split row
vec4 bent(float y, float side, float t) {
  float lod = blur * t * t;
  float reach = smear * (1.0 - zone) * t * t;
  vec4 c = vec4(0.0);
  for (int ch = 0; ch < 3; ch++) {
    float o = float(ch) - 1.0;
    vec2 at = lens(y, t, 1.0 + o * split, 1.0 + o * split * 2.0);
    vec4 sum = vec4(0.0);
    for (int i = 0; i < 4; i++) sum += look(at - vec2(float(i) / 3.0 * reach, 0.0), side, lod);
    sum *= 0.25;
    c[ch] = sum[ch];
    if (ch == 1) c.a = sum.a;
  }
  return c;
}

// the same, flared a little further, for the halo outside the outline
vec4 wider(float y, float side, float t, float flareScale, float lod) {
  vec2 at = lens(y, t, 1.0, flareScale);
  float reach = smear * (1.0 - zone) * t * t;
  return 0.5 * (look(at, side, lod) + look(at - vec2(reach, 0.0), side, lod));
}

vec3 unpremul(vec4 c) { return c.rgb / max(c.a, 1e-3); }

vec3 turnHue(vec3 c, float a) {
  const vec3 axis = vec3(0.57735);
  return c * cos(a) + cross(axis, c) * sin(a) + axis * dot(axis, c) * (1.0 - cos(a));
}

vec3 bright(vec3 c) {
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c = max(mix(vec3(l), c, 1.7), 0.0);
  return clamp(c / max(max(c.r, max(c.g, c.b)), 0.2) * 0.96, 0.0, 1.0);
}

vec4 over(vec3 rgb, float a, vec4 under) { return vec4(rgb * a, a) + under * (1.0 - a); }

void main() {
  float x = uv.x * 2.0 - 1.0;
  float t = clamp((abs(x) - zone) / max(1.0 - zone, 1e-3), 0.0, 1.0);
  vec4 flat_ = textureLod(row, uv, 0.0);
  if (t <= 0.0) { outColor = abs(x) >= zone - seam ? flat_ : vec4(0.0); return; }

  float side = sign(x);
  vec4 c = bent(uv.y, side, t);
  float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
  c.rgb = clamp(mix(vec3(l), c.rgb, 1.0 + vividness * t), 0.0, c.a);

  float lod = blur * t * t;
  vec4 h1 = wider(uv.y, side, t, 1.0 + haloWidth, lod + 0.7);
  vec4 h2 = wider(uv.y, side, t, 1.0 + 2.2 * haloWidth, lod + 1.3);
  float a1 = clamp(h1.a - c.a, 0.0, 1.0);
  float a2 = clamp(h2.a - max(c.a, h1.a), 0.0, 1.0);
  float w = halo * sqrt(t);
  c = over(mix(bright(turnHue(unpremul(h1), -haloHue)), tint, tintMix), clamp(a1 * w, 0.0, 1.0), c);
  c = over(mix(mix(bright(turnHue(unpremul(h2), -haloHue * 1.35)), tint, tintMix), vec3(1.0), 0.45), clamp(a2 * w, 0.0, 1.0), c);

  outColor = mix(flat_, c, reveal);
}`;

function compile(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader");
    gl.attachShader(prog, sh);
    gl.deleteShader(sh);
  }
  gl.bindAttribLocation(prog, 0, "corner");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
  return prog;
}

const uniforms = (gl: WebGL2RenderingContext, p: WebGLProgram, names: string[]) =>
  Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)]));

function texture(gl: WebGL2RenderingContext, min: number) {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

export type Frame = { centres: number[]; zone: number; speed: number; now: number; skip?: number };
export type Layout = { width: number; height: number; cardW: number; cardH: number };

/* a live source, asked for on every frame: a playing video (the card's film, recorded), or
   whichever image is showing (see case/EdgeMedia). Null while it isn't ready yet. */
export type Live = () => TexImageSource | null;
/* a card's picture: an image file (its resting frame) and/or a live source. The live one wins
   as soon as it has a frame; the image covers the moment before. */
export type Picture = string | Live | { poster: string; live: Live };

const sizeOf = (s: TexImageSource): [number, number] =>
  s instanceof HTMLVideoElement
    ? [s.videoWidth, s.videoHeight]
    : s instanceof HTMLImageElement
      ? [s.naturalWidth, s.naturalHeight]
      : [(s as { width: number }).width, (s as { height: number }).height];

export function createEdgeGl(
  host: HTMLElement,
  pictures: Picture[],
  onLostFirst: () => void,
  tune: { flare?: number; span?: () => number; anchor?: "left" | "right" } = {},
) {
  let onLost = onLostFirst;
  const flareBase = tune.flare ?? EDGE.flare; // a big single picture flares less than the row's cards
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, failIfMajorPerformanceCaveat: true });
  if (!gl) throw new Error("no WebGL2");
  host.appendChild(canvas);

  const cardProg = compile(gl, CARD_VS, CARD_FS);
  const rimProg = compile(gl, FULL_VS, RIM_FS);
  const cu = uniforms(gl, cardProg, ["pic", "centre", "size", "view", "radius", "picAspect", "ready", "span", "anchor"]);
  const ru = uniforms(gl, rimProg, ["row", "zone", "pull", "flare", "flarePow", "split", "blur", "smear", "vividness", "halo", "haloWidth", "haloHue", "reveal", "seam", "tint", "tintMix"]);

  gl.useProgram(cardProg);
  gl.uniform1i(cu.pic, 0);
  // the cards' corner, the site's one card radius (--r-card), so the drawing matches them
  const rCard = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--r-card")) || 22;
  gl.uniform1f(cu.radius, rCard);
  gl.uniform1f(cu.span, 1);
  gl.uniform1f(cu.anchor, tune.anchor === "right" ? 1 : 0);
  gl.useProgram(rimProg);
  gl.uniform1i(ru.row, 0);
  gl.uniform1f(ru.flarePow, EDGE.flarePow);
  gl.uniform1f(ru.split, EDGE.split);
  gl.uniform1f(ru.blur, EDGE.blur);
  gl.uniform1f(ru.vividness, EDGE.vivid);
  gl.uniform1f(ru.halo, EDGE.halo);
  gl.uniform1f(ru.haloWidth, EDGE.haloWidth);
  gl.uniform1f(ru.haloHue, EDGE.haloHue);
  gl.uniform3f(ru.tint, ...EDGE.tint);
  gl.uniform1f(ru.tintMix, EDGE.tintMix);

  const vao = gl.createVertexArray();
  const buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const rowTex = texture(gl, gl.LINEAR_MIPMAP_LINEAR);
  const fbo = gl.createFramebuffer();
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.disable(gl.BLEND);
  gl.clearColor(0, 0, 0, 0);

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let layout: Layout | null = null;
  let last: Frame | null = null;
  let born: number | null = null;
  let dirty = true;
  let gone = false;

  type Pic = { tex: WebGLTexture; aspect: number; ready: boolean; live?: Live; shown?: TexImageSource; shownAt: number; w?: number; h?: number };
  const upload = (p: Pic, s: TexImageSource) => {
    const [w, h] = sizeOf(s);
    if (!w || !h) return false;
    gl.bindTexture(gl.TEXTURE_2D, p.tex);
    // a new frame of the same size goes into the texture already there (no new GPU memory each frame)
    if (w === p.w && h === p.h) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, s);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s);
    p.w = w;
    p.h = h;
    p.aspect = w / h;
    p.ready = true;
    p.shown = s;
    p.shownAt = s instanceof HTMLVideoElement ? s.currentTime : 0;
    return true;
  };
  const pics = pictures.map((src): Pic => {
    const p: Pic = { tex: texture(gl, gl.LINEAR), aspect: 1, ready: false, shownAt: -1 };
    if (typeof src === "function") p.live = src;
    else if (typeof src === "object") p.live = src.live;
    const poster = typeof src === "string" ? src : typeof src === "object" ? src.poster : null;
    if (poster) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (gone || p.shown) return; // a live frame got there first
        upload(p, img);
        dirty = true;
      };
      img.src = poster;
    }
    return p;
  });
  // a card's live picture: uploaded when it's a different one, or a video that has moved on
  const refresh = (p: Pic) => {
    const s = p.live?.();
    if (!s) return false;
    const moved = s instanceof HTMLVideoElement && s.currentTime !== p.shownAt;
    if (s === p.shown && !moved) return false;
    return upload(p, s);
  };

  const lost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", lost);

  return {
    /** the same row shown again (the home page coming back): its live pictures are the new
        page's videos, and losing the context tells the new page */
    adopt(next: HTMLElement, lives: Live[], lost: () => void) {
      if (canvas.parentElement !== next) next.appendChild(canvas);
      lives.forEach((l, i) => pics[i] && ((pics[i].live = l), (pics[i].shown = undefined)));
      onLost = lost;
      last = null;
      dirty = true;
    },
    get ready() {
      return pics.every((p) => p.ready);
    },
    resize(l: Layout) {
      layout = l;
      last = null;
      canvas.width = Math.max(1, Math.round(l.width * dpr));
      canvas.height = Math.max(1, Math.round(l.height * dpr));
      gl.bindTexture(gl.TEXTURE_2D, rowTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rowTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    render(f: Frame) {
      if (gone || !layout || gl.isContextLost()) return;
      const { width: W, height: H, cardW, cardH } = layout;

      // only the cards that reach into the bent edges are drawn (skip: one that's opening, it's
      // the real card now), and only their pictures are brought up to date
      const reach = (f.zone - Math.max((2 * EDGE.seamPx) / W, EDGE.smear * (1 + f.speed) * (1 - f.zone)) - 0.05) * (W / 2);
      const drawn: number[] = [];
      f.centres.forEach((cx, i) => {
        if (i === f.skip) return;
        const onScreen = cx + cardW / 2 > 0 && cx - cardW / 2 < W;
        const far = Math.max(Math.abs(cx - cardW / 2 - W / 2), Math.abs(cx + cardW / 2 - W / 2));
        if (onScreen && far >= reach) drawn.push(i);
      });
      for (const i of drawn) if (refresh(pics[i])) dirty = true;

      born ??= f.now - EDGE.introMs; // (no fade-in: the bend is simply there)
      const intro = f.now - born < EDGE.introMs;
      const same = last && last.zone === f.zone && last.speed === f.speed && last.skip === f.skip && last.centres.every((c, i) => c === f.centres[i]);
      if (same && !intro && !dirty) return;
      last = f;
      dirty = false;

      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(cardProg);
      gl.uniform2f(cu.size, cardW, cardH);
      gl.uniform2f(cu.view, W, H);
      gl.uniform1f(cu.span, Math.min(1, Math.max(0.05, tune.span?.() ?? 1)));
      gl.activeTexture(gl.TEXTURE0);
      for (const i of drawn) {
        const p = pics[i];
        gl.bindTexture(gl.TEXTURE_2D, p.tex);
        gl.uniform2f(cu.centre, f.centres[i], H / 2);
        gl.uniform1f(cu.picAspect, p.aspect);
        gl.uniform1f(cu.ready, p.ready ? 1 : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.bindTexture(gl.TEXTURE_2D, rowTex);
      gl.generateMipmap(gl.TEXTURE_2D);

      const k = Math.min(1, Math.max(0, (f.now - born) / EDGE.introMs));
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(rimProg);
      gl.uniform1f(ru.zone, f.zone);
      gl.uniform1f(ru.pull, EDGE.stretch * (1 + f.speed));
      gl.uniform1f(ru.flare, flareBase * (1 + 0.35 * f.speed));
      gl.uniform1f(ru.smear, EDGE.smear * (1 + f.speed));
      gl.uniform1f(ru.reveal, 1 - Math.pow(1 - k, 3));
      gl.uniform1f(ru.seam, (2 * EDGE.seamPx) / W);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      if (gone) return;
      gone = true;
      canvas.removeEventListener("webglcontextlost", lost);
      pics.forEach((p) => gl.deleteTexture(p.tex));
      gl.deleteTexture(rowTex);
      gl.deleteFramebuffer(fbo);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(cardProg);
      gl.deleteProgram(rimProg);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}

export type EdgeGl = ReturnType<typeof createEdgeGl>;
