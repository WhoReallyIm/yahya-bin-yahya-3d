// "Majelis Imam Malik": karakter pria berjubah, 2D di Canvas2D, cel-shaded bertinta plum,
// mata + alis + mulut ekspresif. Pengganti toon.ts untuk kisah Yahya bin Yahya al-Laitsi.
// Kanvas kartu 600x1000, telapak kaki di y = 975, 1 unit = 470 px (dewasa 1,7 = 800 px).
// Tinggi tiap tokoh dikunci ke angka naskah (berdiri / bersimpuh) oleh fitScale().
export const CARD_W = 600;
export const CARD_H = 1000;
export const SOLE_Y = 975;
export const PX_PER_UNIT = 470;
export const ADULT_PX = 800;
export const INK = "#241726";

const HEAD_H = 229; // 3,5 tinggi kepala
const HEAD_W = HEAD_H / 0.94; // kepala bean
const LEG = HEAD_H * 1.4;
const LIMB = 15;
const LINE = 8;
const CX = 300;

export type View = "depan" | "serong" | "samping" | "belakang"; // serong & samping menghadap KANAN
export type Face =
  | "netral" | "tenang" | "senyum" | "fokus" | "terburu" | "yakin" | "kaget"
  | "takut" | "sakit" | "menyesal" | "sadar" | "sedih" | "berpikir" | "lega"
  | "khidmat" | "heran" | "menahan" | "mantap" | "kagum";
export type Action = "berdiri" | "jalan" | "lari" | "bersimpuh";
export type Who = "malik" | "yahya" | "murid" | "warga" | "pawang";
export type Gesture = "turun" | "paha" | "jelaskan" | "buka" | "dada" | "tunjuk" | "kitab";
export type Prop = "tongkat" | "tongkatBungkus" | "ankus" | "kitab";

export type Pose = {
  who: Who;
  variant?: number; // murid / warga: 0..7
  view: View;
  head?: View; // arah kepala bila beda dari badan (menoleh)
  action: Action;
  gesture?: Gesture;
  prop?: Prop;
  face: Face;
  talk?: number; // 0..1 bukaan mulut saat bicara
  flip?: boolean; // cermin: menghadap kiri
  phase?: number; // 0..1 siklus jalan / lari
  lean?: number; // derajat condong ke depan
  look?: number; // -1..1 lirikan
  blink?: boolean;
  dirt?: number; // 0..1 debu
  wind?: number; // -1..1 angin: ekor sorban & ujung jubah
  rim?: string; // cahaya tepi dalam, mis. "#ffcf9e"
};

export type Hat = "polos" | "imamah" | "lilit" | "taqiyah" | "kerudung" | "kain";
export type Look = {
  skin: string; hair: string; robe: string; inner: string; pants: string; shoes: string; accent: string;
  hat: Hat; hatColor: string; hatTrim: string;
  beard: 0 | 1 | 2 | 3; // tanpa, bayangan tipis, pendek, panjang
  beardColor: string;
  age: 0 | 1 | 2;
  hem: number; // panjang jubah dari pinggul (px)
  longPants?: boolean; // celana panjang terlihat di bawah baju (musafir)
  cloak?: string; // selendang diagonal
  sash?: string; // ikat pinggang
  build: number;
  stand: number; sit: number; // tinggi dalam unit
  stride: number; bob: number;
  lean: { berdiri: number; jalan: number; lari: number; bersimpuh: number };
};

const base = (o: Partial<Look>): Look => ({
  skin: "#e0a77c", hair: "#2a1d24", robe: "#b5563a", inner: "#e9d3a8", pants: "#7b5a43", shoes: "#4c3426", accent: "#8c2d3a",
  hat: "polos", hatColor: "#efe6d2", hatTrim: "#c9a55a", beard: 0, beardColor: "#2a1d24", age: 0,
  hem: 250, build: 1, stand: 1.72, sit: 0.88, stride: 80, bob: 14,
  lean: { berdiri: 2, jalan: 4, lari: 15, bersimpuh: 3 },
  ...o,
});

export const OUTFITS: Record<Who, Look> = {
  malik: base({
    skin: "#e6b48a", hair: "#cfc6d2", robe: "#f2e7cf", inner: "#c9a14e", pants: "#8c7a60", shoes: "#5a3a2a", accent: "#8c2d3a",
    hat: "imamah", hatColor: "#faf4e6", hatTrim: "#c9a14e", beard: 3, beardColor: "#e4dde6", age: 1,
    hem: 258, cloak: "#8c2d3a", build: 1.1, stand: 1.72, sit: 0.95, stride: 66, bob: 10,
    lean: { berdiri: 0, jalan: 2, lari: 10, bersimpuh: 2 },
  }),
  yahya: base({
    skin: "#c98f63", hair: "#2b1d1f", robe: "#1d7077", inner: "#ead9b4", pants: "#6b4a38", shoes: "#46301f", accent: "#b5462d",
    hat: "lilit", hatColor: "#e6d0a0", hatTrim: "#b07a46", beard: 1, beardColor: "#2b1d1f", age: 0,
    hem: 172, longPants: true, sash: "#b5462d", build: 1.02, stand: 1.75, sit: 0.9, stride: 88, bob: 18,
    lean: { berdiri: 3, jalan: 6, lari: 16, bersimpuh: 4 },
  }),
  murid: base({}),
  warga: base({}),
  pawang: base({
    skin: "#a2683f", hair: "#2a1a18", robe: "#c98a2a", inner: "#f0dcae", pants: "#e8dcc0", shoes: "#4a2f1f", accent: "#b8352c",
    hat: "kain", hatColor: "#b8352c", hatTrim: "#e8b84a", beard: 1, beardColor: "#2a1a18", age: 1,
    hem: 160, longPants: true, sash: "#b8352c", build: 1.06, stand: 1.72, sit: 0.88, stride: 76, bob: 14,
  }),
};

// Murid majelis: jubah polos warna tanah, usia & penutup kepala beragam.
export const MURID_LOOKS: Look[] = [
  base({ robe: "#b5563a", hat: "taqiyah", hatColor: "#efe6d2", skin: "#e0a77c", stand: 1.74, sit: 0.88 }),
  base({ robe: "#c98f2c", hat: "lilit", hatColor: "#f0e2bd", hatTrim: "#a8742c", skin: "#c68f66", beard: 2, beardColor: "#3a2a26", age: 1, stand: 1.72, sit: 0.88 }),
  base({ robe: "#6f7d3a", hat: "polos", hair: "#3a2a24", skin: "#d9a074", beard: 1, beardColor: "#3a2a24", stand: 1.75, sit: 0.9 }),
  base({ robe: "#7a4a34", hat: "lilit", hatColor: "#d8b887", hatTrim: "#8f5a3a", skin: "#c28a63", beard: 3, beardColor: "#bdb4bc", age: 2, build: 1.04, stand: 1.7, sit: 0.85 }),
  base({ robe: "#a8442b", inner: "#f0dcae", hat: "taqiyah", hatColor: "#e6c27a", skin: "#eab88c", stand: 1.73, sit: 0.87 }),
  base({ robe: "#5e8062", hat: "taqiyah", hatColor: "#d9d0b4", hatTrim: "#7a9a72", skin: "#b57d58", beard: 2, beardColor: "#2a1d24", build: 0.97, stand: 1.72, sit: 0.88 }),
  base({ robe: "#cfae7a", hat: "lilit", hatColor: "#8f4a3a", hatTrim: "#c98c5a", skin: "#dcaa80", age: 1, stand: 1.75, sit: 0.9 }),
  base({ robe: "#8a4b57", hat: "polos", hair: "#4a3329", skin: "#d49a70", beard: 2, beardColor: "#4a3329", age: 1, stand: 1.71, sit: 0.86 }),
];

// Warga luar masjid: lebih meriah; dua variasi perempuan berkerudung.
export const WARGA_LOOKS: Look[] = [
  base({ robe: "#34508a", hat: "taqiyah", hatColor: "#f0e6d0", skin: "#d9a074", hem: 240, stand: 1.72 }),
  base({ robe: "#d9892b", hat: "lilit", hatColor: "#f4ead0", hatTrim: "#b8652a", skin: "#c68f66", beard: 2, beardColor: "#3a2a26", stand: 1.74 }),
  base({ robe: "#2e2a4e", hat: "kerudung", hatColor: "#c2433f", hatTrim: "#e8b84a", skin: "#e0a77c", hem: 262, build: 0.94, stand: 1.62, beard: 0 }),
  base({ robe: "#3f7a4f", hat: "lilit", hatColor: "#e8dcc0", hatTrim: "#3f7a4f", skin: "#b57d58", beard: 1, stand: 1.73 }),
  base({ robe: "#b03a3a", hat: "polos", hair: "#2a1d24", skin: "#e8b48a", stand: 1.7 }),
  base({ robe: "#3a2a4a", hat: "kerudung", hatColor: "#e0a030", hatTrim: "#b03a3a", skin: "#d49a70", hem: 262, build: 0.94, stand: 1.6 }),
  base({ robe: "#7a6a3a", hat: "kain", hatColor: "#d9892b", hatTrim: "#f0dcae", skin: "#a2683f", beard: 2, beardColor: "#2a1a18", stand: 1.75 }),
  base({ robe: "#d8c8a0", hat: "taqiyah", hatColor: "#5a3a6a", hatTrim: "#d8b887", skin: "#dcaa80", age: 1, beard: 3, beardColor: "#cfc6d2", stand: 1.7 }),
];

export function lookOf(pose: Pose): Look {
  const v = pose.variant ?? 0;
  if (pose.who === "murid") return MURID_LOOKS[v % MURID_LOOKS.length];
  if (pose.who === "warga") return WARGA_LOOKS[v % WARGA_LOOKS.length];
  return OUTFITS[pose.who];
}

type P = [number, number];
type Ctx = CanvasRenderingContext2D;

function shade(hex: string, k = 0.66): string {
  const n = parseInt(hex.slice(1), 16);
  // bayangan selalu digeser ke ungu-biru, tidak pernah ke cokelat
  const r = Math.round((n >> 16) * k * 0.94);
  const g = Math.round(((n >> 8) & 255) * k * 0.92);
  const b = Math.round(Math.min(255, (n & 255) * k * 1.1 + 16));
  return `rgb(${r},${g},${b})`;
}

/** Bentuk cel-shaded: siluet tinta digeser (3,4) px, warna dasar, satu bidang bayangan bertepi keras, garis tinta. */
export function cel(c: Ctx, color: string, path: (p: Path2D) => void, shadow?: (p: Path2D) => void, width = LINE, k = 0.66): void {
  const body = new Path2D();
  path(body);
  body.closePath();
  c.save();
  c.translate(3, 4);
  c.fillStyle = INK;
  c.strokeStyle = INK;
  c.lineWidth = width;
  c.fill(body);
  c.stroke(body);
  c.restore();
  c.fillStyle = color;
  c.fill(body);
  if (shadow) {
    const s = new Path2D();
    shadow(s);
    s.closePath();
    c.save();
    c.clip(body);
    c.fillStyle = shade(color, k);
    c.fill(s);
    c.restore();
  }
  c.strokeStyle = INK;
  c.lineWidth = width;
  c.stroke(body);
}

export function curve(c: Ctx, pts: P[], width: number, color = INK): void {
  c.beginPath();
  c.moveTo(...pts[0]);
  if (pts.length === 3) c.quadraticCurveTo(...pts[1], ...pts[2]);
  else pts.slice(1).forEach((p) => c.lineTo(...p));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function dot(c: Ctx, [x, y]: P, r: number, color = INK): void {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = color;
  c.fill();
}

export const poly = (pts: P[]) => (p: Path2D) => {
  p.moveTo(...pts[0]);
  pts.slice(1).forEach((q) => p.lineTo(...q));
};

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

// ───────────────────────── wajah (mata + alis) ─────────────────────────

type Eye = "buka" | "tutup" | "senang" | "pejam"; // tutup = lengkung turun, pejam = > <
type FaceDef = {
  eye: Eye;
  lid: number; // 0..1 bukaan kelopak atas
  r?: number;
  pupil: number;
  look: [number, number];
  brow: [number, number]; // [ujung luar, ujung dalam] relatif pusat mata; negatif = naik
  browR?: [number, number]; // alis kanan layar (beda sisi = alis naik sebelah)
  sweat?: boolean;
};

export const FACES: Record<Face, FaceDef> = {
  netral: { eye: "buka", lid: 1, pupil: 9, look: [0.2, 0], brow: [-46, -46] },
  tenang: { eye: "buka", lid: 0.7, pupil: 9, look: [0.2, 0.1], brow: [-48, -55] },
  senyum: { eye: "senang", lid: 1, pupil: 9, look: [0, 0], brow: [-46, -54] },
  fokus: { eye: "buka", lid: 0.72, pupil: 8, look: [0.6, 0], brow: [-47, -32] },
  terburu: { eye: "buka", lid: 0.9, pupil: 7, look: [0.9, 0], brow: [-52, -30], sweat: true },
  yakin: { eye: "buka", lid: 0.7, pupil: 9, look: [0.5, -0.1], brow: [-52, -40], browR: [-62, -50] },
  kaget: { eye: "buka", lid: 1, r: 1.16, pupil: 5, look: [0, 0.2], brow: [-60, -68] },
  takut: { eye: "buka", lid: 1, r: 1.1, pupil: 5, look: [0, 0.8], brow: [-42, -70], sweat: true },
  sakit: { eye: "pejam", lid: 1, pupil: 9, look: [0, 0], brow: [-36, -58] },
  menyesal: { eye: "buka", lid: 0.55, pupil: 8, look: [0.1, 0.8], brow: [-34, -60] },
  sadar: { eye: "buka", lid: 1, pupil: 8, look: [0.3, 0.2], brow: [-44, -60] },
  sedih: { eye: "tutup", lid: 1, pupil: 9, look: [0, 0], brow: [-34, -58] },
  berpikir: { eye: "buka", lid: 0.85, pupil: 9, look: [-0.8, -0.7], brow: [-44, -44], browR: [-62, -56] },
  lega: { eye: "tutup", lid: 1, pupil: 9, look: [0, 0], brow: [-50, -56] },
  // baru untuk kisah ini
  khidmat: { eye: "buka", lid: 0.64, pupil: 8, look: [0.1, 0.8], brow: [-44, -58] }, // tatapan turun, tenang
  heran: { eye: "buka", lid: 1, r: 1.06, pupil: 8, look: [0.6, -0.15], brow: [-46, -38], browR: [-74, -62] }, // alis naik sebelah
  menahan: { eye: "buka", lid: 0.84, pupil: 8, look: [0.95, 0.05], brow: [-40, -56] }, // melirik ke gerbang, bibir ditekan
  mantap: { eye: "buka", lid: 0.8, pupil: 9, look: [0.4, 0], brow: [-50, -44], browR: [-52, -44] }, // lurus, berwibawa
  kagum: { eye: "senang", lid: 1, pupil: 9, look: [0, 0], brow: [-56, -66] }, // mata melengkung, alis terangkat lembut
};

function drawEyes(c: Ctx, pose: Pose, L: Look, cy: number, view: View): void {
  const d = FACES[pose.face];
  const gap = HEAD_W * 0.26;
  const mid = CX + (view === "serong" ? 34 : 0);
  const y = cy + 12;
  const eyes: { x: number; side: number; sx: number }[] =
    view === "samping"
      ? [{ x: CX + 66, side: 1, sx: 0.8 }]
      : [
          { x: mid - gap / 2, side: -1, sx: 1 },
          { x: mid + gap / 2, side: 1, sx: view === "serong" ? 0.86 : 1 },
        ];
  for (const e of eyes) {
    const R = 27 * (d.r ?? 1);
    const kind: Eye = pose.blink ? "tutup" : d.eye;
    if (kind === "buka") {
      const white = new Path2D();
      white.ellipse(e.x, y, R * e.sx, R, 0, 0, Math.PI * 2);
      const top = y + R - 2 * R * d.lid;
      c.save();
      c.beginPath();
      c.rect(e.x - 60, top, 120, 120);
      c.clip();
      c.fillStyle = "#fffaf2";
      c.fill(white);
      const lx = pose.look ?? d.look[0];
      dot(c, [e.x + lx * 10 * e.sx, y + d.look[1] * 10 + (1 - d.lid) * 8], d.pupil);
      c.strokeStyle = INK;
      c.lineWidth = 6;
      c.stroke(white);
      c.restore();
      if (d.lid < 1) {
        const half = Math.sqrt(Math.max(0, R * R - (top - y) ** 2)) * e.sx;
        curve(c, [[e.x - half - 2, top], [e.x + half + 2, top]], 8);
      }
    } else if (kind === "pejam") {
      curve(c, [[e.x + e.side * 22, y - 15], [e.x - e.side * 14, y], [e.x + e.side * 22, y + 15]], 9);
    } else {
      const k = kind === "senang" ? -1 : 1;
      curve(c, [[e.x - 23 * e.sx, y - k * 5], [e.x, y + k * 19], [e.x + 23 * e.sx, y - k * 5]], 9);
    }
    // kantung mata tipis untuk usia matang
    if (L.age >= 1) curve(c, [[e.x - 20 * e.sx, y + 36], [e.x, y + 42], [e.x + 20 * e.sx, y + 36]], 3.5);
    const [outer, inner] = e.side > 0 && d.browR ? d.browR : d.brow;
    cel(
      c,
      INK,
      poly([
        [e.x + e.side * 25 * e.sx, y + outer],
        [e.x - e.side * 24 * e.sx, y + inner - 6],
        [e.x - e.side * 26 * e.sx, y + inner + 6],
      ]),
      undefined,
      4,
    );
  }
  if (d.sweat) {
    const x = view === "samping" ? CX + 8 : mid - 88;
    cel(c, "#bfe6ff", (p) => {
      p.moveTo(x, y - 62);
      p.bezierCurveTo(x + 24, y - 30, x + 14, y - 14, x, y - 14);
      p.bezierCurveTo(x - 14, y - 14, x - 24, y - 30, x, y - 62);
    }, undefined, 5);
  }
}

// ───────────────────────── mulut ─────────────────────────

type Mouth =
  | "datar" | "tipis" | "lebar" | "tegas" | "gigit" | "miring" | "menganga" | "gemetar" | "meringis" | "turun" | "o"
  | "sedih" | "mikir" | "lega" | "kecil" | "tanya" | "tekan" | "mantap" | "hangat";
export const MOUTHS: Record<Face, Mouth> = {
  netral: "datar", tenang: "tipis", senyum: "lebar", fokus: "tegas", terburu: "gigit", yakin: "miring", kaget: "menganga",
  takut: "gemetar", sakit: "meringis", menyesal: "turun", sadar: "o", sedih: "sedih", berpikir: "mikir", lega: "lega",
  khidmat: "kecil", heran: "tanya", menahan: "tekan", mantap: "mantap", kagum: "hangat",
};
const MOUTH_IN = "#6a2436";
const TONGUE = "#d9696b";

function drawMouth(c: Ctx, pose: Pose, cy: number, view: View): void {
  const x = CX + (view === "samping" ? 72 : view === "serong" ? 38 : 0);
  const y = cy + 70;
  c.save();
  c.translate(x, y);
  c.scale(view === "samping" ? 0.78 : view === "serong" ? 0.92 : 1, 1);
  const q = (a: P, b: P, d: P, w = 7) => curve(c, [a, b, d], w);
  const fill = (path: (p: Path2D) => void, inner: (() => void) | null = null) => {
    const m = new Path2D();
    path(m);
    m.closePath();
    c.fillStyle = MOUTH_IN;
    c.fill(m);
    if (inner) {
      c.save();
      c.clip(m);
      inner();
      c.restore();
    }
    c.strokeStyle = INK;
    c.lineWidth = 6;
    c.stroke(m);
  };
  const teeth = (top: number, h: number) => {
    c.fillStyle = "#fffaf2";
    c.fillRect(-50, top, 100, h);
  };
  const tongue = (ty: number) => {
    c.fillStyle = TONGUE;
    c.beginPath();
    c.ellipse(4, ty, 18, 11, 0, 0, Math.PI * 2);
    c.fill();
  };
  const kind = MOUTHS[pose.face];
  const talk = clamp(pose.talk ?? 0, 0, 1);
  const talkable = !["menganga", "o", "meringis", "gemetar", "gigit"].includes(kind);
  if (talk > 0.04 && talkable) {
    // bicara: celah mulut membuka sesuai talk, sudut mulut ikut suasana wajah
    const h = 6 + 30 * talk;
    const w = kind === "lebar" || kind === "hangat" ? 38 : 30;
    fill((p) => p.roundRect(-w / 2, -4, w, h, Math.min(14, h / 2 + 2)), () => { teeth(-6, Math.min(12, h * 0.45)); if (h > 20) tongue(h - 8); });
    if (kind === "lebar" || kind === "hangat") {
      q([-w / 2 - 8, -10], [-w / 2 - 4, -4], [-w / 2, 2], 4);
      q([w / 2 + 8, -10], [w / 2 + 4, -4], [w / 2, 2], 4);
    }
    c.restore();
    return;
  }
  switch (kind) {
    case "datar": q([-17, 0], [0, 4], [17, 0]); break;
    case "tipis": q([-21, -2], [0, 11], [21, -2]); break;
    case "kecil": q([-14, 1], [0, 8], [14, 1], 6); break;
    case "lebar":
      fill((p) => { p.moveTo(-33, -7); p.quadraticCurveTo(0, -1, 33, -7); p.bezierCurveTo(22, 30, -22, 30, -33, -7); }, () => { teeth(-12, 15); tongue(21); });
      break;
    case "hangat":
      // senyum tertutup hangat dengan lesung pipi
      q([-30, -6], [0, 19], [30, -6], 8);
      q([-36, -12], [-32, -8], [-31, -2], 4);
      q([36, -12], [32, -8], [31, -2], 4);
      break;
    case "tegas": q([-20, 3], [2, 6], [24, -5], 8); break;
    case "mantap":
      // bibir terbuka sedikit, sudut naik tipis: bicara mantap
      fill((p) => p.roundRect(-22, -4, 44, 17, 8), () => teeth(-6, 8));
      q([-30, -4], [-26, -2], [-22, 2], 4);
      q([30, -6], [26, -3], [22, 2], 4);
      break;
    case "tekan":
      // bibir ditekan rapat menahan diri, sudut turun, dagu berkerut
      q([-23, 3], [0, -1], [23, 3], 8);
      q([-27, 8], [-25, 4], [-23, 3], 4);
      q([27, 8], [25, 4], [23, 3], 4);
      curve(c, [[-9, 20], [0, 17], [9, 20]], 3.5);
      break;
    case "tanya":
      // heran bertanya: bibir terbuka kecil, miring ke satu sisi
      fill((p) => p.ellipse(7, 7, 13, 11, -0.25, 0, Math.PI * 2), () => teeth(-6, 6));
      q([-24, 2], [-14, -1], [-6, 3], 5);
      break;
    case "gigit":
      fill((p) => p.roundRect(-24, -8, 50, 21, 8), () => teeth(-12, 30));
      curve(c, [[-22, 3], [24, 2]], 4);
      break;
    case "miring": q([-23, 5], [8, 15], [27, -9], 8); q([24, -15], [31, -10], [33, -3], 5); break;
    case "menganga":
      fill((p) => p.ellipse(2, 8, 20, 27, 0.08, 0, Math.PI * 2), () => { teeth(-22, 12); tongue(31); });
      break;
    case "gemetar":
      fill((p) => { p.moveTo(-28, 9); p.quadraticCurveTo(-14, -12, 0, -2); p.quadraticCurveTo(14, -12, 28, 7); p.quadraticCurveTo(0, 24, -28, 9); }, () => tongue(19));
      break;
    case "meringis":
      fill((p) => { p.moveTo(-33, -3); p.quadraticCurveTo(0, -14, 33, -5); p.lineTo(27, 18); p.quadraticCurveTo(0, 9, -29, 20); }, () => teeth(-20, 45));
      q([-31, 8], [0, -1], [30, 7], 4);
      [-11, 11].forEach((dx) => curve(c, [[dx, -8], [dx, 12]], 3));
      break;
    case "turun": q([-20, 7], [0, -7], [20, 6]); break;
    case "o": fill((p) => p.ellipse(0, 4, 10, 12, 0, 0, Math.PI * 2)); break;
    case "sedih": q([-24, 11], [0, -11], [24, 11]); break;
    case "mikir": q([-6, 4], [10, -3], [26, 1]); break;
    case "lega": q([-26, -4], [0, 17], [26, -4], 8); q([-31, -8], [-27, -5], [-26, 0], 4); q([31, -8], [27, -5], [26, 0], 4); break;
  }
  c.restore();
}

// ───────────────────────── kepala, rambut, janggut, penutup kepala ─────────────────────────

function headPath(cy: number) {
  const rx = HEAD_W / 2;
  const ry = HEAD_H / 2;
  return (p: Path2D) => {
    p.moveTo(CX, cy - ry);
    p.bezierCurveTo(CX + rx * 0.86, cy - ry, CX + rx * 1.13, cy + ry * 0.12, CX + rx * 0.74, cy + ry * 0.72);
    p.bezierCurveTo(CX + rx * 0.4, cy + ry * 1.09, CX - rx * 0.4, cy + ry * 1.09, CX - rx * 0.74, cy + ry * 0.72);
    p.bezierCurveTo(CX - rx * 1.13, cy + ry * 0.12, CX - rx * 0.86, cy - ry, CX, cy - ry);
  };
}

/** Rambut rapi bulat: terlihat di bawah penutup kepala (pelipis, tengkuk) atau saat tanpa penutup. */
function drawHair(c: Ctx, L: Look, view: View, cy: number): void {
  const t = cy - HEAD_H / 2;
  const Lx = CX - HEAD_W / 2;
  const R = CX + HEAD_W / 2;
  const shadowSide = poly([[CX + 30, t - 60], [R + 60, t - 40], [R + 60, cy + 130], [CX + 76, cy + 90]]);
  const crown = (p: Path2D, endY: number) => {
    p.moveTo(Lx + 2, endY);
    p.bezierCurveTo(Lx - 12, t - 8, CX - 55, t - 26, CX, t - 18);
    p.bezierCurveTo(CX + 70, t - 26, R + 12, t - 4, R - 2, endY);
  };
  if (view === "belakang") {
    cel(c, L.hair, (p) => {
      crown(p, cy + 22);
      p.bezierCurveTo(R - 18, cy + 92, CX + 40, cy + 92, CX, cy + 84);
      p.bezierCurveTo(CX - 40, cy + 92, Lx + 18, cy + 92, Lx + 2, cy + 22);
    }, shadowSide);
    curve(c, [[CX - 12, t + 26], [CX + 16, t + 14], [CX + 20, t + 46]], 6);
    return;
  }
  const shift = view === "serong" ? 26 : 0;
  if (view === "samping") {
    cel(c, L.hair, (p) => {
      p.moveTo(R - 12, t + 62);
      p.bezierCurveTo(R - 24, t - 6, CX + 20, t - 28, CX - 20, t - 16);
      p.bezierCurveTo(Lx - 4, t - 4, Lx - 14, cy + 30, Lx + 22, cy + 76);
      p.quadraticCurveTo(CX - 52, cy + 74, CX - 42, cy + 26);
      p.quadraticCurveTo(CX - 34, cy - 40, CX + 22, cy - 52);
      p.quadraticCurveTo(CX + 78, cy - 58, R - 12, t + 62);
    }, poly([[Lx - 30, t - 30], [CX - 52, t - 30], [CX - 66, cy + 100], [Lx - 30, cy + 100]]));
    return;
  }
  cel(c, L.hair, (p) => {
    crown(p, cy + 2);
    p.lineTo(R - 20, cy - 20);
    p.quadraticCurveTo(R - 24, t + 38, CX + 36 + shift, t + 34);
    p.quadraticCurveTo(CX + shift, t + 56, CX - 40 + shift, t + 38);
    p.quadraticCurveTo(Lx + 26, t + 52, Lx + 22, cy - 20);
  }, shadowSide);
}

/** Janggut: bayangan tipis (1), pendek (2), panjang sepanjang dada (3). Bercak kulit di mulut menjaga mulut terbaca. */
function drawBeard(c: Ctx, L: Look, view: View, cy: number): void {
  if (L.beard === 0 || view === "belakang") return;
  const t = view === "samping" ? 1 : view === "serong" ? 0.5 : 0;
  const rx = HEAD_W / 2;
  const sh = 74 * t;
  const X = (x: number) => Math.min(x + sh * Math.pow(clamp((x - (CX - rx)) / (2 * rx), 0, 1), 0.6), CX + rx * 0.9);
  if (L.beard === 1) {
    c.save();
    const clipP = new Path2D();
    headPath(cy)(clipP);
    clipP.closePath();
    c.clip(clipP);
    c.globalAlpha = 0.42;
    c.fillStyle = L.beardColor;
    c.beginPath();
    c.moveTo(X(CX - rx - 10), cy + 14);
    c.quadraticCurveTo(X(CX), cy + 70, X(CX + rx + 10), cy + 14);
    c.lineTo(X(CX + rx + 10), cy + 200);
    c.lineTo(X(CX - rx - 10), cy + 200);
    c.closePath();
    c.fill();
    c.restore();
    return;
  }
  const len = L.beard === 3 ? 96 : 14;
  const wide = L.beard === 3 ? 12 : 2;
  const chin = L.beard === 2; // janggut pendek: hanya rahang & dagu, mulut tetap di atas kulit
  cel(c, L.beardColor, (p) => {
    p.moveTo(X(CX - rx + 8), cy + 2);
    p.bezierCurveTo(X(CX - rx + 0), cy + 44, X(CX - rx * 0.74 - wide), cy + 80, X(CX - rx * 0.7 - wide), cy + 96);
    p.bezierCurveTo(X(CX - rx * 0.62 - wide), cy + 118 + len * 0.6, X(CX - 34), cy + 128 + len, X(CX), cy + 126 + len);
    p.bezierCurveTo(X(CX + 34), cy + 128 + len, X(CX + rx * 0.62 + wide), cy + 118 + len * 0.6, X(CX + rx * 0.7 + wide), cy + 96);
    p.bezierCurveTo(X(CX + rx * 0.74 + wide), cy + 80, X(CX + rx - 0), cy + 44, X(CX + rx - 8), cy + 2);
    if (chin) {
      p.bezierCurveTo(X(CX + rx * 0.82), cy + 44, X(CX + 70), cy + 88, X(CX + 36), cy + 108);
      p.quadraticCurveTo(X(CX), cy + 100, X(CX - 36), cy + 108);
      p.bezierCurveTo(X(CX - 70), cy + 88, X(CX - rx * 0.82), cy + 44, X(CX - rx + 8), cy + 2);
    } else {
      p.bezierCurveTo(X(CX + rx * 0.78), cy + 46, X(CX + 46), cy + 54, X(CX + 22), cy + 62);
      p.quadraticCurveTo(X(CX), cy + 54, X(CX - 22), cy + 62);
      p.bezierCurveTo(X(CX - 46), cy + 54, X(CX - rx * 0.78), cy + 46, X(CX - rx + 8), cy + 2);
    }
  }, poly([[CX + 40, cy - 20], [CX + 220, cy - 20], [CX + 220, cy + 300], [CX + 62, cy + 300]]), 7, 0.62);
}

type HatCtx = { c: Ctx; L: Look; view: View; cy: number; wind: number };

const hatBox = (cy: number) => ({ t: cy - HEAD_H / 2, Lx: CX - HEAD_W / 2, R: CX + HEAD_W / 2, torsoTop: cy + HEAD_H / 2 - 20 });

/** Bagian yang jatuh di belakang kepala: ekor sorban. Digambar sebelum kepala (kecuali dari belakang). */
function drawHatTail(h: HatCtx, after: boolean): void {
  const { c, L, view, cy, wind } = h;
  if (L.hat !== "imamah" && L.hat !== "lilit" && L.hat !== "kain") return;
  const { t, Lx, R, torsoTop } = hatBox(cy);
  const back = view === "belakang";
  if (back !== after) return;
  const trim = L.hatTrim;
  if (back) {
    const sway = wind * 26;
    const wd = L.hat === "imamah" ? 44 : 30;
    cel(c, L.hatColor, (p) => {
      p.moveTo(CX - wd / 2 + 6, t + 70);
      p.quadraticCurveTo(CX - wd / 2 - 4 + sway * 0.4, torsoTop + 10, CX - wd / 2 + sway, torsoTop + 110);
      p.lineTo(CX + wd / 2 + sway, torsoTop + 104);
      p.quadraticCurveTo(CX + wd / 2 + 6 + sway * 0.4, torsoTop + 10, CX + wd / 2 - 4, t + 70);
    }, poly([[CX + 4, t], [CX + 100, t], [CX + 100, torsoTop + 200], [CX + 8, torsoTop + 200]]), 7, 0.7);
    curve(c, [[CX - wd / 2 + sway + 2, torsoTop + 92], [CX + wd / 2 + sway - 2, torsoTop + 88]], 5, trim);
    return;
  }
  const off = view === "samping" ? 30 : view === "serong" ? 12 : 0;
  const tipX = Lx - 16 - wind * 70 + off * 0.4;
  const tipY = torsoTop + 96;
  cel(c, L.hatColor, (p) => {
    p.moveTo(Lx + 22, t + 40);
    p.quadraticCurveTo(Lx - 40 - wind * 30, t + 120, tipX - 6, tipY - 8);
    p.lineTo(tipX + 40, tipY + 4);
    p.quadraticCurveTo(Lx + 6, t + 140, Lx + 54, t + 76);
  }, undefined, 7);
}

function drawHat(h: HatCtx): void {
  const { c, L, view, cy } = h;
  if (L.hat === "polos") return;
  const { t, Lx, R } = hatBox(cy);
  const sh = view === "samping" ? 12 : view === "serong" ? 8 : 0;
  const back = view === "belakang";
  c.save();
  c.translate(sh, 0);
  const rightShade = (x0 = CX + 6) => poly([[x0, t - 80], [R + 90, t - 80], [R + 90, cy + 220], [x0 + 24, cy + 220]]);
  if (L.hat === "imamah") {
    cel(c, L.hatColor, (p) => {
      p.moveTo(Lx - 6, t + 66);
      p.bezierCurveTo(Lx - 40, t + 6, CX - 92, t - 72, CX + 4, t - 68);
      p.bezierCurveTo(CX + 98, t - 72, R + 40, t + 6, R + 6, t + 66);
      p.bezierCurveTo(R - 6, t + 82, CX + 60, t + 70, CX, t + 56);
      p.bezierCurveTo(CX - 60, t + 70, Lx + 6, t + 82, Lx - 6, t + 66);
    }, rightShade(), 9, 0.8);
    // lilitan melingkar
    curve(c, [[Lx - 10, t + 40], [CX - 6, t - 24], [R + 10, t + 36]], 5);
    curve(c, [[Lx + 4, t + 56], [CX, t + 4], [R - 2, t + 54]], 5);
    curve(c, [[Lx + 30, t + 4], [CX - 20, t - 40], [CX + 40, t - 62]], 4.5);
    curve(c, [[CX + 30, t - 50], [CX + 70, t - 6], [R + 6, t + 18]], 4.5);
    // pita pinggir bawah
    curve(c, [[Lx - 2, t + 62], [CX, t + 52], [R + 2, t + 62]], 7, L.hatTrim);
  } else if (L.hat === "lilit" || L.hat === "kain") {
    const tall = L.hat === "lilit" ? 44 : 30;
    cel(c, L.hatColor, (p) => {
      p.moveTo(Lx + 2, t + 60);
      p.bezierCurveTo(Lx - 18, t + 6, CX - 74, t - tall - 4, CX + 6, t - tall);
      p.bezierCurveTo(CX + 82, t - tall - 4, R + 18, t + 6, R - 2, t + 60);
      p.bezierCurveTo(R - 14, t + 76, CX + 50, t + 66, CX, t + 58);
      p.bezierCurveTo(CX - 50, t + 66, Lx + 14, t + 76, Lx + 2, t + 60);
    }, (p) => {
      // lipatan lilitan sebagai bidang bayangan miring + sisi kanan
      [[-90, 40], [-20, 70], [50, 100]].forEach(([x0, w]) => {
        p.moveTo(CX + x0, t + 80);
        p.lineTo(CX + x0 + w, t + 80);
        p.lineTo(CX + x0 + w + 70, t - 70);
        p.lineTo(CX + x0 + 70, t - 70);
        p.closePath();
      });
    }, 8, 0.86);
    curve(c, [[Lx + 6, t + 52], [CX, t + 38], [R - 6, t + 52]], 5);
    curve(c, [[Lx + 22, t + 22], [CX - 10, t - tall + 12], [CX + 50, t - tall + 4]], 4.5);
    curve(c, [[Lx - 2, t + 64], [CX, t + 54], [R + 2, t + 64]], 6, L.hatTrim);
    if (L.hat === "kain" && !back) {
      // simpul kain di pelipis
      cel(c, L.hatColor, (p) => p.ellipse(CX + 70, t + 50, 22, 17, -0.5, 0, Math.PI * 2), undefined, 6);
      cel(c, L.hatColor, poly([[CX + 78, t + 58], [CX + 104, t + 96], [CX + 84, t + 100], [CX + 66, t + 64]]), undefined, 5);
    }
  } else if (L.hat === "taqiyah") {
    cel(c, L.hatColor, (p) => {
      p.moveTo(Lx + 12, t + 60);
      p.bezierCurveTo(Lx + 4, t - 4, CX - 64, t - 30, CX, t - 26);
      p.bezierCurveTo(CX + 64, t - 30, R - 4, t - 4, R - 12, t + 60);
      p.quadraticCurveTo(CX, t + 76, Lx + 12, t + 60);
    }, rightShade(CX + 16), 8, 0.8);
    [-1, 0, 1].forEach((k) => curve(c, [[CX + k * 46, t - 14 + Math.abs(k) * 12], [CX + k * 58, t + 22], [CX + k * 60, t + 60 - Math.abs(k) * 2]], 3.5, L.hatTrim));
    curve(c, [[Lx + 12, t + 58], [CX, t + 72], [R - 12, t + 58]], 7, L.hatTrim);
  } else if (L.hat === "kerudung") {
    const open = !back;
    const hs = view === "samping" ? 24 : view === "serong" ? 12 : 0;
    cel(c, L.hatColor, (p) => {
      p.moveTo(CX, t - 30);
      p.bezierCurveTo(R + 46, t - 28, R + 52, cy + 40, R + 26, cy + 150);
      p.quadraticCurveTo(CX, cy + 186, Lx - 26, cy + 150);
      p.bezierCurveTo(Lx - 52, cy + 40, Lx - 46, t - 28, CX, t - 30);
      if (open) {
        // lubang wajah, arah putar berlawanan agar berlubang
        p.moveTo(CX + hs, t + 48);
        p.bezierCurveTo(Lx + 14 + hs, t + 52, Lx + 2 + hs, cy + 44, Lx + 34 + hs, cy + 100);
        p.bezierCurveTo(CX - 30 + hs, cy + 128, CX + 30 + hs, cy + 128, R - 34 + hs, cy + 100);
        p.bezierCurveTo(R - 2 + hs, cy + 44, R - 14 + hs, t + 52, CX + hs, t + 48);
      }
    }, rightShade(CX + 30), 8, 0.7);
    curve(c, [[Lx - 22, cy + 120], [CX, cy + 158], [R + 22, cy + 120]], 5);
    curve(c, [[CX - 120, t - 4], [CX - 60, t + 10], [CX - 20, t + 40]], 4.5);
  }
  c.restore();
}

function drawHead(c: Ctx, pose: Pose, L: Look, cy: number, view: View): void {
  const back = view === "belakang";
  const wind = pose.wind ?? 0;
  const hc: HatCtx = { c, L, view, cy, wind };
  drawHatTail(hc, false);
  const ear = (x: number) => cel(c, L.skin, (p) => p.ellipse(x, cy + 24, 17, 23, 0, 0, Math.PI * 2), undefined, 6);
  if (view === "depan" || back) [-1, 1].forEach((s) => ear(CX + s * (HEAD_W / 2 - 4)));
  if (view === "serong") ear(CX - HEAD_W / 2 + 6);
  const shadow = (p: Path2D) => {
    p.moveTo(CX + 74, cy - 130);
    p.bezierCurveTo(CX + 112, cy - 20, CX + 74, cy + 92, CX - 36, cy + 128);
    p.lineTo(CX + 170, cy + 140);
    p.lineTo(CX + 170, cy - 130);
  };
  cel(c, L.skin, headPath(cy), shadow, 9);
  if (!back) {
    drawBeard(c, L, view, cy);
    drawEyes(c, pose, L, cy, view);
    drawMouth(c, pose, cy, view);
  }
  if (L.hat === "polos" || L.hat === "taqiyah" || L.hat === "lilit" || L.hat === "kain" || L.hat === "imamah" || back) drawHair(c, L, view, cy);
  drawHat(hc);
  drawHatTail(hc, true);
  if (view === "samping") ear(CX - 28);
  const dirt = pose.dirt ?? 0;
  if (dirt > 0 && !back) {
    c.save();
    c.globalAlpha = Math.min(1, dirt) * 0.6;
    c.fillStyle = "#8a6a4c";
    const x = view === "samping" ? CX + 38 : CX - 66;
    c.beginPath();
    c.ellipse(x, cy + 44, 22, 11, -0.4, 0, Math.PI * 2);
    c.fill();
    dot(c, [x + 26, cy + 58], 5, "#8a6a4c");
    c.restore();
  }
}

// ───────────────────────── badan ─────────────────────────

let massOnly = false; // true saat membuat masker cahaya tepi (kepala + badan saja)

function limb(c: Ctx, a: P, joint: P, b: P, width = LIMB, color = INK): void {
  curve(c, [a, [2 * joint[0] - (a[0] + b[0]) / 2, 2 * joint[1] - (a[1] + b[1]) / 2], b], width, color);
}

function shoe(c: Ctx, L: Look, x: number, y: number, dir: number, angle = 0): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  if (dir === 0) {
    cel(c, L.shoes, (p) => p.ellipse(0, -13, 29, 15, 0, 0, Math.PI * 2), undefined, 7);
  } else {
    c.scale(dir, 1);
    cel(c, L.shoes, (p) => {
      p.moveTo(-20, -2);
      p.quadraticCurveTo(-24, -30, 2, -29);
      p.quadraticCurveTo(48, -24, 46, -8);
      p.quadraticCurveTo(44, 0, 30, 0);
      p.lineTo(-14, 0);
    }, undefined, 7);
  }
  c.restore();
}

/** Tungkai tongkat bertinta; musafir & pawang memakai celana panjang tipis terlihat di bawah baju. */
function leg(c: Ctx, L: Look, hip: P, knee: P, foot: P, dir: number): void {
  if (massOnly) return;
  const ankle: P = [foot[0], foot[1] - 20];
  if (L.longPants) {
    limb(c, hip, knee, ankle, 40, INK);
    limb(c, hip, knee, ankle, 27, L.pants);
    curve(c, [[ankle[0] - 3, ankle[1] - 24], [ankle[0], ankle[1] - 2]], 33, INK);
    curve(c, [[ankle[0] - 3, ankle[1] - 24], [ankle[0], ankle[1] - 2]], 22, L.hatTrim);
  } else limb(c, hip, knee, ankle);
  shoe(c, L, foot[0], foot[1], dir);
}

type Arm = { from: P; elbow: P; hand: P; front: boolean };

/** Lengan berjubah: lengan baju menutup hampir seluruh lengan, tangan titik tinta. */
function arm(c: Ctx, L: Look, a: Arm): void {
  if (massOnly) return;
  const end: P = [a.elbow[0] + (a.hand[0] - a.elbow[0]) * 0.66, a.elbow[1] + (a.hand[1] - a.elbow[1]) * 0.66];
  limb(c, a.from, a.elbow, a.hand);
  limb(c, a.from, a.elbow, end, 46, INK);
  limb(c, a.from, a.elbow, end, 31, L.robe);
  dot(c, a.hand, 17);
}

type Skirt = { front: number; back: number; hemY: number };

function drawRobe(c: Ctx, pose: Pose, L: Look, hip: number, tl: number, sk: Skirt | null, view: View): void {
  const top = hip - tl;
  const narrow = view === "samping" ? 0.7 : view === "serong" ? 0.9 : 1;
  const w = 76 * narrow * L.build;
  const ww = w * 0.98;
  const hemW = (84 + L.hem * 0.14) * narrow * L.build;
  const hemY = sk ? sk.hemY : hip + 14;
  const jacket = (p: Path2D) => {
    p.moveTo(CX - w + 12, top + 6);
    p.quadraticCurveTo(CX, top - 16, CX + w - 12, top + 6);
    p.quadraticCurveTo(CX + w + 6, top + 22, CX + w + 2, top + 74);
    if (sk) {
      const hr = CX + hemW + sk.front;
      const hl = CX - hemW + sk.back;
      p.quadraticCurveTo(CX + ww + 8, hip + 20, hr, hemY);
      p.quadraticCurveTo((hr + hl) / 2, hemY + 16, hl, hemY);
      p.quadraticCurveTo(CX - ww - 8, hip + 20, CX - w - 2, top + 74);
    } else {
      p.quadraticCurveTo(CX + ww + 6, hip - 30, CX + ww + 8, hemY);
      p.quadraticCurveTo(CX, hemY + 12, CX - ww - 8, hemY);
      p.quadraticCurveTo(CX - ww - 6, hip - 30, CX - w - 2, top + 74);
    }
    p.quadraticCurveTo(CX - w - 6, top + 22, CX - w + 12, top + 6);
  };
  cel(c, L.robe, jacket, poly([[CX + w * 0.38, top - 20], [CX + 200, top - 20], [CX + 200, hemY + 40], [CX + w * 0.62 + (sk ? hemW * 0.18 : 0), hemY + 40]]), 9);

  const mid = CX + (view === "serong" ? 22 : view === "samping" ? w - 12 : 0);
  if (view === "belakang") {
    curve(c, [[CX, top + 40], [CX + 2, hemY - 4]], 5);
    curve(c, [[CX - 44, top + 26], [CX, top + 40], [CX + 44, top + 26]], 6);
  } else if (view !== "samping") {
    cel(c, L.inner, poly([[mid - 32, top + 2], [mid + 32, top + 2], [mid + 3, top + 90]]), undefined, 6);
    curve(c, [[mid + 3, top + 88], [mid + 1, hemY - 4]], 15);
    curve(c, [[mid + 3, top + 88], [mid + 1, hemY - 4]], 7, L.hat === "polos" || L.hat === "kerudung" ? L.inner : L.hatTrim);
    curve(c, [[mid - 32, top + 2], [mid - 26, top + 54], [mid + 3, top + 90]], 6);
    curve(c, [[mid + 32, top + 2], [mid + 26, top + 54], [mid + 3, top + 90]], 6);
  } else {
    curve(c, [[mid - 4, top + 14], [mid + 4, top + 80], [CX + hemW * 0.7, hemY - 4]], 5);
  }
  if (sk) {
    // lipatan kain dan pita hiasan pinggir bawah
    curve(c, [[CX - hemW * 0.28, hip + 26], [CX - hemW * 0.42 + sk.back * 0.3, hemY - 10]], 5);
    curve(c, [[CX + hemW * 0.34, hip + 30], [CX + hemW * 0.5 + sk.front * 0.3, hemY - 8]], 5);
    const hr = CX + hemW + sk.front, hl = CX - hemW + sk.back;
    curve(c, [[hl + 6, hemY - 20], [(hr + hl) / 2, hemY - 6], [hr - 6, hemY - 20]], 8, L.hat === "polos" || L.hat === "kerudung" ? shade(L.robe, 0.82) : L.hatTrim);
  }
  if (L.sash) {
    curve(c, [[CX - ww - 6, hip - 22], [CX, hip - 8], [CX + ww + 6, hip - 22]], 30);
    curve(c, [[CX - ww - 4, hip - 22], [CX, hip - 8], [CX + ww + 4, hip - 22]], 21, L.sash);
    if (view !== "belakang") {
      const kx = CX + ww * 0.45;
      cel(c, L.sash, poly([[kx - 6, hip - 8], [kx + 24, hip + 46], [kx + 4, hip + 52], [kx - 18, hip + 4]]), undefined, 5);
      cel(c, L.sash, (p) => p.ellipse(kx, hip - 8, 17, 14, 0.3, 0, Math.PI * 2), undefined, 5);
    }
  }
}

/** Selendang diagonal (Imam Malik). */
function drawCloak(c: Ctx, L: Look, hip: number, tl: number, view: View): void {
  if (!L.cloak) return;
  const top = hip - tl;
  const narrow = view === "samping" ? 0.7 : view === "serong" ? 0.9 : 1;
  const w = 76 * narrow * L.build;
  const col = L.cloak;
  const sh = poly([[CX + w * 0.2, top - 30], [CX + 200, top - 30], [CX + 200, top + 260], [CX + w * 0.5, top + 260]]);
  if (view === "belakang") {
    cel(c, col, (p) => {
      p.moveTo(CX - w + 6, top + 4);
      p.quadraticCurveTo(CX, top - 14, CX + w - 6, top + 4);
      p.lineTo(CX + w + 4, top + 150);
      p.quadraticCurveTo(CX + w * 0.5, top + 176, CX, top + 156);
      p.quadraticCurveTo(CX - w * 0.5, top + 140, CX - w - 4, top + 156);
    }, sh, 8, 0.7);
    curve(c, [[CX - 20, top + 30], [CX - 14, top + 140]], 4.5);
    curve(c, [[CX + 30, top + 30], [CX + 36, top + 150]], 4.5);
  } else if (view === "samping") {
    cel(c, col, (p) => {
      p.moveTo(CX - w + 2, top + 2);
      p.quadraticCurveTo(CX - 10, top - 12, CX + 16, top + 10);
      p.lineTo(CX + 6, top + 142);
      p.quadraticCurveTo(CX - w * 0.5, top + 170, CX - w - 8, top + 150);
    }, undefined, 8, 0.7);
    curve(c, [[CX - 12, top + 30], [CX - 6, top + 128]], 4.5);
  } else {
    cel(c, col, (p) => {
      p.moveTo(CX - w + 4, top + 6);
      p.quadraticCurveTo(CX - w + 40, top - 12, CX - w + 82, top - 2);
      p.lineTo(CX + w + 6, top + 128);
      p.lineTo(CX + w - 6, top + 186);
      p.quadraticCurveTo(CX + w * 0.2, top + 150, CX - w * 0.4, top + 84);
      p.quadraticCurveTo(CX - w - 2, top + 62, CX - w + 4, top + 6);
    }, sh, 8, 0.7);
    // rumbai ujung selendang
    [-14, -4, 6, 16].forEach((d, i) => curve(c, [[CX + w - 18 + d, top + 180], [CX + w - 20 + d * 1.3, top + 206 - i]], 4.5, INK));
    curve(c, [[CX - w + 50, top + 22], [CX + w * 0.1, top + 102]], 4.5);
  }
}

/** Gundukan jubah bersimpuh yang menutup kaki; duduk di atas tumit. */
function drawMound(c: Ctx, L: Look, hip: number, view: View): void {
  const base2 = SOLE_Y - 2;
  const col = L.robe;
  const bd = L.build;
  const sh = (x0: number) => poly([[x0, hip - 40], [CX + 260, hip - 40], [CX + 260, base2 + 20], [x0 + 20, base2 + 20]]);
  if (view === "samping") {
    cel(c, col, (p) => {
      p.moveTo(CX - 82 * bd, hip - 14);
      p.bezierCurveTo(CX - 128 * bd, hip + 6, CX - 134 * bd, base2 - 26, CX - 118 * bd, base2);
      p.lineTo(CX + 154, base2);
      p.bezierCurveTo(CX + 184, base2 - 4, CX + 192, base2 - 56, CX + 156, base2 - 64);
      p.bezierCurveTo(CX + 116, hip + 26, CX + 56, hip + 2, CX + 44, hip - 34);
    }, sh(CX + 70), 9);
    curve(c, [[CX - 30, hip + 6], [CX + 20, hip + 40], [CX + 110, base2 - 52]], 5);
    curve(c, [[CX - 96 * bd, base2 - 40], [CX - 70, base2 - 28], [CX - 40, base2 - 34]], 5);
  } else if (view === "serong") {
    cel(c, col, (p) => {
      p.moveTo(CX - 74 * bd, hip - 14);
      p.bezierCurveTo(CX - 120 * bd, hip + 8, CX - 126 * bd, base2 - 26, CX - 104 * bd, base2);
      p.lineTo(CX + 150, base2);
      p.bezierCurveTo(CX + 182, base2 - 6, CX + 190, base2 - 60, CX + 150, base2 - 70);
      p.bezierCurveTo(CX + 120, hip + 18, CX + 80 * bd, hip - 2, CX + 74 * bd, hip - 18);
    }, sh(CX + 60), 9);
    curve(c, [[CX + 10, hip + 4], [CX + 50, hip + 44], [CX + 120, base2 - 52]], 5);
    curve(c, [[CX - 60, hip + 20], [CX - 70, base2 - 40]], 5);
  } else if (view === "belakang") {
    cel(c, col, (p) => {
      p.moveTo(CX - 80 * bd, hip - 14);
      p.bezierCurveTo(CX - 140 * bd, hip + 6, CX - 150 * bd, base2 - 30, CX - 124 * bd, base2);
      p.lineTo(CX + 124 * bd, base2);
      p.bezierCurveTo(CX + 150 * bd, base2 - 30, CX + 140 * bd, hip + 6, CX + 80 * bd, hip - 14);
    }, sh(CX + 24), 9);
    curve(c, [[CX, hip + 8], [CX + 4, base2 - 8]], 5);
    curve(c, [[CX - 70 * bd, hip + 24], [CX - 96 * bd, base2 - 22]], 5);
    curve(c, [[CX + 60 * bd, hip + 24], [CX + 90 * bd, base2 - 22]], 5);
  } else {
    const half = 150 * bd;
    cel(c, col, (p) => {
      p.moveTo(CX - 80 * bd, hip - 14);
      p.bezierCurveTo(CX - half - 20, hip + 6, CX - half - 10, base2 - 40, CX - half + 2, base2 - 10);
      p.quadraticCurveTo(CX - half + 8, base2 + 2, CX - half + 40, base2);
      p.lineTo(CX + half - 40, base2);
      p.quadraticCurveTo(CX + half - 8, base2 + 2, CX + half - 2, base2 - 10);
      p.bezierCurveTo(CX + half + 10, base2 - 40, CX + half + 20, hip + 6, CX + 80 * bd, hip - 14);
    }, sh(CX + 38), 9);
    // lutut menonjol dan lipatan paha
    curve(c, [[CX - half + 30, base2 - 70], [CX - half * 0.6, base2 - 94], [CX - half * 0.2, base2 - 64]], 5);
    curve(c, [[CX + half - 30, base2 - 70], [CX + half * 0.6, base2 - 94], [CX + half * 0.2, base2 - 64]], 5);
    curve(c, [[CX - 24, hip + 10], [CX - 40, base2 - 10]], 5);
    curve(c, [[CX + 24, hip + 10], [CX + 44, base2 - 10]], 5);
  }
}

function drawBook(c: Ctx, hip: number, view: View): void {
  const y = hip + 14;
  if (view === "samping" || view === "serong") {
    const x = CX + (view === "samping" ? 46 : 20);
    cel(c, "#6b3a2c", poly([[x - 16, y + 6], [x + 70, y - 6], [x + 70, y + 52], [x - 22, y + 62]]), undefined, 6);
    cel(c, "#f2e6c8", poly([[x - 10, y + 2], [x + 64, y - 8], [x + 64, y + 40], [x - 14, y + 50]]), poly([[x + 30, y - 20], [x + 90, y - 20], [x + 90, y + 70], [x + 30, y + 70]]), 5);
    curve(c, [[x + 4, y + 14], [x + 52, y + 6]], 3);
    curve(c, [[x + 2, y + 28], [x + 52, y + 20]], 3);
  } else {
    cel(c, "#6b3a2c", poly([[CX - 100, y + 10], [CX + 100, y + 10], [CX + 112, y + 74], [CX - 112, y + 74]]), undefined, 6);
    cel(c, "#f2e6c8", poly([[CX - 92, y + 2], [CX - 3, y - 4], [CX - 3, y + 62], [CX - 100, y + 70]]), undefined, 5);
    cel(c, "#e6d8b6", poly([[CX + 3, y - 4], [CX + 92, y + 2], [CX + 100, y + 70], [CX + 3, y + 62]]), undefined, 5);
    [-1, 1].forEach((s) => [14, 30, 46].forEach((dy) => curve(c, [[CX + s * 14, y + dy - 6], [CX + s * 76, y + dy - 2 + 2 * s]], 3)));
  }
}

// ───────────────────────── pose ─────────────────────────

function drawFigure(c: Ctx, pose: Pose): void {
  const L = lookOf(pose);
  const a = pose.action;
  const kneel = a === "bersimpuh";
  const run = a === "lari";
  const ph = (pose.phase ?? 0) * Math.PI * 2;
  const v = pose.view;
  const hv = pose.head ?? v;
  const profile = v === "samping" || v === "serong";
  const dir = profile ? 1 : 0;
  const bob = a === "jalan" ? Math.abs(Math.cos(ph)) * L.bob : run ? Math.abs(Math.cos(ph)) * L.bob * 2.2 : 0;
  const tl = kneel ? 198 : 220;
  const hip = kneel ? SOLE_Y - 58 : SOLE_Y - LEG - bob + (a === "jalan" ? L.bob * 0.5 : run ? 34 : 0);
  const top = hip - tl;
  const headY = top - HEAD_H / 2 + 20;
  const lean = ((pose.lean ?? L.lean[a]) * Math.PI) / 180;
  const hipW = (v === "samping" ? 8 : v === "serong" ? 26 : 38) * L.build;
  const shW = (v === "samping" ? 6 : v === "serong" ? 60 : 68) * L.build;
  const sy = top + 40;
  const gest: Gesture = pose.gesture ?? (kneel ? "paha" : "turun");
  const wind = pose.wind ?? 0;

  const upper = (fn: () => void) => {
    c.save();
    c.translate(CX, hip);
    c.rotate(profile ? lean : 0);
    c.translate(-CX, -hip);
    fn();
    c.restore();
  };

  // kaki
  type Lg = { hip: P; knee: P; foot: P };
  const legs: Lg[] = kneel
    ? []
    : ([-1, 1] as const).map((s) => {
        const h: P = [CX + s * hipW, hip];
        if (a === "jalan" || run) {
          const sw = Math.sin(ph) * s;
          const up = Math.max(0, Math.cos(ph) * s) * (run ? 74 : 40);
          const str = run ? L.stride * 1.2 : L.stride;
          const x = h[0] + (profile ? sw * str : sw * 6);
          const kx = (h[0] + x) / 2 + (profile ? (run ? (sw > 0 ? 26 + up * 0.7 : -14) : 12 + up * 0.5) : 0);
          const ky = (hip + SOLE_Y) / 2 - up * (run ? 0.95 : 0.4);
          return { hip: h, knee: [kx, ky] as P, foot: [x, SOLE_Y - up] as P };
        }
        return { hip: h, knee: [h[0] + s * 4, (hip + SOLE_Y) / 2] as P, foot: [CX + s * (hipW + 8), SOLE_Y] as P };
      });

  // rok jubah mengikuti ayunan kaki
  let sk: Skirt | null = null;
  if (!kneel) {
    const dx = legs.map((l) => l.foot[0] - CX);
    const fr = profile ? clamp(Math.max(...dx) * 0.5, 0, 56) : 0;
    const bk = profile ? clamp(Math.min(...dx) * 0.5, -56, 0) : 0;
    const flare = run ? -30 - wind * 20 : -wind * 26;
    const hemLen = run ? L.hem * 0.84 : L.hem;
    sk = { front: fr + (run ? 14 : 0), back: bk + flare, hemY: hip + hemLen };
  }

  // lengan: dari bahu, siku, tangan
  const arms: Arm[] = ([-1, 1] as const).map((s) => {
    const from: P = [CX + s * shW, sy];
    const hang = (): Arm => {
      const x = v === "samping" ? CX + s * 12 - 4 : CX + s * 104;
      return { from, elbow: [v === "samping" ? x - 8 : CX + s * 100, sy + 94], hand: [x + (v === "samping" ? 6 : 0), sy + 182], front: v === "samping" && s > 0 };
    };
    if (run) {
      const sw = -Math.sin(ph) * s;
      const fx = from[0];
      return profile
        ? { from, elbow: [fx + sw * 52 - 8, sy + 84], hand: [fx + sw * 112 + 14, sy + 118 - Math.max(0, sw) * 112 + Math.min(0, sw) * 24], front: s > 0 }
        : { from, elbow: [CX + s * 112, sy + 84], hand: [CX + s * (96 + sw * 10), sy + 70 - Math.max(0, sw) * 26], front: false };
    }
    if (a === "jalan") {
      const sw = -Math.sin(ph) * s;
      const fast = L.stride > 80 ? 1.2 : 0.8;
      if (pose.prop === "tongkat" || pose.prop === "tongkatBungkus") {
        if (s > 0) return { from, elbow: [from[0] + 26, sy + 96], hand: [from[0] + (profile ? 78 : 64), sy + 152], front: true };
      }
      return profile
        ? { from, elbow: [from[0] + sw * 46 * fast - 10, sy + 90], hand: [from[0] + sw * 100 * fast, sy + 164 - Math.abs(sw) * 24], front: s > 0 }
        : { from, elbow: [CX + s * 112, sy + 88], hand: [CX + s * (118 + sw * 10), sy + 172 - Math.max(0, sw) * 24], front: false };
    }
    if (kneel) {
      const lap = (hx: number, hy: number, front = true): Arm => ({ from, elbow: [(from[0] + hx) / 2 + s * 18 * (profile ? 0.4 : 1), (from[1] + hy) / 2 + 6], hand: [hx, hy], front });
      const hy = hip + (profile ? 6 : 28);
      if (gest === "kitab") return profile ? lap(CX + (s > 0 ? 84 : 36), hip + 34) : lap(CX + s * 98, hip + 52);
      if (gest === "jelaskan" && s > 0) return { from, elbow: [CX + 120, sy + 64], hand: [CX + 150, sy - 26], front: true };
      if (gest === "buka" && s > 0) return { from, elbow: [CX + 140, sy + 66], hand: [CX + 250, sy + 24], front: true };
      if (gest === "tunjuk" && s > 0) return { from, elbow: [CX + 140, sy + 70], hand: [CX + 238, sy + 54], front: true };
      if (gest === "dada" && s > 0) return { from, elbow: [CX + 116, sy + 92], hand: [CX + 22, sy + 80], front: true };
      if (profile) return lap(CX + (s > 0 ? 96 : 60), hy + (s > 0 ? 0 : 4), s > 0);
      return lap(CX + s * 92, hy);
    }
    // berdiri
    if (gest === "dada" && s > 0) return { from, elbow: [CX + 116, sy + 92], hand: [CX + 22, sy + 80], front: true };
    if (gest === "jelaskan" && s > 0) return { from, elbow: [CX + 122, sy + 66], hand: [CX + 152, sy - 20], front: true };
    if (gest === "buka" && s > 0) return { from, elbow: [CX + 140, sy + 70], hand: [CX + 240, sy + 28], front: true };
    if (gest === "tunjuk") {
      if (s > 0) return { from, elbow: [CX + 134, sy + 58], hand: [CX + 234, sy + 38], front: true };
      return { from, elbow: [CX - 116, sy + 92], hand: [CX - 22, sy + 80], front: true };
    }
    if (pose.prop === "ankus" && s > 0) return { from, elbow: [CX + 112, sy + 92], hand: [CX + 124, sy + 168], front: true };
    return hang();
  });

  // lapisan: lengan jauh → kaki → badan → kepala → lengan dekat
  upper(() => arms.filter((m) => !m.front).forEach((m) => arm(c, L, m)));
  legs.forEach((l) => leg(c, L, l.hip, l.knee, l.foot, dir));
  upper(() => {
    // bungkusan di bahu (musafir) di belakang badan
    if (pose.prop === "tongkatBungkus" && !massOnly) {
      const bx = v === "samping" ? CX - 56 : v === "belakang" ? CX - 40 : CX - 96;
      curve(c, [[CX + 28, top + 6], [bx + 20, top + 60], [bx, sy + 40]], 10);
      curve(c, [[CX + 28, top + 6], [bx + 20, top + 60], [bx, sy + 40]], 5, "#cdb88a");
    }
    drawRobe(c, pose, L, hip, tl, sk, v);
    if (pose.prop === "tongkatBungkus" && !massOnly) {
      const bx = v === "samping" ? CX - 56 : v === "belakang" ? CX - 40 : CX - 96;
      cel(c, "#e9dcc0", (p) => {
        p.moveTo(bx - 40, sy + 40);
        p.bezierCurveTo(bx - 56, sy + 100, bx - 20, sy + 130, bx + 12, sy + 118);
        p.bezierCurveTo(bx + 54, sy + 108, bx + 52, sy + 50, bx + 22, sy + 38);
        p.quadraticCurveTo(bx - 8, sy + 28, bx - 40, sy + 40);
      }, poly([[bx + 8, sy + 20], [bx + 80, sy + 20], [bx + 80, sy + 150], [bx - 4, sy + 150]]), 7, 0.68);
      cel(c, "#cdb88a", (p) => p.ellipse(bx - 6, sy + 34, 18, 12, -0.4, 0, Math.PI * 2), undefined, 5);
      curve(c, [[bx - 24, sy + 70], [bx - 4, sy + 90], [bx + 24, sy + 76]], 3.5);
    }
  });
  if (kneel) {
    drawMound(c, L, hip, v);
    if (gest === "kitab" || pose.prop === "kitab") drawBook(c, hip, v);
    // ikat pinggang menutup sambungan
    upper(() => {
      if (L.sash) {
        const ww = 76 * (v === "samping" ? 0.7 : v === "serong" ? 0.9 : 1) * L.build;
        curve(c, [[CX - ww - 6, hip - 14], [CX, hip - 2], [CX + ww + 6, hip - 14]], 30);
        curve(c, [[CX - ww - 4, hip - 14], [CX, hip - 2], [CX + ww + 4, hip - 14]], 21, L.sash);
      }
    });
  }
  upper(() => {
    drawCloak(c, L, hip, tl, v);
    drawHead(c, pose, L, headY, hv);
    // tongkat: tangan dekat memegang, ujung di tanah
    if ((pose.prop === "tongkat" || pose.prop === "tongkatBungkus") && !massOnly) {
      const m = arms[1];
      const sx = m.hand[0];
      const ex = sx + (profile ? 30 : 12);
      curve(c, [[sx - 6, m.hand[1] - 150], [ex, SOLE_Y + 6]], 22);
      curve(c, [[sx - 6, m.hand[1] - 150], [ex, SOLE_Y + 6]], 11, "#8a5a34");
      dot(c, [sx - 6, m.hand[1] - 152], 14, "#8a5a34");
    }
    if (pose.prop === "ankus" && !massOnly) {
      const m = arms[1];
      const sx = m.hand[0];
      curve(c, [[sx, m.hand[1] + 70], [sx + 4, m.hand[1] - 240]], 16);
      curve(c, [[sx, m.hand[1] + 70], [sx + 4, m.hand[1] - 240]], 8, "#7a4f2e");
      c.beginPath();
      c.moveTo(sx + 4, m.hand[1] - 240);
      c.quadraticCurveTo(sx + 40, m.hand[1] - 250, sx + 36, m.hand[1] - 206);
      c.strokeStyle = INK;
      c.lineWidth = 13;
      c.stroke();
      c.strokeStyle = "#d9d3d8";
      c.lineWidth = 6;
      c.stroke();
    }
    arms.filter((m) => m.front).forEach((m) => arm(c, L, m));
  });

  // debu di jubah
  const dirt = pose.dirt ?? 0;
  if (dirt > 0) {
    c.save();
    c.globalCompositeOperation = "source-atop";
    c.globalAlpha = 0.5 * Math.min(1, dirt);
    c.fillStyle = "#b59a76";
    [[-60, 120, 34], [40, 170, 26], [70, 70, 28], [-20, 200, 22], [-70, 20, 18], [30, -80, 22]].forEach(([dx, dy, r]) => {
      c.beginPath();
      c.ellipse(CX + dx, hip + dy * (kneel ? 0.25 : 1), r, r * 0.65, 0.5, 0, Math.PI * 2);
      c.fill();
    });
    c.restore();
  }
}

// ───────────────────────── skala tinggi & kartu ─────────────────────────

let scratch: HTMLCanvasElement | null = null;
let probeCv: HTMLCanvasElement | null = null;
const scaleCache = new Map<string, number>();

/** Skala agar tinggi total (termasuk penutup kepala) sama dengan angka naskah. Pivot di telapak kaki. */
function fitScale(pose: Pose, L: Look): number {
  const kind = pose.action === "bersimpuh" ? "sit" : "stand";
  const key = `${pose.who}|${pose.variant ?? 0}|${kind}`;
  const hit = scaleCache.get(key);
  if (hit) return hit;
  probeCv ??= document.createElement("canvas");
  probeCv.width = CARD_W;
  probeCv.height = CARD_H;
  const p = probeCv.getContext("2d", { willReadFrequently: true }) as Ctx;
  p.clearRect(0, 0, CARD_W, CARD_H);
  p.lineCap = "round";
  p.lineJoin = "round";
  drawFigure(p, { who: pose.who, variant: pose.variant, view: "depan", action: kind === "sit" ? "bersimpuh" : "berdiri", face: "netral", lean: 0 });
  const d = p.getImageData(0, 0, CARD_W, CARD_H).data;
  let topY = CARD_H;
  for (let y = 0; y < CARD_H && topY === CARD_H; y++) for (let x = 0; x < CARD_W; x++) if (d[(y * CARD_W + x) * 4 + 3] > 40) { topY = y; break; }
  // tinta tebal ~5 px di atas kepala bukan bagian tinggi tokoh
  const natural = SOLE_Y - (topY + 5);
  const k = ((kind === "sit" ? L.sit : L.stand) * PX_PER_UNIT) / natural;
  scaleCache.set(key, k);
  return k;
}

/** Gambar satu karakter ke konteks 600x1000 (kartu billboard). */
export function drawCharacter(c: Ctx, pose: Pose): void {
  scratch ??= document.createElement("canvas");
  scratch.width = CARD_W;
  scratch.height = CARD_H;
  const s = scratch.getContext("2d") as Ctx;
  s.lineCap = "round";
  s.lineJoin = "round";
  const k = fitScale(pose, lookOf(pose));
  s.translate(CX, SOLE_Y);
  s.scale(k, k);
  s.translate(-CX, -SOLE_Y);
  drawFigure(s, pose);

  if (pose.rim) {
    // cahaya tepi DALAM saja: kiri-atas, kepala & badan, garis tinta tetap utuh
    const mass = document.createElement("canvas");
    mass.width = CARD_W;
    mass.height = CARD_H;
    const m = mass.getContext("2d") as Ctx;
    m.lineCap = "round";
    m.lineJoin = "round";
    m.setTransform(s.getTransform());
    massOnly = true;
    drawFigure(m, pose);
    massOnly = false;
    const r = document.createElement("canvas");
    r.width = CARD_W;
    r.height = CARD_H;
    const kc = r.getContext("2d") as Ctx;
    kc.drawImage(mass, 0, 0);
    kc.globalCompositeOperation = "source-in";
    kc.fillStyle = pose.rim;
    kc.fillRect(0, 0, CARD_W, CARD_H);
    kc.globalCompositeOperation = "destination-out";
    kc.drawImage(mass, 15, 10);
    kc.globalCompositeOperation = "destination-in";
    kc.drawImage(mass, 7, 6);
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.globalCompositeOperation = "source-atop";
    s.drawImage(r, 0, 0);
    s.globalCompositeOperation = "source-over";
  }

  c.clearRect(0, 0, CARD_W, CARD_H);
  c.save();
  if (pose.flip) {
    c.translate(CARD_W, 0);
    c.scale(-1, 1);
  }
  c.drawImage(scratch, 0, 0);
  c.restore();
}

// ───────────────────────── gajah arak-arakan ─────────────────────────
// Kartu terpisah (lebar): 1 unit = 235 px, jadi gajah 3,2 unit ≈ 750 px. Di dunia 3D, tinggi kartu = ELEPH_H / ELEPH_UNIT_PX unit.
export const ELEPH_W = 1300;
export const ELEPH_H = 860;
export const ELEPH_GROUND = 830;
export const ELEPH_UNIT_PX = 235;

export type ElephantPose = {
  phase?: number; // 0..1 siklus jalan
  flip?: boolean; // cermin: menghadap kiri
  trunk?: number; // 0 belalai menjuntai .. 1 terangkat
  mood?: "tenang" | "kaget";
  hiasan?: boolean; // kain pelana + hiasan dahi (bawaan true)
};

const E_SKIN = "#80789b";
const E_FAR = "#6a6388";
const E_NAIL = "#efe3cc";
const E_RED = "#a8283a";
const E_GOLD = "#e0b040";

type Pt = [number, number, number]; // x, y, lebar

function catmull(pts: Pt[], n: number): Pt[] {
  const out: Pt[] = [];
  const g = (i: number) => pts[clamp(i, 0, pts.length - 1)];
  for (let i = 0; i < pts.length - 1; i++) {
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const f = (a: number, b: number, c2: number, d: number) =>
        0.5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t * t + (-a + 3 * b - 3 * c2 + d) * t * t * t);
      const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), f(p0[2], p1[2], p2[2], p3[2])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Pita berlebar-berubah sepanjang titik: belalai dan gading. */
function ribbon(c: Ctx, pts: Pt[], color: string, shadowPoly: P[] | null, width = 8, k = 0.66, rings = false): void {
  const s = catmull(pts, 10);
  const L: P[] = [];
  const R: P[] = [];
  s.forEach((q, i) => {
    const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const m = Math.hypot(dx, dy) || 1;
    dx /= m; dy /= m;
    L.push([q[0] - dy * q[2] / 2, q[1] + dx * q[2] / 2]);
    R.push([q[0] + dy * q[2] / 2, q[1] - dx * q[2] / 2]);
  });
  cel(c, color, (p) => {
    p.moveTo(...L[0]);
    L.slice(1).forEach((q) => p.lineTo(...q));
    for (let i = R.length - 1; i >= 0; i--) p.lineTo(...R[i]);
  }, shadowPoly ? poly(shadowPoly) : undefined, width, k);
  if (rings) {
    for (let i = 14; i < s.length - 6; i += 7) {
      const w = 0.8;
      const mx = (L[i][0] + R[i][0]) / 2, my = (L[i][1] + R[i][1]) / 2;
      curve(c, [[mx + (L[i][0] - mx) * w, my + (L[i][1] - my) * w], [mx + (R[i][0] - mx) * w, my + (R[i][1] - my) * w + 6]], 3);
    }
  }
}

export function drawElephant(c: Ctx, pose: ElephantPose, scale = 1): void {
  const ph = (pose.phase ?? 0) * Math.PI * 2;
  const trunkK = clamp(pose.trunk ?? 0, 0, 1);
  const deco = pose.hiasan ?? true;
  const kaget = pose.mood === "kaget";
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  if (pose.flip) {
    c.translate(ELEPH_W * scale, 0);
    c.scale(-1, 1);
  }
  c.scale(scale, scale);
  const bob = -Math.abs(Math.sin(ph)) * 7;
  const G = ELEPH_GROUND;

  // ekor
  c.save();
  c.translate(0, bob);
  curve(c, [[244, 280], [196, 340 + Math.sin(ph) * 10], [214, 470]], 20);
  curve(c, [[244, 280], [196, 340 + Math.sin(ph) * 10], [214, 470]], 11, E_FAR);
  cel(c, "#3a2c44", (p) => p.ellipse(214, 486, 17, 30, 0.1, 0, Math.PI * 2), undefined, 6);

  // kaki: [pangkal x, fase, jauh?]
  const legDef: { tx: number; sw: number; far: boolean }[] = [
    { tx: 408, sw: Math.sin(ph + Math.PI), far: true },
    { tx: 618, sw: Math.sin(ph), far: true },
    { tx: 330, sw: Math.sin(ph), far: false },
    { tx: 676, sw: Math.sin(ph + Math.PI), far: false },
  ];
  const drawLeg = (l: { tx: number; sw: number; far: boolean }) => {
    const wt = 112, wb = 98;
    const up = Math.max(0, -Math.cos(ph + (l.sw === Math.sin(ph) ? 0 : Math.PI))) * 0; // dikunci: angkat dihitung dari sw
    const lift = Math.max(0, Math.sin(Math.asin(clamp(l.sw, -1, 1)) + Math.PI / 2)) * 0;
    void up; void lift;
    const swing = l.sw * 58;
    const raise = Math.max(0, Math.cos(Math.asin(clamp(l.sw, -1, 1))) * (l.sw > 0 ? 0 : 0)) ;
    const fx = l.tx + swing;
    const lifted = l.sw > 0.2 ? (l.sw - 0.2) * 40 : 0; // kaki yang melangkah maju terangkat
    const fy = G - lifted - raise;
    const ty = 410;
    const col = l.far ? E_FAR : E_SKIN;
    cel(c, col, (p) => {
      p.moveTo(l.tx - wt / 2, ty);
      p.bezierCurveTo(l.tx - wt / 2 - 8, ty + (fy - ty) * 0.45, fx - wb / 2 - 6, fy - (fy - ty) * 0.3, fx - wb / 2, fy - 16);
      p.quadraticCurveTo(fx - wb / 2 - 4, fy + 2, fx - wb / 2 + 16, fy + 2);
      p.lineTo(fx + wb / 2 - 16, fy + 2);
      p.quadraticCurveTo(fx + wb / 2 + 4, fy + 2, fx + wb / 2, fy - 16);
      p.bezierCurveTo(fx + wb / 2 + 6, fy - (fy - ty) * 0.3, l.tx + wt / 2 + 8, ty + (fy - ty) * 0.45, l.tx + wt / 2, ty);
    }, poly([[l.tx + 4, ty - 20], [l.tx + 200, ty - 20], [fx + 200, fy + 20], [fx + 6, fy + 20]]), 8, 0.86);
    if (!l.far) { c.fillStyle = col; c.fillRect(l.tx - wt / 2 + 6, ty - 6, wt - 12, 14); }
    [-26, 0, 26].forEach((d) => cel(c, E_NAIL, (p) => p.ellipse(fx + d * 0.9 + 4, fy - 12, 11, 14, 0, 0, Math.PI * 2), undefined, 4));
    if (deco) {
      const by = fy - 62;
      cel(c, E_GOLD, (p) => { p.moveTo(fx - wb / 2 - 4, by); p.lineTo(fx + wb / 2 + 4, by + 2); p.lineTo(fx + wb / 2 + 6, by + 20); p.lineTo(fx - wb / 2 - 6, by + 18); }, undefined, 5);
    }
  };
  drawLeg(legDef[0]);
  drawLeg(legDef[1]);
  c.restore();

  c.save();
  c.translate(0, bob * 0.6);
  // belalai
  const hang: Pt[] = [[924, 300, 120], [952, 470, 108], [956, 590, 92], [968, 676, 78], [1010, 722, 64], [1068, 716, 52]];
  const up: Pt[] = [[924, 300, 120], [972, 420, 108], [1040, 452, 92], [1112, 424, 76], [1156, 358, 62], [1160, 294, 50]];
  const sway = Math.sin(ph) * 22;
  const tr = hang.map((h, i) => [h[0] + (up[i][0] - h[0]) * trunkK + (trunkK < 0.5 && i > 2 ? sway * (i - 2) / 3 : 0), h[1] + (up[i][1] - h[1]) * trunkK, h[2] + (up[i][2] - h[2]) * trunkK] as Pt);
  ribbon(c, tr, E_SKIN, [[990, 280], [1240, 280], [1240, 900], [900, 900]], 8, 0.88, true);
  // badan + kepala (satu siluet)
  const shadowBody = poly([[640, 60], [1200, 60], [1200, 900], [420, 900], [300, 560], [500, 480], [640, 330]]);
  cel(c, E_SKIN, (p) => {
    p.moveTo(236, 310);
    p.bezierCurveTo(214, 224, 282, 158, 400, 154);
    p.bezierCurveTo(520, 150, 600, 166, 690, 150);
    p.bezierCurveTo(730, 96, 850, 70, 912, 112);
    p.bezierCurveTo(982, 168, 984, 274, 962, 332);
    p.lineTo(936, 396);
    p.bezierCurveTo(880, 440, 800, 452, 752, 500);
    p.bezierCurveTo(690, 548, 600, 550, 500, 544);
    p.bezierCurveTo(400, 548, 300, 542, 262, 484);
    p.bezierCurveTo(234, 436, 240, 366, 236, 310);
  }, shadowBody, 9, 0.88);
  // kerut kulit
  [[300, 240, 330, 300], [380, 200, 408, 250], [470, 330, 480, 400], [560, 360, 566, 430]].forEach(([x1, y1, x2, y2]) => curve(c, [[x1, y1], [(x1 + x2) / 2 + 10, (y1 + y2) / 2], [x2, y2]], 4));
  // kain pelana
  if (deco) {
    cel(c, E_RED, (p) => {
      p.moveTo(398, 168);
      p.bezierCurveTo(470, 148, 620, 150, 702, 170);
      p.lineTo(744, 318);
      for (let i = 0; i < 7; i++) {
        const x = 744 - i * 50;
        p.lineTo(x - 25, 366);
        p.lineTo(x - 50, 322 + (i === 6 ? 6 : 0));
      }
      p.lineTo(398, 168);
    }, poly([[640, 140], [800, 140], [800, 400], [560, 400]]), 7, 0.7);
    curve(c, [[408, 300], [570, 310], [738, 296]], 8, E_GOLD);
    cel(c, E_GOLD, (p) => p.ellipse(566, 232, 36, 34, 0, 0, Math.PI * 2), undefined, 5);
    cel(c, "#4a2a5a", (p) => p.ellipse(566, 232, 16, 15, 0, 0, Math.PI * 2), undefined, 4);
    [0, 1, 2, 3, 4, 5].forEach((i) => curve(c, [[420 + i * 54, 354], [420 + i * 54, 376]], 6, E_GOLD));
    // hiasan dahi
    cel(c, E_RED, poly([[800, 100], [872, 92], [904, 128], [884, 212], [838, 186], [806, 150]]), undefined, 6);
    cel(c, E_GOLD, (p) => p.ellipse(860, 142, 14, 14, 0, 0, Math.PI * 2), undefined, 4);
    [0, 1, 2].forEach((i) => curve(c, [[820 + i * 24, 192 - i * 4], [820 + i * 24, 224 - i * 4]], 5, E_GOLD));
  }
  c.restore();

  // kaki dekat (di depan badan)
  c.save();
  c.translate(0, bob);
  drawLeg(legDef[2]);
  drawLeg(legDef[3]);
  c.restore();

  c.save();
  c.translate(0, bob * 0.6);
  // gading
  ribbon(c, [[928, 372, 40], [984, 424, 34], [1062, 438, 22], [1124, 396, 8]], "#f3ead4", [[900, 440], [1200, 440], [1200, 520], [900, 520]], 6, 0.8);
  // mulut
  curve(c, [[926, 400], [950, 418], [974, 404]], 5);
  // telinga (mengepak pelan)
  c.save();
  c.translate(804, 214);
  c.rotate(Math.sin(ph * 2) * 0.1 + (kaget ? -0.35 : 0));
  c.translate(-804, -214);
  cel(c, E_FAR, (p) => {
    p.moveTo(806, 168);
    p.bezierCurveTo(728, 134, 636, 194, 646, 300);
    p.bezierCurveTo(654, 396, 722, 448, 792, 392);
    p.bezierCurveTo(840, 350, 842, 232, 806, 168);
  }, undefined, 9);
  cel(c, "#c98c9c", (p) => {
    p.moveTo(800, 196);
    p.bezierCurveTo(742, 176, 676, 222, 684, 304);
    p.bezierCurveTo(692, 376, 738, 412, 786, 372);
    p.bezierCurveTo(822, 336, 824, 250, 800, 196);
  }, poly([[760, 160], [900, 160], [900, 460], [700, 460]]), 5, 0.78);
  [[790, 230, 740, 330], [796, 270, 756, 360], [770, 210, 710, 280]].forEach(([x1, y1, x2, y2]) => curve(c, [[x1, y1], [(x1 + x2) / 2 - 8, (y1 + y2) / 2], [x2, y2]], 3.5));
  c.restore();
  // mata
  const ex = 906, ey = 236;
  cel(c, "#fffaf2", (p) => p.ellipse(ex, ey, kaget ? 24 : 18, kaget ? 24 : 17, 0, 0, Math.PI * 2), undefined, 5);
  dot(c, [ex + 4, ey + 2], kaget ? 7 : 8);
  if (!kaget) curve(c, [[ex - 20, ey - 6], [ex, ey - 16], [ex + 20, ey - 4]], 7);
  curve(c, [[ex - 28, ey - (kaget ? 34 : 28)], [ex, ey - (kaget ? 48 : 34)], [ex + 26, ey - (kaget ? 34 : 24)]], 8);
  c.restore();
  c.restore();
}

/** Gajah ke kartu lebar ELEPH_W x ELEPH_H. */
export function drawElephantCard(c: Ctx, pose: ElephantPose): void {
  c.clearRect(0, 0, ELEPH_W, ELEPH_H);
  drawElephant(c, pose, 1);
}
