// Pembangun geometri dunia: serambi Masjid Nabawi (cahaya dipanggang ke warna vertex),
// jalan luar + bangunan tanah liat + pohon kurma, dan bukit pasir kilas balik.
import { MeshData, emptyMesh } from "./gl";
import { V3, add, sub, mul, dot, cross, norm, len, mix3, rng, clamp, lerp, sstep, vnoise } from "./math";
import * as L from "./layout";

type ColFn = V3 | ((p: V3, n: V3) => V3);
const colOf = (c: ColFn, p: V3, n: V3): V3 => (typeof c === "function" ? c(p, n) : c);

export class Builder {
  d: MeshData = emptyMesh();
  bake: ((p: V3, n: V3, c: V3) => V3) | null;
  baking = true;
  constructor(bake: ((p: V3, n: V3, c: V3) => V3) | null = null) {
    this.bake = bake;
  }
  v(p: V3, n: V3, c: V3, sway = 0): number {
    const col = this.bake && this.baking ? this.bake(p, n, c) : c;
    const i = this.d.pos.length / 3;
    this.d.pos.push(p[0], p[1], p[2]);
    this.d.nrm.push(n[0], n[1], n[2]);
    this.d.col.push(col[0], col[1], col[2]);
    this.d.sway.push(sway);
    return i;
  }
  /** Segitiga dengan normal tujuan; urutan titik dibetulkan agar menghadap normal. */
  tri(a: V3, b: V3, c: V3, col: ColFn, n?: V3, sway: [number, number, number] = [0, 0, 0]): void {
    const fn = norm(cross(sub(b, a), sub(c, a)));
    const nn = n ?? fn;
    let q: [V3, V3, V3] = [a, b, c];
    let sw = sway;
    if (dot(fn, nn) < 0) {
      q = [a, c, b];
      sw = [sway[0], sway[2], sway[1]];
    }
    const i0 = this.v(q[0], nn, colOf(col, q[0], nn), sw[0]);
    const i1 = this.v(q[1], nn, colOf(col, q[1], nn), sw[1]);
    const i2 = this.v(q[2], nn, colOf(col, q[2], nn), sw[2]);
    this.d.idx.push(i0, i1, i2);
  }
  quad(a: V3, b: V3, c: V3, d: V3, col: ColFn, n?: V3): void {
    const nn = n ?? norm(cross(sub(b, a), sub(d, a)));
    this.tri(a, b, c, col, nn);
    this.tri(a, c, d, col, nn);
  }
  /** Bidang kuadrilateral dibagi-bagi per ~cell meter agar cahaya vertex terbaca. */
  grid(a: V3, b: V3, c: V3, d: V3, col: ColFn, n: V3, cell = 0.4): void {
    const nu = Math.max(1, Math.ceil(Math.max(len(sub(b, a)), len(sub(c, d))) / cell));
    const nv = Math.max(1, Math.ceil(Math.max(len(sub(d, a)), len(sub(c, b))) / cell));
    const pt = (s: number, t: number): V3 => {
      const x0 = mix3(a, b, s), x1 = mix3(d, c, s);
      return mix3(x0, x1, t);
    };
    const idx: number[][] = [];
    for (let j = 0; j <= nv; j++) {
      const row: number[] = [];
      for (let i = 0; i <= nu; i++) {
        const p = pt(i / nu, j / nv);
        row.push(this.v(p, n, colOf(col, p, n)));
      }
      idx.push(row);
    }
    const p00 = pt(0, 0), p10 = pt(1 / nu, 0), p11 = pt(1 / nu, 1 / nv);
    const flip = dot(cross(sub(p10, p00), sub(p11, p00)), n) < 0;
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const A = idx[j][i], Bi = idx[j][i + 1], C = idx[j + 1][i + 1], D = idx[j + 1][i];
        if (flip) this.d.idx.push(A, C, Bi, A, D, C);
        else this.d.idx.push(A, Bi, C, A, C, D);
      }
    }
  }
  /** Balok berputar (euler x,y,z); tiap sisi memakai grid. */
  box(c: V3, s: V3, col: ColFn, rot: V3 = [0, 0, 0], cell = 0.5): void {
    const R = (v: V3): V3 => {
      let [x, y, z] = v;
      let cs = Math.cos(rot[0]), sn = Math.sin(rot[0]);
      [y, z] = [y * cs - z * sn, y * sn + z * cs];
      cs = Math.cos(rot[1]); sn = Math.sin(rot[1]);
      [x, z] = [x * cs + z * sn, -x * sn + z * cs];
      cs = Math.cos(rot[2]); sn = Math.sin(rot[2]);
      [x, y] = [x * cs - y * sn, x * sn + y * cs];
      return [x, y, z];
    };
    const h: V3 = [s[0] / 2, s[1] / 2, s[2] / 2];
    const P = (x: number, y: number, z: number): V3 => add(c, R([x * h[0], y * h[1], z * h[2]]));
    const faces: [V3, V3, V3, V3, V3][] = [
      [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), [0, 0, 1]],
      [P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), [0, 0, -1]],
      [P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), [1, 0, 0]],
      [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), [-1, 0, 0]],
      [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), [0, 1, 0]],
      [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), [0, -1, 0]],
    ];
    for (const [a, b, cc, d, n] of faces) this.grid(a, b, cc, d, col, R(n), cell);
  }
  /** Tabung dari p0 ke p1 dengan jari-jari berubah (r0 -> r1). */
  tube(p0: V3, p1: V3, r0: number, r1: number, col: ColFn, seg = 8, sway: [number, number] = [0, 0]): void {
    const ax = norm(sub(p1, p0));
    const t0 = Math.abs(ax[1]) > 0.95 ? ([1, 0, 0] as V3) : ([0, 1, 0] as V3);
    const u = norm(cross(ax, t0));
    const w = cross(ax, u);
    for (let k = 0; k < seg; k++) {
      const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
      const d0 = add(mul(u, Math.cos(a0)), mul(w, Math.sin(a0)));
      const d1 = add(mul(u, Math.cos(a1)), mul(w, Math.sin(a1)));
      const pa = add(p0, mul(d0, r0)), pb = add(p0, mul(d1, r0));
      const pc = add(p1, mul(d1, r1)), pd = add(p1, mul(d0, r1));
      const i0 = this.v(pa, d0, colOf(col, pa, d0), sway[0]);
      const i1 = this.v(pb, d1, colOf(col, pb, d1), sway[0]);
      const i2 = this.v(pc, d1, colOf(col, pc, d1), sway[1]);
      const i3 = this.v(pd, d0, colOf(col, pd, d0), sway[1]);
      const fn = cross(sub(pb, pa), sub(pd, pa));
      if (dot(fn, d0) < 0) this.d.idx.push(i0, i2, i1, i0, i3, i2);
      else this.d.idx.push(i0, i1, i2, i0, i2, i3);
    }
  }
  /** Benda bubut (kolom, lampu, guci): profil {r,y,c}; normal halus ke keliling, tegas antar segmen profil. */
  lathe(prof: { r: number; y: number; c: V3 }[], cx: number, cy: number, cz: number, seg = 16, maxStep = 0.4, scale = 1): void {
    for (let i = 0; i < prof.length - 1; i++) {
      const a = prof[i], b = prof[i + 1];
      const dyy = (b.y - a.y) * scale, drr = (b.r - a.r) * scale;
      const nl = Math.hypot(dyy, drr) || 1;
      const nr = dyy / nl, ny = -drr / nl;
      const n = Math.max(1, Math.ceil(Math.abs(dyy) / maxStep));
      for (let j = 0; j < n; j++) {
        const t0 = j / n, t1 = (j + 1) / n;
        const r0 = lerp(a.r, b.r, t0) * scale, r1 = lerp(a.r, b.r, t1) * scale;
        const y0 = cy + lerp(a.y, b.y, t0) * scale, y1 = cy + lerp(a.y, b.y, t1) * scale;
        for (let k = 0; k < seg; k++) {
          const f0 = (k / seg) * Math.PI * 2, f1 = ((k + 1) / seg) * Math.PI * 2;
          const c0 = Math.cos(f0), s0 = Math.sin(f0), c1 = Math.cos(f1), s1 = Math.sin(f1);
          const p00: V3 = [cx + c0 * r0, y0, cz + s0 * r0];
          const p10: V3 = [cx + c1 * r0, y0, cz + s1 * r0];
          const p11: V3 = [cx + c1 * r1, y1, cz + s1 * r1];
          const p01: V3 = [cx + c0 * r1, y1, cz + s0 * r1];
          const n0: V3 = norm([c0 * nr, ny, s0 * nr]);
          const n1: V3 = norm([c1 * nr, ny, s1 * nr]);
          const col = a.c;
          const i00 = this.v(p00, n0, col), i10 = this.v(p10, n1, col), i11 = this.v(p11, n1, col), i01 = this.v(p01, n0, col);
          const fn = cross(sub(p10, p00), sub(p01, p00));
          if (dot(fn, n0) < 0) this.d.idx.push(i00, i11, i10, i00, i01, i11);
          else this.d.idx.push(i00, i10, i11, i00, i11, i01);
        }
      }
    }
  }
}

// ───────────────────────── pencahayaan yang dipanggang (interior) ─────────────────────────
const SHADE_TONE: V3 = [0.68, 0.5, 0.6];
const LIT_TONE: V3 = [1.6, 1.2, 0.72];

export function hallBake(p: V3, n: V3, c: V3): V3 {
  const q: V3 = add(p, mul(n, 0.03));
  const vis = L.sunVisible(q);
  const ndl = dot(n, L.SUN);
  const lit = vis * sstep(-0.02, 0.1, ndl);
  const near = Math.exp(-(L.HALL.x1 - p[0]) / 8.5);
  const up = clamp(n[1] * 0.5 + 0.5, 0, 1);
  const bounce: V3 = [0.32 * near * (0.45 + 0.55 * (1 - up)), 0.17 * near * (0.45 + 0.55 * (1 - up)), 0.07 * near];
  const sky: V3 = [0.02 * up, 0.02 * up, 0.05 * up];
  const t: V3 = [
    lerp(SHADE_TONE[0] + bounce[0] + sky[0], LIT_TONE[0], lit),
    lerp(SHADE_TONE[1] + bounce[1] + sky[1], LIT_TONE[1], lit),
    lerp(SHADE_TONE[2] + bounce[2] + sky[2], LIT_TONE[2], lit),
  ];
  return [c[0] * t[0], c[1] * t[1], c[2] * t[2]];
}

// ───────────────────────── warna bahan ─────────────────────────
const C = {
  plaster: [0.88, 0.62, 0.38] as V3,
  dado: [0.5, 0.24, 0.15] as V3,
  gold: [0.86, 0.62, 0.2] as V3,
  red: [0.62, 0.15, 0.13] as V3,
  teal: [0.1, 0.38, 0.42] as V3,
  indigo: [0.14, 0.15, 0.42] as V3,
  stone: [0.86, 0.66, 0.44] as V3,
  stoneDark: [0.68, 0.48, 0.32] as V3,
  wood: [0.34, 0.17, 0.09] as V3,
  woodDark: [0.2, 0.1, 0.06] as V3,
  woodLight: [0.55, 0.32, 0.16] as V3,
  cream: [0.95, 0.88, 0.7] as V3,
  ink: [0.16, 0.09, 0.1] as V3,
  brass: [0.9, 0.64, 0.2] as V3,
};

function wallCol(p: V3): V3 {
  const y = p[1];
  const band = (a: number, b: number): number => sstep(a - 0.03, a + 0.03, y) * (1 - sstep(b - 0.03, b + 0.03, y));
  let c: V3 = C.plaster;
  c = mix3(c, C.dado, 1 - sstep(1.1, 1.16, y));
  c = mix3(c, C.gold, band(1.16, 1.3));
  c = mix3(c, C.teal, band(1.3, 1.5));
  c = mix3(c, C.red, band(6.55, 6.8));
  c = mix3(c, C.gold, band(6.8, 6.9));
  const n = vnoise(p[0] * 2.2 + p[2] * 1.7, y * 2.0);
  return mul(c, 0.94 + 0.12 * n);
}

// ───────────────────────── dinding berlengkung ─────────────────────────
type WallBay = { u0: number; u1: number; spring: number };
type WallOpts = {
  O: V3; U: V3; N: V3; len: number; H: number; T: number;
  bays: WallBay[]; recess?: number; both: boolean;
  front: (p: V3, n: V3) => V3; back: (p: V3, n: V3) => V3;
  intrados: V3; niche: V3; cell: number;
};

function archedWall(B: Builder, o: WallOpts): void {
  const up: V3 = [0, 1, 0];
  const P = (u: number, v: number, depth: number): V3 => add(add(o.O, mul(o.U, u)), add(mul(up, v), mul(o.N, -depth)));
  const Nb = mul(o.N, -1);
  const K = 18;
  const face = (depth: number, n: V3, col: (p: V3, n: V3) => V3): void => {
    let cur = 0;
    const pan = (u0: number, u1: number): void => {
      if (u1 - u0 < 0.01) return;
      B.grid(P(u0, 0, depth), P(u1, 0, depth), P(u1, o.H, depth), P(u0, o.H, depth), col, n, o.cell);
    };
    for (const bay of o.bays) {
      pan(cur, bay.u0);
      cur = bay.u1;
      const r = (bay.u1 - bay.u0) / 2, uc = (bay.u0 + bay.u1) / 2;
      for (let k = 0; k < K; k++) {
        const t0 = Math.PI - (Math.PI * k) / K, t1 = Math.PI - (Math.PI * (k + 1)) / K;
        const ua = uc + r * Math.cos(t0), va = bay.spring + r * Math.sin(t0);
        const ub = uc + r * Math.cos(t1), vb = bay.spring + r * Math.sin(t1);
        B.grid(P(ua, va, depth), P(ub, vb, depth), P(ub, o.H, depth), P(ua, o.H, depth), col, n, o.cell);
      }
    }
    pan(cur, o.len);
  };
  face(0, o.N, o.front);
  if (o.both) face(o.T, Nb, o.back);
  const R = o.recess ?? o.T;
  for (const bay of o.bays) {
    const r = (bay.u1 - bay.u0) / 2, uc = (bay.u0 + bay.u1) / 2;
    // intrados lengkung
    for (let k = 0; k < K; k++) {
      const t0 = Math.PI - (Math.PI * k) / K, t1 = Math.PI - (Math.PI * (k + 1)) / K;
      const ua = uc + r * Math.cos(t0), va = bay.spring + r * Math.sin(t0);
      const ub = uc + r * Math.cos(t1), vb = bay.spring + r * Math.sin(t1);
      const tm = (t0 + t1) / 2;
      const inN: V3 = norm(add(mul(o.U, -Math.cos(tm)), mul(up, -Math.sin(tm))));
      B.grid(P(ua, va, 0), P(ub, vb, 0), P(ub, vb, R), P(ua, va, R), o.intrados, inN, o.cell);
    }
    // ambang samping
    B.grid(P(bay.u0, 0, 0), P(bay.u0, bay.spring, 0), P(bay.u0, bay.spring, R), P(bay.u0, 0, R), o.intrados, o.U, o.cell);
    B.grid(P(bay.u1, 0, 0), P(bay.u1, bay.spring, 0), P(bay.u1, bay.spring, R), P(bay.u1, 0, R), o.intrados, mul(o.U, -1), o.cell);
    if (o.recess !== undefined) {
      const nc = (p: V3): V3 => mul(o.niche, 0.78 + 0.32 * sstep(0.3, 5.2, p[1]));
      B.grid(P(bay.u0, 0, R), P(bay.u1, 0, R), P(bay.u1, bay.spring, R), P(bay.u0, bay.spring, R), nc, o.N, o.cell);
      for (let j = 0; j < 3; j++) {
        const ra = (r * j) / 3, rb = (r * (j + 1)) / 3;
        for (let k = 0; k < K; k++) {
          const t0 = Math.PI - (Math.PI * k) / K, t1 = Math.PI - (Math.PI * (k + 1)) / K;
          const a = P(uc + ra * Math.cos(t0), bay.spring + ra * Math.sin(t0), R);
          const b = P(uc + ra * Math.cos(t1), bay.spring + ra * Math.sin(t1), R);
          const c = P(uc + rb * Math.cos(t1), bay.spring + rb * Math.sin(t1), R);
          const d = P(uc + rb * Math.cos(t0), bay.spring + rb * Math.sin(t0), R);
          if (j === 0) B.tri(a, c, d, nc, o.N);
          else B.quad(a, b, c, d, nc, o.N);
          if (j === 0) B.tri(a, b, c, nc, o.N);
        }
      }
    }
  }
}

/** Pita hias melengkung di muka dinding (bingkai mihrab, kaligrafi, bingkai relung). */
function archBand(B: Builder, O: V3, U: V3, N: V3, uc: number, spring: number, r0: number, r1: number, col: V3, push: number): void {
  const up: V3 = [0, 1, 0];
  const K = 20;
  const P = (u: number, v: number): V3 => add(add(O, mul(U, u)), add(mul(up, v), mul(N, push)));
  for (let k = 0; k < K; k++) {
    const t0 = Math.PI - (Math.PI * k) / K, t1 = Math.PI - (Math.PI * (k + 1)) / K;
    B.quad(P(uc + r0 * Math.cos(t0), spring + r0 * Math.sin(t0)), P(uc + r0 * Math.cos(t1), spring + r0 * Math.sin(t1)),
      P(uc + r1 * Math.cos(t1), spring + r1 * Math.sin(t1)), P(uc + r1 * Math.cos(t0), spring + r1 * Math.sin(t0)), col, N);
  }
  // kaki bingkai
  B.quad(P(uc - r0, 0), P(uc - r1, 0), P(uc - r1, spring), P(uc - r0, spring), col, N);
  B.quad(P(uc + r1, 0), P(uc + r0, 0), P(uc + r0, spring), P(uc + r1, spring), col, N);
}

// ───────────────────────── kolom, lampu, perabot ─────────────────────────
function column(B: Builder, x: number, z: number): void {
  const sand = C.stone, band = C.gold, red = C.red;
  const prof = [
    { r: 0.58, y: 0.0, c: C.stoneDark }, { r: 0.58, y: 0.2, c: C.stoneDark },
    { r: 0.48, y: 0.26, c: band }, { r: 0.46, y: 0.4, c: sand },
    { r: 0.42, y: 0.46, c: sand }, { r: 0.4, y: 0.7, c: sand }, { r: 0.4, y: 0.74, c: red },
    { r: 0.4, y: 0.9, c: red }, { r: 0.4, y: 0.94, c: sand },
    { r: 0.385, y: 2.9, c: sand }, { r: 0.385, y: 2.96, c: red }, { r: 0.385, y: 3.12, c: red },
    { r: 0.385, y: 3.18, c: band }, { r: 0.375, y: 3.5, c: sand },
    { r: 0.43, y: 3.56, c: band }, { r: 0.43, y: 3.7, c: red },
    { r: 0.55, y: 3.84, c: band }, { r: 0.66, y: 3.98, c: sand }, { r: 0.72, y: 4.1, c: sand },
    { r: 0.74, y: 4.2, c: band }, { r: 0.74, y: 4.22, c: band },
  ];
  B.lathe(prof, x, 0, z, 18, 0.35);
}

function lamp(B: Builder, Bglow: Builder, x: number, z: number, drop: number): void {
  const top = L.HALL.ceil - 0.3;
  const y = top - drop;
  B.tube([x, top, z], [x, y + 0.62, z], 0.014, 0.014, C.brass, 6);
  for (let i = 0; i < 5; i++) B.tube([x, top - i * (drop / 5), z], [x, top - i * (drop / 5) - 0.05, z], 0.03, 0.03, C.brass, 6);
  const prof = [
    { r: 0.02, y: 0.7, c: C.brass }, { r: 0.1, y: 0.66, c: C.brass }, { r: 0.18, y: 0.58, c: C.brass },
    { r: 0.2, y: 0.5, c: C.gold }, { r: 0.16, y: 0.42, c: C.brass }, { r: 0.07, y: 0.36, c: C.brass },
    { r: 0.1, y: 0.3, c: C.brass }, { r: 0.02, y: 0.26, c: C.brass },
  ];
  B.lathe(prof, x, y, z, 14, 0.3);
  // tabung kaca + nyala (memancar, tidak dipanggang)
  const g: V3 = [2.2, 1.55, 0.75];
  const gprof = [{ r: 0.14, y: 0.4, c: g }, { r: 0.15, y: 0.5, c: g }, { r: 0.13, y: 0.56, c: g }];
  Bglow.lathe(gprof, x, y, z, 12, 0.3);
  Bglow.tube([x, y + 0.42, z], [x, y + 0.55, z], 0.035, 0.005, [3.2, 2.2, 1.0], 6);
}

function rehal(B: Builder, x: number, y0: number, z: number): void {
  const w: V3 = C.woodLight;
  // dua kaki bersilang (menghadap sumbu x)
  B.box([x, y0 + 0.26, z], [0.62, 0.05, 0.3], w, [0.95, 0, 0], 0.3);
  B.box([x, y0 + 0.26, z], [0.62, 0.05, 0.3], mix3(w, C.wood, 0.3), [-0.95, 0, 0], 0.3);
  B.box([x, y0 + 0.02, z - 0.2], [0.66, 0.04, 0.05], C.wood, [0, 0, 0], 0.3);
  B.box([x, y0 + 0.02, z + 0.2], [0.66, 0.04, 0.05], C.wood, [0, 0, 0], 0.3);
  // alas baca miring
  B.box([x, y0 + 0.5, z], [0.7, 0.04, 0.42], C.woodLight, [0.42, 0, 0], 0.3);
  // kitab terbuka
  const tilt: V3 = [0.42, 0, 0];
  B.box([x, y0 + 0.535, z], [0.62, 0.05, 0.34], [0.32, 0.12, 0.1], tilt, 0.3);
  B.box([x - 0.15, y0 + 0.565, z - 0.01], [0.28, 0.025, 0.3], C.cream, tilt, 0.3);
  B.box([x + 0.15, y0 + 0.565, z - 0.01], [0.28, 0.025, 0.3], C.cream, tilt, 0.3);
  const ct = Math.cos(0.42), st = Math.sin(0.42);
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 9; i++) {
      const lz = -0.12 + i * 0.03;
      const cx = x + side * 0.15;
      const py = y0 + 0.5805 + lz * st * -1 * -1;
      const pz = z - 0.01 + lz * ct;
      B.box([cx, py + 0.0 + (lz * st) * 0, pz], [0.22, 0.004, 0.008], i % 4 === 0 ? C.red : C.ink, tilt, 0.3);
    }
  }
}

function kitabStack(B: Builder, x: number, y0: number, z: number, seed: number): void {
  const r = rng(seed);
  const cols: V3[] = [[0.42, 0.14, 0.12], [0.18, 0.28, 0.3], [0.5, 0.3, 0.12], [0.3, 0.1, 0.18], [0.12, 0.2, 0.34], [0.46, 0.22, 0.1]];
  for (let i = 0; i < 6; i++) {
    const yaw = (r() - 0.5) * 0.4;
    const c = cols[Math.floor(r() * cols.length)];
    const ox = (r() - 0.5) * 0.04, oz = (r() - 0.5) * 0.04;
    B.box([x + ox, y0 + 0.035 + i * 0.07, z + oz], [0.34, 0.066, 0.24], c, [0, yaw, 0], 0.3);
    B.box([x + ox + Math.sin(yaw) * 0.0, y0 + 0.035 + i * 0.07, z + oz + 0.003], [0.32, 0.05, 0.245], C.cream, [0, yaw, 0], 0.3);
  }
}

function scrolls(B: Builder, x: number, y0: number, z: number): void {
  B.box([x, y0 + 0.03, z], [0.7, 0.06, 0.5], C.wood, [0, 0.2, 0], 0.3);
  const r = rng(12);
  for (let i = 0; i < 6; i++) {
    const a = 0.2 + (r() - 0.5) * 0.3;
    const dx = Math.cos(a) * 0.3, dz = -Math.sin(a) * 0.3;
    const ox = (i % 3 - 1) * 0.1, oz = (Math.floor(i / 3) - 0.5) * 0.14;
    const cx = x + ox, cz = z + oz;
    const hy = y0 + 0.1 + Math.floor(i / 3) * 0.03;
    B.tube([cx - dx, hy, cz - dz], [cx + dx, hy, cz + dz], 0.045, 0.045, C.cream, 8);
    B.tube([cx + dx, hy, cz + dz], [cx + dx * 1.05, hy, cz + dz * 1.05], 0.047, 0.047, C.red, 8);
  }
}

function prayerMat(B: Builder, x: number, z: number, yaw: number, pal: number): void {
  // palet tenun/tanah yang kalem: cokelat tua, terakota redup, hijau zaitun gelap
  const pals: [V3, V3][] = [
    [[0.36, 0.2, 0.12], [0.56, 0.4, 0.24]],
    [[0.5, 0.24, 0.16], [0.66, 0.5, 0.32]],
    [[0.28, 0.3, 0.14], [0.5, 0.44, 0.26]],
    [[0.4, 0.26, 0.15], [0.6, 0.36, 0.22]],
    [[0.32, 0.22, 0.13], [0.46, 0.34, 0.2]],
  ];
  const [a, b] = pals[pal % pals.length];
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const Y0 = 0.034; // +0.02 di atas lantai tikar, lapisan atas bertingkat agar tidak ada bidang sebidang
  const R = (dx: number, dz: number, y: number): V3 => [x + dx * c - dz * s, y, z + dx * s + dz * c];
  const hw = 0.5, hd = 0.38, th = 0.014;
  // badan sajadah setebal th (sisi vertikal + permukaan)
  B.box([x, Y0 - th / 2 + 0.002, z], [hw * 2, th, hd * 2], b, [0, -yaw, 0], 0.4);
  B.grid(R(-hw + 0.05, -hd + 0.05, Y0 + 0.006), R(hw - 0.05, -hd + 0.05, Y0 + 0.006), R(hw - 0.05, hd - 0.05, Y0 + 0.006), R(-hw + 0.05, hd - 0.05, Y0 + 0.006), a, [0, 1, 0], 0.4);
  B.quad(R(-0.1, -0.1, Y0 + 0.012), R(0.1, -0.1, Y0 + 0.012), R(0.1, 0.1, Y0 + 0.012), R(-0.1, 0.1, Y0 + 0.012), b, [0, 1, 0]);
}

// ───────────────────────── serambi ─────────────────────────
export function buildHall(): { hall: MeshData; ink: MeshData; glow: MeshData } {
  const B = new Builder(hallBake);
  const I = new Builder(hallBake);
  const G = new Builder(null);
  const H = L.HALL;
  const fr = (p: V3): V3 => wallCol(p);

  // dinding timur = gerbang (3 lengkung), tebal
  archedWall(B, {
    O: [H.x1, 0, H.z0], U: [0, 0, 1], N: [-1, 0, 0], len: 24, H: H.ceil, T: 1.2, both: true,
    bays: L.GATE_BAYS.map((b) => ({ u0: b.cz - b.half + 12, u1: b.cz + b.half + 12, spring: b.spring })),
    front: fr, back: (p) => mul(C.stone, 0.95 + 0.1 * vnoise(p[2] * 1.5, p[1] * 1.5)), intrados: [0.9, 0.7, 0.46], niche: C.teal, cell: 0.3,
  });
  // arkade kolom
  for (const sx of L.COLUMN_X) {
    archedWall(B, {
      O: [sx, 0, H.z0], U: [0, 0, 1], N: [-Math.sign(sx), 0, 0], len: 24, H: H.ceil, T: 0.8, both: true,
      bays: L.ARCADE_BAYS.map((b) => ({ u0: b.cz - b.half + 12, u1: b.cz + b.half + 12, spring: b.spring })),
      front: fr, back: fr, intrados: [0.88, 0.68, 0.44], niche: C.teal, cell: 0.3,
    });
  }
  // dinding barat: relung buta
  archedWall(B, {
    O: [H.x0, 0, H.z0], U: [0, 0, 1], N: [1, 0, 0], len: 24, H: H.ceil, T: 0.8, both: false, recess: 0.45,
    bays: L.GATE_BAYS.map((b) => ({ u0: b.cz - b.half + 12, u1: b.cz + b.half + 12, spring: b.spring })),
    front: fr, back: fr, intrados: [0.82, 0.6, 0.4], niche: [0.14, 0.4, 0.46], cell: 0.3,
  });
  // dinding selatan: relung buta
  archedWall(B, {
    O: [H.x0, 0, H.z1], U: [1, 0, 0], N: [0, 0, -1], len: 22, H: H.ceil, T: 0.8, both: false, recess: 0.45,
    bays: [5.5, 11, 16.5].map((uc) => ({ u0: uc - 2, u1: uc + 2, spring: 3.4 })),
    front: fr, back: fr, intrados: [0.82, 0.6, 0.4], niche: [0.14, 0.4, 0.46], cell: 0.3,
  });
  // dinding utara (kiblat): mihrab dalam di tengah + dua relung
  archedWall(B, {
    O: [H.x0, 0, H.z0], U: [1, 0, 0], N: [0, 0, 1], len: 22, H: H.ceil, T: 0.8, both: false, recess: 1.1,
    bays: [{ u0: 11 - 1.6, u1: 11 + 1.6, spring: 3.7 }, { u0: 4 - 1.5, u1: 4 + 1.5, spring: 3.3 }, { u0: 18 - 1.5, u1: 18 + 1.5, spring: 3.3 }],
    front: fr, back: fr, intrados: [0.95, 0.74, 0.34], niche: [0.82, 0.55, 0.16], cell: 0.3,
  });
  // bingkai mihrab: pita kaligrafi teal-emas
  archBand(B, [H.x0, 0, H.z0], [1, 0, 0], [0, 0, 1], 11, 3.7, 1.7, 2.15, C.teal, 0.04);
  archBand(B, [H.x0, 0, H.z0], [1, 0, 0], [0, 0, 1], 11, 3.7, 2.15, 2.3, C.gold, 0.05);
  archBand(B, [H.x0, 0, H.z0], [1, 0, 0], [0, 0, 1], 11, 3.7, 2.3, 2.55, C.red, 0.04);
  for (const ux of [4, 18]) archBand(B, [H.x0, 0, H.z0], [1, 0, 0], [0, 0, 1], ux, 3.3, 1.55, 1.8, C.gold, 0.04);
  // jendela tinggi bercahaya (kisi) di dinding utara
  for (const ux of [4, 11, 18]) {
    const x = H.x0 + ux;
    B.grid([x - 0.55, 5.35, H.z0 + 0.05], [x + 0.55, 5.35, H.z0 + 0.05], [x + 0.55, 6.25, H.z0 + 0.05], [x - 0.55, 6.25, H.z0 + 0.05], [0, 0, 0], [0, 0, 1], 0.5);
    G.baking = false;
    G.quad([x - 0.5, 5.4, H.z0 + 0.1], [x + 0.5, 5.4, H.z0 + 0.1], [x + 0.5, 6.2, H.z0 + 0.1], [x - 0.5, 6.2, H.z0 + 0.1], [1.9, 1.0, 0.42], [0, 0, 1]);
    for (let i = -2; i <= 2; i++) B.box([x + i * 0.2, 5.8, H.z0 + 0.14], [0.03, 0.9, 0.03], C.woodDark, [0, 0, 0], 0.5);
    for (let j = 0; j < 4; j++) B.box([x, 5.4 + j * 0.27, H.z0 + 0.14], [1.04, 0.03, 0.03], C.woodDark, [0, 0, 0], 0.5);
  }
  // kolom batu (dengan tinta)
  for (const x of L.COLUMN_X) for (const z of L.COLUMN_Z) column(I, x, z);
  // kolom kecil di sisi mihrab
  for (const dx of [-2.2, 2.2]) {
    I.lathe([{ r: 0.2, y: 0, c: C.stoneDark }, { r: 0.18, y: 0.2, c: C.gold }, { r: 0.15, y: 0.4, c: C.stone }, { r: 0.15, y: 3.3, c: C.stone }, { r: 0.24, y: 3.55, c: C.gold }, { r: 0.28, y: 3.7, c: C.red }], dx, 0, H.z0 + 0.35, 12, 0.35);
  }

  // langit-langit balok kayu gelap
  const ceilCol = (p: V3): V3 => {
    const cx = Math.floor((p[0] + 11) / 1.1), cz = Math.floor((p[2] + 12) / 1.2);
    const k = (cx + cz) % 2 === 0 ? 1 : 0.82;
    return mul([0.4, 0.17, 0.1], k * (0.9 + 0.2 * vnoise(p[0] * 0.7, p[2] * 0.7)));
  };
  B.grid([H.x0, H.ceil, H.z1], [H.x1, H.ceil, H.z1], [H.x1, H.ceil, H.z0], [H.x0, H.ceil, H.z0], ceilCol, [0, -1, 0], 0.7);
  for (let z = -10.5; z <= 10.6; z += 3) B.box([0, H.ceil - 0.3, z], [22, 0.6, 0.42], C.woodDark, [0, 0, 0], 0.7);
  for (let x = -10.5; x <= 10.6; x += 1.05) B.box([x, H.ceil - 0.17, 0], [0.15, 0.34, 24], C.wood, [0, 0, 0], 0.9);
  for (let z = -10.5; z <= 10.6; z += 3) B.box([0, H.ceil - 0.61, z], [22, 0.04, 0.46], C.gold, [0, 0, 0], 0.9);

  // lampu minyak gantung
  for (const l of L.LAMPS) lamp(I, G, l.x, l.z, l.drop);

  // mimbar rendah + permadani + perabot Imam
  const [mx, my, mz] = L.MALIK_POS;
  B.box([mx, my / 2, mz + 0.1], [3.8, my, 3.0], C.woodLight, [0, 0, 0], 0.4);
  B.box([mx, my + 0.01, mz + 0.1], [3.8, 0.04, 3.0], C.woodDark, [0, 0, 0], 0.4);
  const rugY = my + 0.036;
  const rugCols: [number, number, V3][] = [[3.4, 2.6, C.indigo], [3.2, 2.4, C.red], [2.6, 1.8, [0.72, 0.42, 0.13]], [2.4, 1.6, C.red], [1.2, 0.8, C.teal], [0.9, 0.55, C.gold]];
  rugCols.forEach(([w, d, c], i) => B.grid([mx - w / 2, rugY + i * 0.002, mz + 0.1 + d / 2], [mx + w / 2, rugY + i * 0.002, mz + 0.1 + d / 2], [mx + w / 2, rugY + i * 0.002, mz + 0.1 - d / 2], [mx - w / 2, rugY + i * 0.002, mz + 0.1 - d / 2], c, [0, 1, 0], 0.4));
  I.box([mx - 1.05, my + 0.12, mz - 0.25], [0.7, 0.2, 0.5], [0.5, 0.14, 0.14], [0, 0.2, 0], 0.4);
  I.box([mx + 1.1, my + 0.1, mz - 0.4], [0.6, 0.16, 0.45], C.teal, [0, -0.3, 0], 0.4);
  rehal(I, L.REHAL_POS[0], L.REHAL_POS[1], L.REHAL_POS[2]);
  kitabStack(I, mx - 1.5, my + 0.04, mz - 0.7, 3);
  kitabStack(I, mx + 1.55, my + 0.04, mz - 0.35, 9);
  scrolls(I, mx + 1.3, my + 0.04, mz + 0.55);
  kitabStack(I, mx - 1.25, my + 0.04, mz + 0.7, 15);

  // tikar anyaman murid + kitab kecil
  const seats = L.buildSeats();
  seats.forEach((s, i) => {
    prayerMat(B, s.x, s.z, (s.yaw - Math.PI) * 0.8, i);
    B.box([s.x + (i % 2 ? 0.3 : -0.3), 0.04, s.z - 0.62], [0.3, 0.06, 0.22], [0.3 + (i % 3) * 0.1, 0.13, 0.1], [0, 0.25 * (i % 3 - 1), 0], 0.3);
  });
  prayerMat(B, L.YAHYA_POS[0], L.YAHYA_POS[2], 0.03, 3);
  // sandal tertinggal
  const rr = rng(8);
  for (let i = 0; i < 14; i++) {
    const x = rr() < 0.5 ? 8.0 + rr() * 2.2 : -5 + rr() * 9;
    const z = -9 + rr() * 17;
    const yaw = rr() * 6.28;
    B.box([x, 0.02, z], [0.1, 0.03, 0.26], [0.3, 0.17, 0.09], [0, yaw, 0], 0.3);
    B.box([x + 0.13 * Math.cos(yaw), 0.02, z - 0.13 * Math.sin(yaw)], [0.1, 0.03, 0.26], [0.3, 0.17, 0.09], [0, yaw + 0.1, 0], 0.3);
  }
  // ambang gerbang
  for (const b of L.GATE_BAYS) B.box([L.HALL.x1 + 0.1, 0.05, b.cz], [1.6, 0.1, b.half * 2 + 0.2], C.stoneDark, [0, 0, 0], 0.5);

  return { hall: B.d, ink: I.d, glow: G.d };
}

// lantai serambi (tekstur dilukis di paint.ts)
export function buildFloor(): MeshData {
  const B = new Builder(null);
  B.grid([L.HALL.x0, 0, L.HALL.z1], [L.HALL.x1, 0, L.HALL.z1], [L.HALL.x1, 0, L.HALL.z0], [L.HALL.x0, 0, L.HALL.z0], [1, 1, 1], [0, 1, 0], 6);
  return B.d;
}

export const STREET_Y = 0;
export function buildStreetGround(): MeshData {
  const B = new Builder(null);
  const s = L.STREET;
  B.grid([s.x0, STREET_Y, s.z1], [s.x1, STREET_Y, s.z1], [s.x1, STREET_Y, s.z0], [s.x0, STREET_Y, s.z0], [1, 1, 1], [0, 1, 0], 12);
  return B.d;
}

// ───────────────────────── luar: bangunan, kurma, perabot jalan ─────────────────────────
function clayBox(B: Builder, b: L.Building): void {
  const tones: V3[] = [[0.84, 0.6, 0.38], [0.8, 0.54, 0.34], [0.9, 0.68, 0.44], [0.74, 0.5, 0.33], [0.86, 0.64, 0.42]];
  const c = tones[Math.floor(b.tone * tones.length) % tones.length];
  B.box([b.x, b.h / 2, b.z], [b.w, b.h, b.d], c, [0, 0, 0], 4);
  B.box([b.x, b.h + 0.18, b.z], [b.w + 0.3, 0.36, b.d + 0.3], mul(c, 1.08), [0, 0, 0], 4);
  // pintu dan jendela gelap menghadap barat (ke alun-alun)
  const fx = b.x - b.w / 2 - 0.02;
  const r = rng(Math.floor(b.x * 13 + b.z * 7));
  B.quad([fx, 0, b.z - 0.7], [fx, 0, b.z + 0.7], [fx, 2.3, b.z + 0.7], [fx, 2.3, b.z - 0.7], [0.18, 0.09, 0.1], [-1, 0, 0]);
  const rows = Math.max(1, Math.floor(b.h / 3.2));
  for (let k = 1; k <= rows; k++) {
    for (let j = 0; j < 3; j++) {
      const zz = b.z + (j - 1) * (b.d / 3.4) + (r() - 0.5) * 0.4;
      const yy = 1.8 + k * 2.4;
      if (yy + 0.8 > b.h) continue;
      B.quad([fx, yy, zz - 0.3], [fx, yy, zz + 0.3], [fx, yy + 0.8, zz + 0.3], [fx, yy + 0.8, zz - 0.3], [0.2, 0.1, 0.12], [-1, 0, 0]);
    }
  }
  // kain peneduh warna-warni di beberapa bangunan
  if (b.tone > 0.55) {
    const awn: V3[] = [[0.7, 0.14, 0.12], [0.12, 0.38, 0.44], [0.86, 0.6, 0.12]];
    B.quad([fx - 0.05, 2.9, b.z - 1.4], [fx - 0.05, 2.9, b.z + 1.4], [fx - 1.2, 2.35, b.z + 1.4], [fx - 1.2, 2.35, b.z - 1.4], awn[Math.floor(b.tone * 10) % 3]);
  }
}

function jar(B: Builder, x: number, z: number, s: number, col: V3): void {
  B.lathe([{ r: 0.12, y: 0, c: col }, { r: 0.3, y: 0.18, c: col }, { r: 0.4, y: 0.5, c: col }, { r: 0.3, y: 0.85, c: col }, { r: 0.16, y: 1.0, c: col }, { r: 0.2, y: 1.08, c: mul(col, 0.85) }], x, 0, z, 14, 0.35, s);
}

export function buildExterior(): { ext: MeshData; ink: MeshData } {
  const B = new Builder(null);
  const I = new Builder(null);
  for (const b of L.buildBuildings()) clayBox(B, b);
  // jar air dan bangku batu di muka gerbang
  jar(I, 12.4, -9.9, 1.1, [0.72, 0.38, 0.22]);
  jar(I, 12.7, -2.1, 0.9, [0.62, 0.34, 0.22]);
  jar(I, 12.5, 3.2, 1.0, [0.76, 0.42, 0.24]);
  jar(I, 12.6, 9.9, 1.15, [0.66, 0.36, 0.2]);
  B.box([13.2, 0.25, -3.0], [0.7, 0.5, 2.6], C.stone, [0, 0, 0], 1);
  B.box([13.2, 0.25, 3.0], [0.7, 0.5, 2.6], C.stone, [0, 0, 0], 1);
  // tonggak peneduh tenda di tengah alun-alun
  for (const [x, z, c] of [[34, 14, [0.7, 0.14, 0.12]], [37, 18, [0.12, 0.38, 0.44]], [31, -20, [0.86, 0.6, 0.12]]] as [number, number, V3][]) {
    B.tube([x - 1.6, 0, z - 1.6], [x - 1.6, 2.6, z - 1.6], 0.06, 0.06, C.wood, 6);
    B.tube([x + 1.6, 0, z - 1.6], [x + 1.6, 2.6, z - 1.6], 0.06, 0.06, C.wood, 6);
    B.tube([x - 1.6, 0, z + 1.6], [x - 1.6, 2.4, z + 1.6], 0.06, 0.06, C.wood, 6);
    B.tube([x + 1.6, 0, z + 1.6], [x + 1.6, 2.4, z + 1.6], 0.06, 0.06, C.wood, 6);
    B.quad([x - 1.8, 2.62, z - 1.8], [x + 1.8, 2.62, z - 1.8], [x + 1.8, 2.42, z + 1.8], [x - 1.8, 2.42, z + 1.8], c, [0, 1, 0]);
  }
  return { ext: B.d, ink: I.d };
}

export function buildPalm(): { trunk: MeshData; fronds: MeshData } {
  const T = new Builder(null);
  const F = new Builder(null);
  const bark: V3 = [0.46, 0.3, 0.2];
  const barkD: V3 = [0.34, 0.22, 0.15];
  const seg = 12;
  for (let i = 0; i < seg; i++) {
    const y0 = (i / seg) * 8.6, y1 = ((i + 1) / seg) * 8.6;
    const bend = (y: number): number => 0.5 * Math.pow(y / 8.6, 2);
    T.tube([bend(y0), y0, 0], [bend(y1), y1, 0], 0.3 - 0.1 * (y0 / 8.6), 0.3 - 0.1 * (y1 / 8.6), i % 2 ? bark : barkD, 8, [0.22 * Math.pow(y0 / 8.6, 2), 0.22 * Math.pow(y1 / 8.6, 2)]);
  }
  const topX = 0.5;
  const r = rng(5);
  const green: V3 = [0.18, 0.38, 0.16];
  const nF = 15;
  for (let f = 0; f < nF; f++) {
    const a = (f / nF) * Math.PI * 2 + r() * 0.3;
    const dx = Math.cos(a), dz = Math.sin(a);
    const lenF = 3.6 + r() * 0.8;
    const lift = 0.5 + r() * 0.5;
    const pts: V3[] = [];
    const K = 9;
    for (let k = 0; k <= K; k++) {
      const t = k / K;
      pts.push([topX + dx * lenF * t, 8.55 + lift * 2.4 * t * (1 - 0.95 * t) * 1.2 - 1.5 * t * t, dz * lenF * t]);
    }
    for (let k = 0; k < K; k++) {
      const t0 = k / K, t1 = (k + 1) / K;
      const w0 = (k % 2 === 0 ? 0.5 : 0.3) * Math.sin(Math.PI * Math.min(1, t0 * 1.1 + 0.08)) * 1.1;
      const w1 = (k % 2 === 1 ? 0.5 : 0.3) * Math.sin(Math.PI * Math.min(1, t1 * 1.05 + 0.04)) * 1.1;
      const px = -dz, pz = dx;
      const a0: V3 = [pts[k][0] + px * w0, pts[k][1] - 0.18 * w0, pts[k][2] + pz * w0];
      const b0: V3 = [pts[k][0] - px * w0, pts[k][1] - 0.18 * w0, pts[k][2] - pz * w0];
      const a1: V3 = [pts[k + 1][0] + px * w1, pts[k + 1][1] - 0.18 * w1, pts[k + 1][2] + pz * w1];
      const b1: V3 = [pts[k + 1][0] - px * w1, pts[k + 1][1] - 0.18 * w1, pts[k + 1][2] - pz * w1];
      const s0 = 0.2 + 0.8 * t0, s1 = 0.2 + 0.8 * t1;
      const col = mix3(green, [0.36, 0.5, 0.18], t0);
      F.tri(pts[k], a1, a0, col, [0, 1, 0], [s0, s1, s0]);
      F.tri(pts[k], b0, b1, col, [0, 1, 0], [s0, s0, s1]);
      F.tri(a0, a1, b1, col, [0, 1, 0], [s0, s1, s1]);
      F.tri(a0, b1, b0, col, [0, 1, 0], [s0, s1, s0]);
    }
  }
  // tandan buah
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1;
    T.tube([topX + Math.cos(a) * 0.3, 8.4, Math.sin(a) * 0.3], [topX + Math.cos(a) * 0.5, 7.7, Math.sin(a) * 0.5], 0.05, 0.11, [0.6, 0.28, 0.08], 6, [0.2, 0.25]);
  }
  return { trunk: T.d, fronds: F.d };
}

export function palmInstances(): Float32Array {
  const ps = L.buildPalms();
  const a = new Float32Array(ps.length * 7);
  ps.forEach((p, i) => a.set([p.x, 0, p.z, p.s, p.rot, i * 1.7, 0.3 + (i % 3) * 0.3], i * 7));
  return a;
}

// ───────────────────────── gurun ─────────────────────────
export function buildDesert(): MeshData {
  const B = new Builder(null);
  const n = 220;
  const half = L.DESERT.half;
  const d = B.d;
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const x = L.DESERT.cx - half + (i / n) * half * 2;
      const z = L.DESERT.cz - half * 1.55 + (j / n) * half * 2.1;
      const y = L.desertH(x, z);
      const nn = L.desertNormal(x, z);
      d.pos.push(x, y, z);
      d.nrm.push(nn[0], nn[1], nn[2]);
      d.col.push(1, 1, 1);
      d.sway.push(0);
    }
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, e = c + 1;
      d.idx.push(a, c, b, b, c, e);
    }
  }
  return d;
}

export const DESERT_BOUNDS = (): [number, number, number, number] => {
  const half = L.DESERT.half;
  return [L.DESERT.cx - half, L.DESERT.cz - half * 1.55, half * 2, half * 2.1];
};

export function buildSea(): MeshData {
  const B = new Builder(null);
  const x0 = L.DESERT.cx - 700, x1 = L.DESERT.cx + 700;
  const z0 = L.DESERT.cz - 900, z1 = L.DESERT.cz - 150;
  const y = L.SEA_Y;
  B.baking = false;
  B.grid([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], (p) => mix3([0.08, 0.26, 0.4], [0.95, 0.52, 0.3], sstep(-180, -900, p[2]) * 0.75 + 0.1 * vnoise(p[0] * 0.01, p[2] * 0.01)), [0, 1, 0], 60);
  return B.d;
}

export function buildTuft(): MeshData {
  const F = new Builder(null);
  const r = rng(19);
  const base: V3 = [0.5, 0.36, 0.14];
  for (let b = 0; b < 9; b++) {
    const a = r() * 6.28, lenB = 0.5 + r() * 0.35, lean = 0.35 + r() * 0.4;
    const dx = Math.cos(a), dz = Math.sin(a);
    const w = 0.035;
    const p0: V3 = [dx * 0.04, 0, dz * 0.04];
    const pm: V3 = [dx * lean * 0.5 * lenB, lenB * 0.62, dz * lean * 0.5 * lenB];
    const p1: V3 = [dx * lean * lenB, lenB, dz * lean * lenB];
    const px = -dz * w, pz = dx * w;
    const c = mix3(base, [0.84, 0.64, 0.3], r() * 0.6);
    F.tri([p0[0] - px, 0, p0[2] - pz], [p0[0] + px, 0, p0[2] + pz], [pm[0] + px * 0.7, pm[1], pm[2] + pz * 0.7], c, [0, 1, 0], [0.05, 0.05, 0.55]);
    F.tri([p0[0] - px, 0, p0[2] - pz], [pm[0] + px * 0.7, pm[1], pm[2] + pz * 0.7], [pm[0] - px * 0.7, pm[1], pm[2] - pz * 0.7], c, [0, 1, 0], [0.05, 0.55, 0.55]);
    F.tri([pm[0] - px * 0.7, pm[1], pm[2] - pz * 0.7], [pm[0] + px * 0.7, pm[1], pm[2] + pz * 0.7], p1, c, [0, 1, 0], [0.55, 0.55, 1.0]);
  }
  return F.d;
}

export function tuftInstances(): Float32Array {
  const r = rng(61);
  const list: number[] = [];
  for (let i = 0; i < 260; i++) {
    const x = L.DESERT.cx - 80 + r() * 160;
    const z = L.DESERT.cz - 70 + r() * 90;
    const y = L.desertH(x, z);
    if (L.desertNormal(x, z)[1] < 0.8) continue;
    list.push(x, y - 0.02, z, 0.7 + r() * 0.9, r() * 6.28, r() * 9, 0.3 + r() * 0.5);
  }
  return new Float32Array(list);
}

