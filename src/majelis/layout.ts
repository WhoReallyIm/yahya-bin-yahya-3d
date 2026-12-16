// Tata letak dunia: Masjid Nabawi (serambi), jalan luar, gurun kilas balik, arah matahari, jalur arak-arakan.
import { V3, norm, clamp, lerp, smooth, sstep, rng, fbm } from "./math";

export const SUN: V3 = norm([0.89, 0.358, 0.28]); // matahari sore rendah dari timur (arah KE matahari)
export const SUN_EL = Math.asin(SUN[1]);
export const TAN_EL = Math.tan(SUN_EL);

export const HALL = { x0: -11, x1: 11, z0: -12, z1: 12, ceil: 7.4 };

export type Bay = { cz: number; half: number; spring: number };
export const GATE_BAYS: Bay[] = [-6, 0, 6].map((cz) => ({ cz, half: 2.2, spring: 3.6 }));
export const ARCADE_BAYS: Bay[] = [-6, 0, 6].map((cz) => ({ cz, half: 2.6, spring: 4.2 }));
export const COLUMN_X = [-6.5, 6.5];
export const COLUMN_Z = [-9, -3, 3, 9];
export const COLUMN_TOP = 4.2;

export function inOpening(bays: Bay[], y: number, z: number): boolean {
  if (y < 0) return false;
  for (const b of bays) {
    const dz = Math.abs(z - b.cz);
    if (dz >= b.half) continue;
    if (y <= b.spring) return true;
    const dy = y - b.spring;
    if (dz * dz + dy * dy < b.half * b.half) return true;
  }
  return false;
}

/** 1 bila titik terkena sinar matahari yang masuk lewat gerbang timur + lengkung serambi. */
export function sunVisible(p: V3): number {
  if (p[0] >= HALL.x1 - 0.02) return 1;
  if (p[1] > HALL.ceil - 0.02) return 0;
  const through = (wx: number, bays: Bay[]): boolean => {
    const t = (wx - p[0]) / SUN[0];
    return inOpening(bays, p[1] + t * SUN[1], p[2] + t * SUN[2]);
  };
  if (!through(HALL.x1, GATE_BAYS)) return 0;
  if (p[0] < 6.5 - 0.02 && !through(6.5, ARCADE_BAYS)) return 0;
  if (p[0] < -6.5 - 0.02 && !through(-6.5, ARCADE_BAYS)) return 0;
  return 1;
}

/** Proyeksi titik pada bidang gerbang (x = 11) ke lantai sepanjang sinar matahari. */
export function toFloor(y: number, z: number): [number, number] {
  const t = y / SUN[1];
  return [HALL.x1 - SUN[0] * t, z - SUN[2] * t];
}

// ── posisi tokoh utama ──
export const MALIK_POS: V3 = [0, 0.25, -8.2];
export const YAHYA_POS: V3 = [2.8, 0, -3.6];
export const REHAL_POS: V3 = [0, 0.25, -7.05];

export type Seat = { id: number; x: number; z: number; variant: number; row: number; bay: number; delay: number; yaw: number };
export function buildSeats(): Seat[] {
  const r = rng(77);
  const xs = [-5.6, -4.2, -2.8, 2.8, 4.2, 5.6];
  const zs = [-5.4, -3.6, -1.8, 0.0, 1.8];
  const out: Seat[] = [];
  let id = 0;
  zs.forEach((z, row) => {
    xs.forEach((x) => {
      if (Math.abs(x - YAHYA_POS[0]) < 0.01 && Math.abs(z - YAHYA_POS[2]) < 0.01) return;
      const bay = z < -2.7 ? 0 : z < 0.9 ? 1 : 2;
      out.push({
        id: id++,
        x: x + (r() - 0.5) * 0.35,
        z: z + (r() - 0.5) * 0.3,
        variant: Math.floor(r() * 8),
        row,
        bay,
        delay: Math.floor(r() * 46),
        yaw: Math.PI + (r() - 0.5) * 0.18, // menghadap -z (ke Imam)
      });
    });
  });
  return out;
}

export const LAMPS: { x: number; z: number; drop: number }[] = [
  { x: -3.4, z: -9, drop: 2.6 }, { x: 3.4, z: -9, drop: 2.9 },
  { x: -3.4, z: -3, drop: 2.5 }, { x: 3.4, z: -3, drop: 2.7 },
  { x: -3.4, z: 3, drop: 2.8 }, { x: 3.4, z: 3, drop: 2.6 },
  { x: -3.4, z: 9, drop: 2.7 }, { x: 3.4, z: 9, drop: 2.5 },
  { x: 0, z: -6.2, drop: 2.2 }, { x: 0, z: 4.5, drop: 2.4 },
  { x: -8.7, z: -3, drop: 3.0 }, { x: -8.7, z: 3, drop: 3.1 },
];

// ── jalan luar & bangunan tanah liat ──
export const STREET = { x0: 11, x1: 110, z0: -70, z1: 70 };
export type Building = { x: number; z: number; w: number; d: number; h: number; tone: number };
export function buildBuildings(): Building[] {
  const r = rng(31);
  const out: Building[] = [];
  // dinding timur alun-alun (lorong arak-arakan di z -9..-3)
  let z = -66;
  while (z < 66) {
    const w = 7 + r() * 8;
    const z1 = z + w;
    const overlapsAlley = z1 > -9 && z < -3;
    if (!overlapsAlley) out.push({ x: 50 + r() * 4, z: (z + z1) / 2, w: 9 + r() * 6, d: w, h: 5.5 + r() * 4.5, tone: r() });
    z = z1 + 0.6 + (overlapsAlley ? 8.5 : 0);
  }
  // sisi utara & selatan alun-alun
  for (const side of [-1, 1]) {
    let x = 20;
    while (x < 48) {
      const w = 7 + r() * 7;
      out.push({ x: x + w / 2, z: side * (36 + r() * 3), w, d: 8 + r() * 5, h: 4.5 + r() * 4, tone: r() });
      x += w + 0.8;
    }
  }
  // blok jauh (siluet)
  for (let i = 0; i < 14; i++) {
    out.push({ x: 72 + r() * 28, z: -60 + i * 9 + r() * 4, w: 10 + r() * 8, d: 8 + r() * 4, h: 6 + r() * 6, tone: r() });
  }
  return out;
}

function hull(pts: [number, number][]): [number, number][] {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: [number, number], a: [number, number], b: [number, number]): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: [number, number][] = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  const up: [number, number][] = [];
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  lo.pop(); up.pop();
  return lo.concat(up);
}

/** Poligon bayangan tiap bangunan di tanah (koordinat dunia x,z), searah matahari. */
let HULLS: [number, number][][] | null = null;
export function buildingShadowHulls(): [number, number][][] {
  if (HULLS) return HULLS;
  HULLS = buildBuildings().map((b) => {
    const pts: [number, number][] = [];
    for (const dx of [-b.w / 2, b.w / 2]) for (const dz of [-b.d / 2, b.d / 2]) for (const y of [0, b.h + 0.4]) pts.push([b.x + dx - (SUN[0] * y) / SUN[1], b.z + dz - (SUN[2] * y) / SUN[1]]);
    return hull(pts);
  });
  return HULLS;
}

export function inBuildingShadow(x: number, z: number): number {
  for (const h of buildingShadowHulls()) {
    let inside = true;
    for (let i = 0; i < h.length; i++) {
      const a = h[i], b = h[(i + 1) % h.length];
      if ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) { inside = false; break; }
    }
    if (inside) return 1;
  }
  return 0;
}

export function buildPalms(): { x: number; z: number; s: number; rot: number }[] {
  const r = rng(53);
  const out: { x: number; z: number; s: number; rot: number }[] = [];
  const spots: [number, number][] = [[16, 22], [17.5, -26], [30, 30], [34, -30], [44, 24], [13.5, -18], [14, 17], [40, -24], [27, 33], [24, -33], [46, 30]];
  spots.forEach(([x, z]) => out.push({ x, z, s: 0.9 + r() * 0.35, rot: r() * 6.28 }));
  return out;
}

// ── jalur arak-arakan (gajah, pawang, warga) ──
const SEG1_A: [number, number] = [20, 34];
const SEG1_LEN = 35; // z 34 -> -1
const ARC_R = 5;
const ARC_LEN = (Math.PI / 2) * ARC_R;
export type PathPt = { x: number; z: number; tx: number; tz: number };
export function pathAt(s: number): PathPt {
  if (s <= SEG1_LEN) return { x: SEG1_A[0], z: SEG1_A[1] - s, tx: 0, tz: -1 };
  if (s <= SEG1_LEN + ARC_LEN) {
    const a = (s - SEG1_LEN) / ARC_R; // 0..pi/2
    const cx = 25, cz = -1;
    return { x: cx - ARC_R * Math.cos(a), z: cz - ARC_R * Math.sin(a), tx: Math.sin(a), tz: -Math.cos(a) };
  }
  const q = s - SEG1_LEN - ARC_LEN;
  return { x: 25 + q, z: -6, tx: 1, tz: 0 };
}

/** Posisi di jalur + simpangan lateral (positif = sisi masjid). */
export function pathOffset(s: number, lat: number): { x: number; z: number; tx: number; tz: number } {
  const p = pathAt(s);
  return { x: p.x + p.tz * lat, z: p.z - p.tx * lat, tx: p.tx, tz: p.tz };
}

const S_TABLE: number[] = (() => {
  const t: number[] = [];
  let s = 15;
  for (let f = 0; f <= 2400; f++) {
    t.push(s);
    const v = lerp(0.05, 0.027, sstep(520, 600, f));
    s += v;
  }
  return t;
})();
export const procS = (f: number): number => S_TABLE[Math.max(0, Math.min(2400, Math.round(f)))];

// ── gurun kilas balik ──
export const DESERT = { cx: 700, cz: 0, half: 160 };
function ridge(u: number): number {
  const p = u - Math.floor(u);
  return p < 0.7 ? Math.pow(p / 0.7, 1.35) : 1 - smooth((p - 0.7) / 0.3);
}
export function desertH(x: number, z: number): number {
  const X = x - DESERT.cx, Z = z - DESERT.cz;
  const warp = 0.18 * (fbm(X / 55, Z / 55) - 0.5);
  const h1 = 9 * ridge(Z / 72 + 0.7 + warp);
  const h2 = 2.4 * ridge((Z * 0.8 + X * 0.6) / 26 + 0.3 + 0.2 * (fbm(X / 21 + 4, Z / 21) - 0.5));
  const h3 = 0.9 * ridge((Z * 0.3 - X * 0.95) / 9 + 0.5);
  let h = h1 + h2 + h3;
  const shore = sstep(-150, -205, Z);
  h = lerp(h, -1.6, shore);
  return h;
}
export function desertNormal(x: number, z: number): V3 {
  const e = 0.6;
  const dx = desertH(x + e, z) - desertH(x - e, z);
  const dz = desertH(x, z + e) - desertH(x, z - e);
  return norm([-dx / (2 * e), 1, -dz / (2 * e)]);
}
export const DESERT_SUN: V3 = norm([-0.9, 0.14, -0.38]);
export const SEA_Y = -1.15;

/** Titik puncak punggung bukit: z yang memaksimalkan tinggi di sekitar jalur Yahya. */
const CREST_X0 = DESERT.cx - 40;
const CREST_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let i = 0; i <= 90; i++) {
    const x = CREST_X0 + i;
    let best = 0, bh = -1e9;
    for (let z = -10; z <= 10; z += 0.5) {
      const h = desertH(x, z);
      if (h > bh) { bh = h; best = z; }
    }
    t.push(best);
  }
  // haluskan agar langkah tidak patah
  const o = t.slice();
  for (let k = 0; k < 6; k++) for (let i = 1; i < t.length - 1; i++) o[i] = (o[i - 1] + o[i] * 2 + o[i + 1]) / 4;
  return o;
})();
export function crestZ(x: number): number {
  const u = clamp(x - CREST_X0, 0, 89.999);
  const i = Math.floor(u);
  return lerp(CREST_TABLE[i], CREST_TABLE[i + 1], u - i);
}
export const YAHYA_DESERT_X = (f: number): number => DESERT.cx - 14 + (f - 811) * 0.037;

