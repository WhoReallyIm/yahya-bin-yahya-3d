// Tekstur prosedural: lantai tikar serambi (cahaya matahari dipanggang), jalan pasir, bukit pasir, dan sprite lunak.
import { V3, clamp, lerp, rng, vnoise, fbm, sstep } from "./math";
import * as L from "./layout";
import { DESERT_BOUNDS } from "./build";

const canvas = (w: number, h: number): HTMLCanvasElement => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};
const rgb = (c: V3, k = 1): string => `rgb(${Math.round(clamp(c[0] * k, 0, 1) * 255)},${Math.round(clamp(c[1] * k, 0, 1) * 255)},${Math.round(clamp(c[2] * k, 0, 1) * 255)})`;

// ───────── lantai serambi ─────────
export const FLOOR_BOUNDS: [number, number, number, number] = [L.HALL.x0, L.HALL.z0, L.HALL.x1 - L.HALL.x0, L.HALL.z1 - L.HALL.z0];

export function paintHallFloor(): HTMLCanvasElement {
  const W = 1024, Hh = 1024;
  const c = canvas(W, Hh);
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const pxx = W / FLOOR_BOUNDS[2], pxz = Hh / FLOOR_BOUNDS[3];
  g.fillStyle = "#6a4a2c";
  g.fillRect(0, 0, W, Hh);
  const r = rng(404);
  const tans: V3[] = [[0.8, 0.62, 0.38], [0.86, 0.7, 0.44], [0.74, 0.54, 0.31], [0.82, 0.58, 0.34], [0.7, 0.5, 0.3]];
  const matW = 1.15, matL = 2.1;
  for (let row = 0; row * matL - 0.6 < FLOOR_BOUNDS[3]; row++) {
    const off = (row % 2) * 0.5;
    for (let col = -1; col * matW < FLOOR_BOUNDS[2]; col++) {
      const x0 = (col + off) * matW * 1.0, z0 = row * matL - 0.6 * (col % 2);
      const px = x0 * pxx, pz = z0 * pxz, w = matW * pxx, h = matL * pxz;
      const base = tans[Math.floor(r() * tans.length)];
      g.save();
      g.beginPath();
      g.rect(px + 1.5, pz + 1.5, w - 3, h - 3);
      g.clip();
      g.fillStyle = rgb(base);
      g.fillRect(px, pz, w, h);
      g.lineWidth = 1;
      for (let k = -h; k < w + h; k += 4) {
        g.strokeStyle = "rgba(60,32,14,0.20)";
        g.beginPath(); g.moveTo(px + k, pz); g.lineTo(px + k + h, pz + h); g.stroke();
        g.strokeStyle = "rgba(255,225,160,0.13)";
        g.beginPath(); g.moveTo(px + k + 2, pz + h); g.lineTo(px + k + 2 + h, pz); g.stroke();
      }
      g.strokeStyle = "rgba(50,26,12,0.45)";
      g.lineWidth = 3;
      g.strokeRect(px + 5, pz + 5, w - 10, h - 10);
      g.lineWidth = 1;
      g.strokeStyle = "rgba(255,230,170,0.22)";
      g.strokeRect(px + 9, pz + 9, w - 18, h - 18);
      g.restore();
    }
  }
  // noda aus & debu
  for (let i = 0; i < 90; i++) {
    const x = r() * W, z = r() * Hh, rad = 12 + r() * 40;
    const gr = g.createRadialGradient(x, z, 0, x, z, rad);
    const dark = r() < 0.6;
    gr.addColorStop(0, dark ? "rgba(50,28,14,0.16)" : "rgba(255,226,170,0.12)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(x - rad, z - rad, rad * 2, rad * 2);
  }
  // cahaya matahari: visibilitas di tiap sudut piksel (anti-alias gratis)
  const vis = new Float32Array((W + 1) * (Hh + 1));
  for (let j = 0; j <= Hh; j++) {
    for (let i = 0; i <= W; i++) {
      const x = FLOOR_BOUNDS[0] + (i / W) * FLOOR_BOUNDS[2];
      const z = FLOOR_BOUNDS[1] + (j / Hh) * FLOOR_BOUNDS[3];
      vis[j * (W + 1) + i] = L.sunVisible([x, 0.03, z]);
    }
  }
  const img = g.getImageData(0, 0, W, Hh);
  const d = img.data;
  for (let j = 0; j < Hh; j++) {
    for (let i = 0; i < W; i++) {
      const v = (vis[j * (W + 1) + i] + vis[j * (W + 1) + i + 1] + vis[(j + 1) * (W + 1) + i] + vis[(j + 1) * (W + 1) + i + 1]) * 0.25;
      const x = FLOOR_BOUNDS[0] + ((i + 0.5) / W) * FLOOR_BOUNDS[2];
      const near = Math.exp(-(L.HALL.x1 - x) / 8.5);
      const sr = 0.68 + 0.2 * near, sg = 0.5 + 0.1 * near, sb = 0.6 + 0.03 * near;
      const k = (j * W + i) * 4;
      d[k] = clamp((d[k] / 255) * lerp(sr, 1.6, v), 0, 1.9) * 255 * 0.8;
      d[k + 1] = clamp((d[k + 1] / 255) * lerp(sg, 1.2, v), 0, 1.9) * 255 * 0.8;
      d[k + 2] = clamp((d[k + 2] / 255) * lerp(sb, 0.72, v), 0, 1.9) * 255 * 0.8;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ───────── jalan luar ─────────
export const STREET_BOUNDS: [number, number, number, number] = [L.STREET.x0, L.STREET.z0, L.STREET.x1 - L.STREET.x0, L.STREET.z1 - L.STREET.z0];

export function paintStreet(): HTMLCanvasElement {
  const W = 1024, Hh = 1024;
  const c = canvas(W, Hh);
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const [bx, bz, bw, bh] = STREET_BOUNDS;
  const X = (x: number): number => ((x - bx) / bw) * W;
  const Z = (z: number): number => ((z - bz) / bh) * Hh;
  const r = rng(909);
  const img = g.createImageData(W, Hh);
  for (let j = 0; j < Hh; j++) {
    for (let i = 0; i < W; i++) {
      const x = bx + (i / W) * bw, z = bz + (j / Hh) * bh;
      const n = fbm(x * 0.09, z * 0.09), n2 = vnoise(x * 0.6, z * 0.6);
      const t = clamp(0.5 + (n - 0.5) * 0.9, 0, 1);
      const k = (j * W + i) * 4;
      img.data[k] = (0.9 + 0.08 * t + 0.03 * n2) * 255 * 0.98;
      img.data[k + 1] = (0.66 + 0.1 * t + 0.03 * n2) * 255 * 0.98;
      img.data[k + 2] = (0.38 + 0.08 * t) * 255 * 0.98;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // jalur arak-arakan: tanah padat lebih gelap + jejak kaki
  g.lineCap = "round";
  for (let lane = -1; lane <= 1; lane += 2) {
    g.strokeStyle = "rgba(120,76,40,0.22)";
    g.lineWidth = 5;
    g.beginPath();
    for (let s = 0; s < 120; s += 1) {
      const p = L.pathOffset(s, lane * 2.2);
      if (s === 0) g.moveTo(X(p.x), Z(p.z)); else g.lineTo(X(p.x), Z(p.z));
    }
    g.stroke();
  }
  g.fillStyle = "rgba(110,70,38,0.22)";
  for (let i = 0; i < 1400; i++) {
    const s = r() * 110, lat = (r() - 0.5) * 9;
    const p = L.pathOffset(s, lat);
    g.beginPath();
    g.ellipse(X(p.x), Z(p.z), 1.4, 2.2, 0, 0, Math.PI * 2);
    g.fill();
  }
  // kerikil
  for (let i = 0; i < 1200; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(96,64,40,0.5)" : "rgba(250,225,170,0.4)";
    g.fillRect(r() * W, r() * Hh, 1.5 + r() * 1.5, 1.5 + r() * 1.5);
  }
  // ambang batu muka gerbang
  g.fillStyle = "rgba(214,178,120,0.9)";
  g.fillRect(X(11), Z(-12), X(13.4) - X(11), Z(12) - Z(-12));
  g.strokeStyle = "rgba(90,56,34,0.6)";
  g.lineWidth = 2;
  for (let z = -12; z <= 12; z += 1.5) { g.beginPath(); g.moveTo(X(11), Z(z)); g.lineTo(X(13.4), Z(z)); g.stroke(); }
  // bayangan bangunan (ungu-biru, tajam) searah matahari
  g.fillStyle = "rgba(58,40,104,0.6)";
  const sh = (x: number, y: number, z: number): [number, number] => [X(x - (L.SUN[0] * y) / L.SUN[1]), Z(z - (L.SUN[2] * y) / L.SUN[1])];
  for (const hp of L.buildingShadowHulls()) {
    g.beginPath();
    hp.forEach((q, i) => (i === 0 ? g.moveTo(X(q[0]), Z(q[1])) : g.lineTo(X(q[0]), Z(q[1]))));
    g.closePath();
    g.fill();
  }
  // bayangan kurma
  for (const p of L.buildPalms()) {
    const a = sh(p.x, 0, p.z), b2 = sh(p.x + 0.5, 8.6 * p.s, p.z);
    g.strokeStyle = "rgba(58,40,104,0.55)";
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b2[0], b2[1]); g.stroke();
    g.fillStyle = "rgba(58,40,104,0.5)";
    g.beginPath(); g.ellipse(b2[0], b2[1], 14, 5, Math.atan2(b2[1] - a[1], b2[0] - a[0]), 0, Math.PI * 2); g.fill();
  }
  return c;
}

// ───────── bukit pasir ─────────
export function paintDesert(): HTMLCanvasElement {
  const W = 512, Hh = 512;
  const c = canvas(W, Hh);
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const [bx, bz, bw, bh] = DESERT_BOUNDS();
  const img = g.createImageData(W, Hh);
  for (let j = 0; j < Hh; j++) {
    for (let i = 0; i < W; i++) {
      const x = bx + (i / W) * bw, z = bz + (j / Hh) * bh;
      const h = L.desertH(x, z);
      const n = fbm(x * 0.05, z * 0.05);
      const low = 1 - sstep(-1, 9, h);
      const r = 0.96 - 0.1 * low + 0.04 * n;
      const gg = 0.72 - 0.12 * low + 0.05 * n;
      const b = 0.42 - 0.1 * low + 0.04 * n;
      const k = (j * W + i) * 4;
      img.data[k] = r * 255; img.data[k + 1] = gg * 255; img.data[k + 2] = b * 255; img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ───────── sprite lunak (hanya kanal alfa dipakai oleh SOFT_FS / CARD) ─────────
export function paintRadial(): HTMLCanvasElement {
  const c = canvas(128, 128);
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.25, "rgba(255,255,255,0.55)");
  gr.addColorStop(0.6, "rgba(255,255,255,0.14)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return c;
}

export function paintDisc(): HTMLCanvasElement {
  const c = canvas(256, 256);
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.78, "rgba(255,255,255,1)");
  gr.addColorStop(0.86, "rgba(255,255,255,0.35)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  return c;
}

/** Awan debu: gumpalan berbulu lembut. */
export function paintPuff(): HTMLCanvasElement {
  const c = canvas(128, 128);
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const r = rng(3);
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, d = r() * 26;
    const x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, rad = 16 + r() * 18;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(255,255,255,0.22)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  return c;
}

/** Goresan angin memanjang (untuk pasir yang tertiup). */
export function paintStreak(): HTMLCanvasElement {
  const c = canvas(128, 16);
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const gr = g.createLinearGradient(0, 0, 128, 0);
  gr.addColorStop(0, "rgba(255,255,255,0)");
  gr.addColorStop(0.2, "rgba(255,255,255,0.7)");
  gr.addColorStop(0.5, "rgba(255,255,255,0.9)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.beginPath();
  g.ellipse(64, 8, 64, 5, 0, 0, Math.PI * 2);
  g.fill();
  return c;
}

/** Irisan berkas cahaya: bentuk lubang gerbang (persegi + setengah lingkaran) berbulu halus. */
export function paintShaft(): HTMLCanvasElement {
  const Wd = 256, Ht = 256;
  const c = canvas(Wd, Ht);
  const g = c.getContext("2d") as CanvasRenderingContext2D;
  const bay = L.GATE_BAYS[0];
  const totalH = bay.spring + bay.half; // 5,8 m
  const widthM = bay.half * 2;
  const mx = (m: number): number => (m / widthM) * Wd;
  const my = (m: number): number => Ht - (m / totalH) * Ht;
  g.fillStyle = "#fff";
  g.beginPath();
  g.moveTo(0, Ht);
  g.lineTo(0, my(bay.spring));
  g.arc(mx(bay.half), my(bay.spring), mx(bay.half), Math.PI, 0, false);
  g.lineTo(Wd, Ht);
  g.closePath();
  g.filter = "blur(5px)";
  g.fill();
  g.filter = "none";
  const r = rng(5);
  const streak = canvas(Wd, Ht);
  const sg = streak.getContext("2d") as CanvasRenderingContext2D;
  for (let i = 0; i < 26; i++) {
    const x = r() * Wd, w = 8 + r() * 22;
    const gr = sg.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, "rgba(255,255,255,0)");
    gr.addColorStop(0.5, `rgba(255,255,255,${0.35 + r() * 0.5})`);
    gr.addColorStop(1, "rgba(255,255,255,0)");
    sg.fillStyle = gr;
    sg.fillRect(x, 0, w, Ht);
  }
  sg.fillStyle = "rgba(255,255,255,0.42)";
  sg.fillRect(0, 0, Wd, Ht);
  g.globalCompositeOperation = "destination-in";
  g.drawImage(streak, 0, 0);
  g.globalCompositeOperation = "source-over";
  return c;
}

export const SHAFT_SIZE = (): [number, number] => [L.GATE_BAYS[0].half * 2, L.GATE_BAYS[0].spring + L.GATE_BAYS[0].half];
