// Pembungkus WebGL2 tipis: program, mesh (opsional instanced), tekstur, FBO MSAA, quad layar penuh.
export const HEADER = "#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n";

export type UniformValue = number | number[] | Float32Array;

export class Prog {
  gl: WebGL2RenderingContext;
  p: WebGLProgram;
  private locs = new Map<string, WebGLUniformLocation | null>();
  constructor(gl: WebGL2RenderingContext, vs: string, fs: string, name: string) {
    this.gl = gl;
    const mk = (type: number, src: string, label: string): WebGLShader => {
      const s = gl.createShader(type) as WebGLShader;
      gl.shaderSource(s, HEADER + src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error(`Shader ${name}/${label}: ${gl.getShaderInfoLog(s)}`);
      }
      return s;
    };
    const p = gl.createProgram() as WebGLProgram;
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs, "vs"));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs, "fs"));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`Link ${name}: ${gl.getProgramInfoLog(p)}`);
    this.p = p;
  }
  use(): this {
    this.gl.useProgram(this.p);
    return this;
  }
  loc(n: string): WebGLUniformLocation | null {
    if (!this.locs.has(n)) this.locs.set(n, this.gl.getUniformLocation(this.p, n));
    return this.locs.get(n) ?? null;
  }
  f(n: string, v: number): this {
    const l = this.loc(n);
    if (l) this.gl.uniform1f(l, v);
    return this;
  }
  i(n: string, v: number): this {
    const l = this.loc(n);
    if (l) this.gl.uniform1i(l, v);
    return this;
  }
  v2(n: string, a: number, b: number): this {
    const l = this.loc(n);
    if (l) this.gl.uniform2f(l, a, b);
    return this;
  }
  v3(n: string, v: ArrayLike<number>): this {
    const l = this.loc(n);
    if (l) this.gl.uniform3f(l, v[0], v[1], v[2]);
    return this;
  }
  v4(n: string, v: ArrayLike<number>): this {
    const l = this.loc(n);
    if (l) this.gl.uniform4f(l, v[0], v[1], v[2], v[3]);
    return this;
  }
  m4(n: string, v: Float32Array): this {
    const l = this.loc(n);
    if (l) this.gl.uniformMatrix4fv(l, false, v);
    return this;
  }
  tex(n: string, unit: number, t: WebGLTexture): this {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    return this.i(n, unit);
  }
}

export type MeshData = {
  pos: number[];
  nrm: number[];
  col: number[];
  sway: number[];
  idx: number[];
};

export const emptyMesh = (): MeshData => ({ pos: [], nrm: [], col: [], sway: [], idx: [] });

/** Mesh statis: lokasi 0 pos, 1 nrm, 2 col, 3 sway; opsional instance: 4 iPos(vec4), 5 iVar(vec3). */
export class Mesh {
  gl: WebGL2RenderingContext;
  vao: WebGLVertexArrayObject;
  count: number;
  instances = 0;
  triangles: number;
  private inst: WebGLBuffer | null = null;
  constructor(gl: WebGL2RenderingContext, d: MeshData, instanceData?: Float32Array) {
    this.gl = gl;
    const n = d.pos.length / 3;
    const inter = new Float32Array(n * 10);
    for (let i = 0; i < n; i++) {
      inter[i * 10] = d.pos[i * 3];
      inter[i * 10 + 1] = d.pos[i * 3 + 1];
      inter[i * 10 + 2] = d.pos[i * 3 + 2];
      inter[i * 10 + 3] = d.nrm[i * 3];
      inter[i * 10 + 4] = d.nrm[i * 3 + 1];
      inter[i * 10 + 5] = d.nrm[i * 3 + 2];
      inter[i * 10 + 6] = d.col[i * 3];
      inter[i * 10 + 7] = d.col[i * 3 + 1];
      inter[i * 10 + 8] = d.col[i * 3 + 2];
      inter[i * 10 + 9] = d.sway[i] ?? 0;
    }
    this.vao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(this.vao);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, inter, gl.STATIC_DRAW);
    const S = 40;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, S, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, S, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, S, 24);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, S, 36);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(d.idx), gl.STATIC_DRAW);
    this.count = d.idx.length;
    this.triangles = d.idx.length / 3;
    if (instanceData) {
      this.inst = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
      gl.bufferData(gl.ARRAY_BUFFER, instanceData, gl.STATIC_DRAW);
      const IS = 28;
      gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, IS, 0); gl.vertexAttribDivisor(4, 1);
      gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, IS, 16); gl.vertexAttribDivisor(5, 1);
      this.instances = instanceData.length / 7;
    }
    gl.bindVertexArray(null);
  }
  draw(): void {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    if (this.instances > 0) {
      gl.drawElementsInstanced(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0, this.instances);
    } else {
      gl.vertexAttrib4f(4, 0, 0, 0, 1);
      gl.vertexAttrib3f(5, 0, 0, 0.5);
      gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_INT, 0);
    }
    gl.bindVertexArray(null);
  }
}

/** Quad satuan 0..1 (triangle strip) di lokasi 0. */
export class Quad {
  gl: WebGL2RenderingContext;
  vao: WebGLVertexArrayObject;
  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.vao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(this.vao);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
    gl.bindVertexArray(null);
  }
  draw(): void {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  }
}

export function texFromCanvas(gl: WebGL2RenderingContext, c: HTMLCanvasElement | OffscreenCanvas, mip = true, repeat = false): WebGLTexture {
  const t = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c as TexImageSource);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return t;
}

export type Target = {
  fbo: WebGLFramebuffer;
  color: WebGLTexture;
  depth: WebGLTexture | null;
  w: number;
  h: number;
};

export function makeTarget(gl: WebGL2RenderingContext, w: number, h: number, hdr: boolean, withDepth: boolean): Target {
  const color = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, color);
  if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let depth: WebGLTexture | null = null;
  const fbo = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
  if (withDepth) {
    depth = gl.createTexture() as WebGLTexture;
    gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, w, h, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, color, depth, w, h };
}

export type MsaaTarget = { fbo: WebGLFramebuffer; colorRb: WebGLRenderbuffer; depthRb: WebGLRenderbuffer };

export function makeMsaa(gl: WebGL2RenderingContext, w: number, h: number, hdr: boolean, samples: number): MsaaTarget {
  const colorRb = gl.createRenderbuffer() as WebGLRenderbuffer;
  gl.bindRenderbuffer(gl.RENDERBUFFER, colorRb);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, hdr ? gl.RGBA16F : gl.RGBA8, w, h);
  const depthRb = gl.createRenderbuffer() as WebGLRenderbuffer;
  gl.bindRenderbuffer(gl.RENDERBUFFER, depthRb);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
  const fbo = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, colorRb);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depthRb);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, colorRb, depthRb };
}
