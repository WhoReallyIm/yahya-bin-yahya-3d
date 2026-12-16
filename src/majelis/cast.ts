// Pemeran: posisi, arah, pose, dan cahaya tiap tokoh per frame. Murni logika (tanpa DOM) agar bisa dicek di Node.
import type { Pose, Face, Gesture, Action, Who, Prop, ElephantPose, View } from "./toon";
import { V3, clamp, lerp, smooth, sstep, rng } from "./math";
import * as L from "./layout";

export type ActorState = {
  id: string;
  kind: "person" | "elephant";
  who: Who;
  variant: number;
  pos: V3;
  yaw: number; // maju = (sin yaw, cos yaw)
  headYaw: number;
  pose: Omit<Pose, "view" | "head" | "flip" | "rim">;
  eleph?: ElephantPose;
  tilt: number;
  lit: number;
  region: "main" | "desert";
  height: number; // tinggi untuk pemeriksaan jarak lensa
  seated: boolean;
};

const PI = Math.PI;
const yawTo = (ax: number, az: number, bx: number, bz: number): number => Math.atan2(bx - ax, bz - az);
const wrap = (a: number): number => {
  let x = a;
  while (x > PI) x -= 2 * PI;
  while (x < -PI) x += 2 * PI;
  return x;
};
const blinkAt = (f: number, k: number): boolean => (f + k * 17) % 96 < 3;
const talkAmt = (f: number, on: boolean, seed: number): number => (on ? clamp(0.55 + 0.45 * Math.sin(f * 0.8 + seed) * Math.sin(f * 0.31 + seed * 2), 0, 1) : 0);

function litInterior(x: number, z: number, seated: boolean): number {
  const a = L.sunVisible([x, 0.05, z]);
  const b = L.sunVisible([x, seated ? 0.5 : 0.9, z]);
  return (a + b) / 2;
}
function litOutside(x: number, z: number): number {
  let v = 1 - L.inBuildingShadow(x, z);
  if (x > 47 && Math.abs(z + 6) < 5) v = Math.min(v, 1 - sstep(47, 56, x) * 0.85);
  return v;
}
function litAt(x: number, z: number, seated: boolean): number {
  return x < L.HALL.x1 - 0.1 ? litInterior(x, z, seated) : litOutside(x, z);
}

const SEATS = L.buildSeats();

type Run = { pts: [number, number][]; cum: number[]; total: number; dest: [number, number]; tf: number };
function mkRun(s: L.Seat, i: number): Run {
  const cz = [-6, 0, 6][s.bay];
  const dest: [number, number] = [13.8 + (i % 4) * 1.2, cz + (((i * 7) % 9) - 4) * 0.7];
  const pts: [number, number][] = [[s.x, s.z], [6.5, cz], [11.8, cz], dest];
  const cum = [0];
  for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  return { pts, cum, total: cum[cum.length - 1], dest, tf: 640 + ((i * 5) % 60) };
}
const RUNS: Run[] = SEATS.map(mkRun);
function runPos(r: Run, d: number): { x: number; z: number; yaw: number } {
  const dd = clamp(d, 0, r.total);
  let k = 1;
  while (k < r.cum.length - 1 && dd > r.cum[k]) k++;
  const t = (dd - r.cum[k - 1]) / Math.max(1e-6, r.cum[k] - r.cum[k - 1]);
  const a = r.pts[k - 1], b = r.pts[k];
  return { x: lerp(a[0], b[0], t), z: lerp(a[1], b[1], t), yaw: yawTo(a[0], a[1], b[0], b[1]) };
}

const RUN_SPEED = 0.17;
const STAND_UP = 8;

function student(f: number, i: number): ActorState {
  const s = SEATS[i], run = RUNS[i];
  const t0 = 451 + s.delay;
  const base = { who: "murid" as Who, variant: s.variant };
  const gateYaw = PI / 2;
  // sebelum bangkit
  if (f < t0) {
    const headK = smooth((f - (211 + (i % 9))) / 8);
    const headYaw = clamp(wrap(gateYaw - s.yaw), -1.2, 1.2) * headK;
    let face: Face = "khidmat";
    if (f >= 211 + (i % 9)) face = f < 250 ? "kaget" : f < t0 - 14 ? "heran" : "terburu";
    const gest: Gesture = i % 4 === 0 ? "kitab" : "paha";
    const prop: Prop | undefined = i % 4 === 0 ? "kitab" : undefined;
    const nod = f < 211 ? Math.sin(f * 0.045 + i) * 0.018 : f < 250 ? 0 : Math.sin(f * 0.12 + i) * 0.01;
    return {
      id: `m${i}`, kind: "person", ...base, pos: [s.x, 0, s.z], yaw: s.yaw, headYaw, tilt: nod, lit: litInterior(s.x, s.z, true),
      pose: { ...base, action: "bersimpuh", gesture: f < 211 || f > 240 ? gest : "turun", prop: f < 211 || f > 240 ? prop : undefined, face, blink: blinkAt(f, i), lean: f > t0 - 14 ? 10 : undefined },
      region: "main", height: 0.9, seated: true,
    };
  }
  const tr = f - t0;
  const dd = (tr - STAND_UP) * RUN_SPEED;
  if (tr < STAND_UP) {
    const k = tr / STAND_UP;
    return {
      id: `m${i}`, kind: "person", ...base, pos: [s.x, 0, s.z], yaw: yawTo(s.x, s.z, run.pts[1][0], run.pts[1][1]), headYaw: 0, tilt: 0, lit: litInterior(s.x, s.z, true),
      pose: { ...base, action: k < 0.5 ? "bersimpuh" : "berdiri", gesture: "turun", face: "terburu", lean: 12 },
      region: "main", height: k < 0.5 ? 0.9 : 1.72, seated: k < 0.5,
    };
  }
  if (dd < run.total) {
    const p = runPos(run, dd);
    return {
      id: `m${i}`, kind: "person", ...base, pos: [p.x, 0, p.z], yaw: p.yaw, headYaw: 0, tilt: 0, lit: litAt(p.x, p.z, false),
      pose: { ...base, action: "lari", gesture: "turun", face: "terburu", phase: ((dd / 1.9) % 1 + 1) % 1, dirt: 0.2 },
      region: "main", height: 1.72, seated: false,
    };
  }
  // sudah di luar: menonton, lalu mengikuti arak-arakan
  const arrive = t0 + STAND_UP + run.total / RUN_SPEED;
  if (f < run.tf) {
    const tw = (f - arrive) * 0.5;
    return {
      id: `m${i}`, kind: "person", ...base, pos: [run.dest[0], 0, run.dest[1]], yaw: yawTo(run.dest[0], run.dest[1], 22, -6) + Math.sin(i) * 0.4, headYaw: 0, tilt: Math.sin(tw + i) * 0.015, lit: litAt(run.dest[0], run.dest[1], false),
      pose: { ...base, action: "berdiri", gesture: Math.floor(f / 14 + i) % 3 === 0 ? "buka" : "jelaskan", face: i % 2 ? "kagum" : "senyum", talk: talkAmt(f, i % 3 !== 0, i), blink: blinkAt(f, i) },
      region: "main", height: 1.72, seated: false,
    };
  }
  const k = smooth((f - run.tf) / 120);
  const sS = L.procS(f) - 7 - (i % 8) * 1.5;
  const lat = (i % 2 ? 1 : -1) * (3.4 + (i % 4) * 0.8);
  const tgt = L.pathOffset(sS, clamp(lat, -7, 5.2));
  const x = lerp(run.dest[0], tgt.x, k), z = lerp(run.dest[1], tgt.z, k);
  const yaw = k < 0.98 ? yawTo(run.dest[0], run.dest[1], tgt.x, tgt.z) : yawTo(0, 0, tgt.tx, tgt.tz);
  const walking = k > 0 && k < 1 ? true : k >= 1;
  return {
    id: `m${i}`, kind: "person", ...base, pos: [x, 0, z], yaw, headYaw: 0, tilt: 0, lit: litAt(x, z, false),
    pose: { ...base, action: walking ? "jalan" : "berdiri", gesture: "turun", face: i % 2 ? "kagum" : "tenang", phase: (((f * 0.034 + i * 0.13) % 1) + 1) % 1 },
    region: "main", height: 1.72, seated: false,
  };
}

function malik(f: number): ActorState {
  const [mx, my, mz] = L.MALIK_POS;
  const yaw = 0; // menghadap +z, ke arah murid
  let face: Face = "tenang";
  let gesture: Gesture = "paha";
  let talk = 0;
  let lean = 0;
  let prop: Prop | undefined;
  let headYaw = 0;
  if (f < 211) {
    gesture = Math.floor(f / 38) % 2 === 0 ? "jelaskan" : "turun";
    talk = talkAmt(f, true, 1.3) * 0.7;
  } else if (f < 270) {
    gesture = "turun";
    face = "heran";
    headYaw = clamp(wrap(PI / 2 - yaw), -1.2, 1.2) * smooth((f - 211) / 10) * (1 - smooth((f - 250) / 18));
  } else if (f < 691) {
    gesture = "paha";
  } else if (f < 811) {
    headYaw = clamp(wrap(yawTo(mx, mz, L.YAHYA_POS[0], L.YAHYA_POS[2]) - yaw), -1.0, 1.0) * smooth((f - 700) / 20);
  } else if (f < 1021) {
    gesture = "paha";
  } else if (f < 1110) {
    face = "heran";
    lean = 6 * smooth((f - 1021) / 30);
    gesture = f > 1050 ? "buka" : "paha";
  } else if (f < 1231) {
    face = "heran";
    lean = 6;
    gesture = Math.floor(f / 30) % 2 ? "buka" : "jelaskan";
    talk = talkAmt(f, true, 2.2);
  } else if (f < 1381) {
    lean = 6 * (1 - smooth((f - 1231) / 40));
    gesture = "paha";
  } else if (f < 1500) {
    face = "heran";
    gesture = "paha";
  } else if (f < 1590) {
    face = "kagum";
    gesture = "paha";
  } else if (f < 1741) {
    face = "senyum";
    gesture = f > 1650 ? "dada" : "paha";
    talk = talkAmt(f, f > 1684 && f < 1716, 3.1) * 0.6;
  } else {
    face = "tenang";
    gesture = "kitab";
    prop = "kitab";
    lean = 4;
  }
  return {
    id: "malik", kind: "person", who: "malik", variant: 0, pos: [mx, my, mz], yaw, headYaw, tilt: Math.sin(f * 0.03) * 0.006, lit: litInterior(mx, mz, true),
    pose: { who: "malik", action: "bersimpuh", gesture, prop, face, talk, lean: lean || undefined, blink: blinkAt(f, 90) },
    region: "main", height: 0.95, seated: true,
  };
}

function yahya(f: number): ActorState {
  const [x, , z] = L.YAHYA_POS;
  const yaw = yawTo(x, z, 0, -8.2);
  let face: Face = "khidmat";
  let gesture: Gesture = "paha";
  let talk = 0;
  let lean = 0;
  let headYaw = 0;
  const gate = clamp(wrap(PI / 2 - yaw), -1.1, 1.1);
  if (f < 691) {
    face = "khidmat";
  } else if (f < 1021) {
    face = "tenang";
  } else if (f < 1231) {
    face = "tenang";
  } else if (f < 1381) {
    const k = smooth((f - 1231) / 18) * (1 - smooth((f - 1275) / 18));
    headYaw = gate * k;
    face = f < 1275 ? "menahan" : f < 1330 ? "menahan" : "tenang";
  } else if (f < 1531) {
    face = "mantap";
    lean = -2;
    gesture = f < 1396 ? "paha" : f < 1450 ? "dada" : "tunjuk";
    talk = talkAmt(f, f > 1410 && f < 1522, 0.7);
  } else if (f < 1741) {
    face = "khidmat";
  } else {
    face = "khidmat";
    lean = 8 * smooth((f - 1760) / 40);
  }
  return {
    id: "yahya", kind: "person", who: "yahya", variant: 0, pos: [x, 0, z], yaw, headYaw, tilt: Math.sin(f * 0.025) * 0.005, lit: litInterior(x, z, true),
    pose: { who: "yahya", action: "bersimpuh", gesture, face, talk, lean: lean || undefined, blink: blinkAt(f, 51) },
    region: "main", height: 0.9, seated: true,
  };
}

function yahyaGurun(f: number): ActorState {
  const x = L.YAHYA_DESERT_X(f);
  const z = L.crestZ(x);
  const y = L.desertH(x, z);
  const face: Face = f < 960 ? "sakit" : "menahan";
  return {
    id: "yahyaG", kind: "person", who: "yahya", variant: 0, pos: [x, y, z], yaw: PI / 2, headYaw: 0, tilt: 0, lit: 1,
    pose: { who: "yahya", action: "jalan", prop: "tongkatBungkus", face, phase: (((x - (L.DESERT.cx - 14)) / 1.05) % 1 + 1) % 1, lean: 8, wind: 0.8, dirt: 0.5, blink: blinkAt(f, 7) },
    region: "desert", height: 1.75, seated: false,
  };
}

const WARGA_N = 14;
function warga(f: number, i: number): ActorState {
  const r = rng(200 + i);
  const ds = -9 + ((i * 3.7) % 20) + r() * 1.2;
  const side = i % 2 ? 1 : -1;
  const lat = side > 0 ? 3.4 + (i % 4) * 0.45 : -(3.4 + (i % 3) * 0.9);
  const s = L.procS(f) + ds;
  const p = L.pathOffset(s, clamp(lat, -8, 5.2));
  const yaw = yawTo(0, 0, p.tx, p.tz) + (lat > 0 ? 0.5 : -0.5) * (f < 700 ? 1 : 0);
  const cheer = f > 150 && f < 760;
  return {
    id: `w${i}`, kind: "person", who: "warga", variant: i, pos: [p.x, 0, p.z], yaw, headYaw: 0, tilt: Math.sin(f * 0.2 + i) * (cheer ? 0.03 : 0.01), lit: litAt(p.x, p.z, false),
    pose: {
      who: "warga", variant: i, action: "jalan", gesture: cheer ? (Math.floor(f / 9 + i) % 2 ? "buka" : "jelaskan") : "turun",
      face: cheer ? (i % 3 === 0 ? "kaget" : i % 3 === 1 ? "kagum" : "senyum") : "tenang", talk: talkAmt(f, cheer, i * 1.7),
      phase: (((s / 1.6) % 1) + 1) % 1, blink: blinkAt(f, i),
    },
    region: "main", height: 1.7, seated: false,
  };
}

function pawang(f: number): ActorState {
  const s = L.procS(f) + 3.8;
  const p = L.pathOffset(s, 1.4);
  return {
    id: "pawang", kind: "person", who: "pawang", variant: 0, pos: [p.x, 0, p.z], yaw: yawTo(0, 0, p.tx, p.tz), headYaw: 0, tilt: 0, lit: litAt(p.x, p.z, false),
    pose: { who: "pawang", action: "jalan", prop: "ankus", gesture: "turun", face: "tenang", phase: (((s / 1.5) % 1) + 1) % 1, blink: blinkAt(f, 33) },
    region: "main", height: 1.72, seated: false,
  };
}

export const ELEPHANT_H = 3.2;
function gajah(f: number): ActorState {
  const s = L.procS(f);
  const p = L.pathOffset(s, 0);
  return {
    id: "gajah", kind: "elephant", who: "pawang", variant: 0, pos: [p.x, 0, p.z], yaw: yawTo(0, 0, p.tx, p.tz), headYaw: 0, tilt: 0, lit: litAt(p.x, p.z, false),
    pose: { who: "pawang", action: "jalan", face: "tenang" },
    eleph: { phase: (((s / 2.1) % 1) + 1) % 1, trunk: 0.15 + 0.15 * Math.sin(f * 0.04), mood: f > 215 && f < 260 ? "kaget" : "tenang", hiasan: true },
    region: "main", height: ELEPHANT_H, seated: false,
  };
}

export const SEAT_COUNT = SEATS.length;
export const WARGA_COUNT = WARGA_N;

export function castAt(f: number): ActorState[] {
  const out: ActorState[] = [malik(f), yahya(f), gajah(f), pawang(f), yahyaGurun(f)];
  for (let i = 0; i < SEATS.length; i++) out.push(student(f, i));
  for (let i = 0; i < WARGA_N; i++) out.push(warga(f, i));
  return out;
}

// ───────── pose akhir terhadap kamera ─────────
export type CamInfo = { pos: V3; right: V3; sunXZ: [number, number] };
export type FinalPose = { pose: Pose; facingRight: boolean };

function viewOf(yaw: number, px: number, pz: number, cam: CamInfo): { view: View; rightScreen: number } {
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  let cx = cam.pos[0] - px, cz = cam.pos[2] - pz;
  const l = Math.hypot(cx, cz) || 1;
  cx /= l; cz /= l;
  const c = clamp(fx * cx + fz * cz, -1, 1);
  const th = (Math.acos(c) * 180) / PI;
  const view: View = th < 28 ? "depan" : th < 68 ? "serong" : th < 120 ? "samping" : th < 140 ? "samping" : "belakang";
  return { view, rightScreen: fx * cam.right[0] + fz * cam.right[2] };
}

export function finalizePose(a: ActorState, cam: CamInfo): FinalPose {
  const body = viewOf(a.yaw, a.pos[0], a.pos[2], cam);
  const sunScreen = cam.sunXZ[0] * cam.right[0] + cam.sunXZ[1] * cam.right[2];
  const sideBody = body.view === "serong" || body.view === "samping";
  let flip = sideBody ? body.rightScreen < 0 : sunScreen > 0;
  let head: View | undefined;
  if (Math.abs(a.headYaw) > 0.02) {
    const h = viewOf(a.yaw + a.headYaw, a.pos[0], a.pos[2], cam);
    const hSide = h.view === "serong" || h.view === "samping";
    if (sideBody) {
      if (hSide && Math.sign(h.rightScreen) !== Math.sign(body.rightScreen)) head = "depan";
      else head = h.view;
    } else {
      head = h.view;
      if (hSide) flip = h.rightScreen < 0;
    }
  }
  const rimSide = flip ? 1 : -1;
  const useRim = a.lit > 0.5 && (!sideBody ? true : sunScreen * rimSide > 0.1);
  const pose: Pose = { ...a.pose, view: body.view, head, flip, rim: useRim ? "#ffd29a" : undefined };
  return { pose, facingRight: !flip };
}

export function poseKey(p: Pose): string {
  const q = (v: number | undefined, k: number): number => (v === undefined ? -1 : Math.round(v * k));
  return [p.who, p.variant ?? 0, p.view, p.head ?? "-", p.action, p.gesture ?? "-", p.prop ?? "-", p.face, q(p.talk, 4), p.flip ? 1 : 0, q(p.phase, 12), q(p.lean, 0.5), q(p.look, 2), p.blink ? 1 : 0, q(p.dirt, 4), q(p.wind, 4), p.rim ?? "-"].join("|");
}
