/* A tiny WebGL drawer for one full-canvas shader with a few picture inputs: all the velory.com
   film's water needs. (It used to be three.js, which is ~130 KB of download for one rectangle.)
   It uploads pictures the way three.js did (flipped upright, no colour conversion, no mipmaps,
   smooth sampling, clamped at the edges), so the water looks exactly the same. */

type Uniform = number | [number, number] | WebGLTexture;

export type Water = {
  /** a picture from a URL; draws again once it has arrived */
  image: (src: string) => WebGLTexture;
  /** a picture from a canvas, uploaded now (again on every call) */
  canvas: (c: HTMLCanvasElement, into?: WebGLTexture) => WebGLTexture;
  draw: (uniforms: Record<string, Uniform>) => void;
  dispose: () => void;
};

export function createWater(canvas: HTMLCanvasElement, width: number, height: number, pixelRatio: number, vertex: string, fragment: string): Water | null {
  const gl = (canvas.getContext("webgl2", { alpha: false, antialias: false }) ?? canvas.getContext("webgl", { alpha: false, antialias: false })) as WebGLRenderingContext | null;
  if (!gl) return null;
  canvas.width = Math.floor(width * pixelRatio);
  canvas.height = Math.floor(height * pixelRatio);
  gl.viewport(0, 0, canvas.width, canvas.height);

  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  };
  const head = "precision highp float;\nprecision highp int;\n";
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, `${head}attribute vec2 position;\nattribute vec2 uv;\n${vertex}`));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, head + fragment));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  // one rectangle over the whole canvas: position in clip space, uv 0…1 (y up)
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 0, 1, -1, 1, 0, -1, 1, 0, 1, 1, 1, 1, 1]), gl.STATIC_DRAW);
  for (const [name, offset] of [["position", 0], ["uv", 8]] as const) {
    const loc = gl.getAttribLocation(prog, name);
    if (loc < 0) continue;
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 16, offset);
  }

  let last: Record<string, Uniform> | null = null;
  const textures: WebGLTexture[] = [];
  const upload = (tex: WebGLTexture, src: TexImageSource | null) => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  const make = () => {
    const t = gl.createTexture()!;
    textures.push(t);
    upload(t, null);
    return t;
  };

  const draw: Water["draw"] = (uniforms) => {
    last = uniforms;
    let unit = 0;
    for (const [name, v] of Object.entries(uniforms)) {
      const loc = gl.getUniformLocation(prog, name);
      if (!loc) continue;
      if (typeof v === "number") gl.uniform1f(loc, v);
      else if (Array.isArray(v)) gl.uniform2f(loc, v[0], v[1]);
      else {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, v);
        gl.uniform1i(loc, unit++);
      }
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  let gone = false;
  return {
    image(src) {
      const tex = make();
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (gone) return;
        upload(tex, img);
        if (last) draw(last);
      };
      img.src = src;
      return tex;
    },
    canvas(c, into) {
      const tex = into ?? make();
      upload(tex, c);
      return tex;
    },
    draw,
    dispose() {
      gone = true;
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
