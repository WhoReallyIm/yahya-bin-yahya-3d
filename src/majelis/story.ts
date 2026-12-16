// Tipe shot dan pengambilan sampel kamera. Meter, y ke atas, maju = -z.
import { V3, lerp, smooth, easeOut, clamp, add, dist } from "./math";
import type { PresetName } from "./lights";

export type Shot = {
  id: string;
  a: number; // frame awal (inklusif)
  b: number; // frame akhir (eksklusif)
  region: "main" | "desert";
  pos0: V3; pos1: V3; look0: V3; look1: V3;
  fov0: number; fov1: number; // derajat vertikal
  roll0?: number; roll1?: number; // derajat
  dof: number; // px di tinggi 1920
  focus?: V3; // titik fokus (default: titik pandang)
  light: PresetName;
  ease?: "lin" | "io" | "out";
  orbit?: { c: V3; r: number; a0: number; a1: number; h0: number; h1: number };
  dissolveIn?: number;
  hand?: number; // amplitudo getar tangan (m)
  note: string;
};

export type Cam = { pos: V3; look: V3; fov: number; roll: number; dof: number; focusDist: number };

export function shotIndex(shots: Shot[], f: number): number {
  for (let i = 0; i < shots.length; i++) if (f >= shots[i].a && f < shots[i].b) return i;
  return f < shots[0].a ? 0 : shots.length - 1;
}

export function camAt(s: Shot, f: number): Cam {
  const raw = clamp((f - s.a) / Math.max(1, s.b - s.a - 1), 0, 1);
  const k = s.ease === "out" ? easeOut(raw) : s.ease === "lin" ? raw : smooth(raw);
  let pos: V3;
  if (s.orbit) {
    const o = s.orbit;
    const ang = lerp(o.a0, o.a1, k);
    pos = [o.c[0] + o.r * Math.cos(ang), lerp(o.h0, o.h1, k), o.c[2] + o.r * Math.sin(ang)];
  } else {
    pos = [lerp(s.pos0[0], s.pos1[0], k), lerp(s.pos0[1], s.pos1[1], k), lerp(s.pos0[2], s.pos1[2], k)];
  }
  const lk = s.ease === "out" ? k : smooth(raw);
  const look: V3 = [lerp(s.look0[0], s.look1[0], lk), lerp(s.look0[1], s.look1[1], lk), lerp(s.look0[2], s.look1[2], lk)];
  const h = s.hand ?? 0.012;
  const hp: V3 = [h * Math.sin(f * 0.071), h * 0.7 * Math.sin(f * 0.053 + 1.3), h * Math.sin(f * 0.061 + 2.1)];
  const hl: V3 = [h * 0.6 * Math.sin(f * 0.047 + 0.4), h * 0.5 * Math.sin(f * 0.083), h * 0.6 * Math.sin(f * 0.059 + 3.0)];
  const p2 = add(pos, hp), l2 = add(look, hl);
  const focusPt = s.focus ?? look;
  return {
    pos: p2, look: l2,
    fov: lerp(s.fov0, s.fov1, smooth(raw)),
    roll: lerp(s.roll0 ?? 0, s.roll1 ?? 0, smooth(raw)),
    dof: s.dof,
    focusDist: dist(p2, focusPt),
  };
}

