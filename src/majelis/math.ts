// Matematika dasar: vektor, matriks 4x4 (kolom-utama, gaya WebGL), RNG deterministik, noise nilai.
export type V3 = [number, number, number];
export type M4 = Float32Array;

export const clamp = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (t: number): number => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};
export const sstep = (a: number, b: number, x: number): number => smooth((x - a) / (b - a));
export const easeOut = (t: number): number => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeIn = (t: number): number => Math.pow(clamp(t, 0, 1), 3);

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const dist = (a: V3, b: V3): number => len(sub(a, b));

export function perspective(fovY: number, aspect: number, near: number, far: number): M4 {
  const f = 1 / Math.tan(fovY / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

export type CamBasis = { right: V3; up: V3; fwd: V3 };

/** Basis kamera dengan roll (radian) di sekitar sumbu pandang. */
export function camBasis(eye: V3, target: V3, roll: number): CamBasis {
  const fwd = norm(sub(target, eye));
  let right = norm(cross(fwd, [0, 1, 0]));
  if (len(cross(fwd, [0, 1, 0])) < 1e-5) right = [1, 0, 0];
  let up = cross(right, fwd);
  if (roll !== 0) {
    const c = Math.cos(roll), s = Math.sin(roll);
    const r2: V3 = add(mul(right, c), mul(up, s));
    const u2: V3 = add(mul(up, c), mul(right, -s));
    right = r2;
    up = u2;
  }
  return { right, up, fwd };
}

export function viewMatrix(eye: V3, b: CamBasis): M4 {
  const m = new Float32Array(16);
  m[0] = b.right[0]; m[4] = b.right[1]; m[8] = b.right[2];
  m[1] = b.up[0]; m[5] = b.up[1]; m[9] = b.up[2];
  m[2] = -b.fwd[0]; m[6] = -b.fwd[1]; m[10] = -b.fwd[2];
  m[12] = -dot(b.right, eye);
  m[13] = -dot(b.up, eye);
  m[14] = dot(b.fwd, eye);
  m[15] = 1;
  return m;
}

export function mat4mul(a: M4, b: M4): M4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  }
  return o;
}

export function project(vp: M4, p: V3): [number, number, number, number] {
  const x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12];
  const y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13];
  const z = vp[2] * p[0] + vp[6] * p[1] + vp[10] * p[2] + vp[14];
  const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
  return [x, y, z, w];
}

/** RNG deterministik (mulberry32). Jangan pakai Math.random. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash2(x: number, y: number): number {
  const s = Math.sin(x * 41.3 + y * 289.1) * 43758.5453;
  return s - Math.floor(s);
}

export function vnoise(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}

export function fbm(x: number, y: number): number {
  return vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 7.3, y * 2.1 + 1.7) * 0.3 + vnoise(x * 4.3 + 3.1, y * 4.3 + 9.2) * 0.15;
}
