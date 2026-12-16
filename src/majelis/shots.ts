// Tabel shot: 20 shot kontigu, frame 0..2009 (2.010 frame). Mengikuti tabel ketukan naskah.
import type { Shot } from "./story";
import type { V3 } from "./math";
import * as L from "./layout";

export const TOTAL_FRAMES = 2010;

const YH: V3 = [L.YAHYA_POS[0], 0.82, L.YAHYA_POS[2]];
const ML: V3 = [0, 1.1, -8.2];
const MID: V3 = [1.4, 0.98, -5.9];

// kamera gurun relatif terhadap Yahya pada frame f
const dz = (f: number): { x: number; z: number; y: number } => {
  const x = L.YAHYA_DESERT_X(f);
  const z = L.crestZ(x);
  return { x, z, y: L.desertH(x, z) };
};
const dcam = (f: number, ox: number, oz: number, h: number): V3 => {
  const p = dz(f);
  const cz = p.z + oz;
  return [p.x + ox, L.desertH(p.x + ox, cz) + h, cz];
};
const dcamAbs = (f: number, ox: number, oz: number, dy: number): V3 => {
  const p = dz(f);
  return [p.x + ox, p.y + dy, p.z + oz];
};
const dlook = (f: number, ox: number, oy: number): V3 => {
  const p = dz(f);
  return [p.x + ox, p.y + oy, p.z];
};

export const SHOTS: Shot[] = [
  { id: "01-lebar-punggung", a: 0, b: 105, region: "main", pos0: [-4.0, 1.15, 4.6], pos1: [-2.0, 1.18, 4.3], look0: [0.3, 1.25, -7.5], look1: [0.4, 1.2, -7.8], fov0: 58, fov1: 54, dof: 0, light: "majelis", ease: "lin", note: "Sudut lebar sejajar mata dari belakang murid, meluncur menyamping ke Imam." },
  { id: "02-dorong-ke-imam", a: 105, b: 211, region: "main", pos0: [-0.2, 1.15, 3.4], pos1: [0.1, 1.1, -1.2], look0: ML, look1: ML, fov0: 48, fov1: 38, dof: 8, focus: ML, light: "majelis", note: "Merapat lewat lorong tengah menuju Imam Malik yang menjelaskan." },
  { id: "03-sentak-gerbang", a: 211, b: 238, region: "main", pos0: [0.2, 1.3, 0.6], pos1: [0.25, 1.3, 0.55], look0: [0, 1.2, -8], look1: [11, 2.1, -0.4], fov0: 42, fov1: 46, dof: 0, light: "majelis", ease: "out", roll0: 0, roll1: 3, hand: 0.03, note: "Kamera menyentak berputar ke gerbang terbuka." },
  { id: "04-merapat-siluet", a: 238, b: 301, region: "main", pos0: [0.25, 1.3, 0.55], pos1: [0.35, 1.3, 0.45], look0: [11, 2.1, -0.4], look1: [11, 2.4, -0.2], fov0: 46, fov1: 34, dof: 0, light: "majelis", roll0: 3, roll1: 1, note: "Merapat perlahan ke siluet cahaya di luar pintu." },
  { id: "05-gajah-melintas", a: 301, b: 375, region: "main", pos0: [0.0, 1.25, 1.2], pos1: [0.3, 1.3, 0.2], look0: [14, 1.8, 1.5], look1: [15, 1.9, -1.5], fov0: 30, fov1: 26, dof: 0, light: "majelis", note: "Bingkai gerbang; siluet gajah dan warga melintas di jalan berpasir." },
  { id: "06-luar-arak-arakan", a: 375, b: 451, region: "main", pos0: [12.4, 1.35, 5.8], pos1: [12.6, 1.38, 4.2], look0: [20, 1.9, -0.5], look1: [20, 1.9, -3.5], fov0: 40, fov1: 34, dof: 0, light: "luar", note: "Dari luar gerbang: gajah, pawang, dan kerumunan yang melambai." },
  { id: "07-rendah-berlari", a: 451, b: 561, region: "main", pos0: [8.4, 0.42, 2.9], pos1: [7.7, 0.4, 2.7], look0: [11, 1.7, 0.2], look1: [11, 1.8, 0], fov0: 64, fov1: 64, dof: 0, light: "majelis", hand: 0.02, note: "Sudut rendah dari tikar; murid berlarian melewati sisi lensa." },
  { id: "08-luar-berhamburan", a: 561, b: 601, region: "main", pos0: [25, 1.3, 9.5], pos1: [23.5, 1.3, 8.6], look0: [11.5, 2.4, 0], look1: [11.5, 2.4, 0], fov0: 42, fov1: 40, dof: 0, light: "luar", note: "Murid menyerbu keluar gerbang." },
  { id: "09-ruang-kosong", a: 601, b: 691, region: "main", pos0: [-1.2, 4.8, 10.4], pos1: [-1.6, 5.3, 11.2], look0: [0.3, 0.4, -3], look1: [0.3, 0.4, -3], fov0: 50, fov1: 52, dof: 0, light: "majelis", ease: "lin", note: "Mundur membuka ruang kosong, sudut tinggi menunduk." },
  { id: "10-yahya-tersisa", a: 691, b: 811, region: "main", pos0: [-1.1, 1.22, -5.9], pos1: [-0.4, 1.12, -5.5], look0: YH, look1: YH, fov0: 36, fov1: 30, dof: 14, focus: YH, light: "majelis", note: "Satu pemuda duduk tegak di ruang kosong." },
  { id: "11a-gurun-samping", a: 811, b: 905, region: "desert", pos0: dcamAbs(811, -2, 12, 1.3), pos1: dcamAbs(905, -1, 11.5, 1.3), look0: dlook(811, 0.5, 0.9), look1: dlook(905, 0.5, 0.9), fov0: 38, fov1: 34, dof: 0, light: "gurun", ease: "lin", dissolveIn: 15, note: "Kilas balik: Yahya tertatih di punggung bukit pasir." },
  { id: "11b-gurun-wajah", a: 905, b: 1021, region: "desert", pos0: dcamAbs(905, -1, 11.5, 1.3), pos1: dcamAbs(1021, 1.6, 3.6, 1.4), look0: dlook(905, 0.5, 0.9), look1: dlook(1021, 0.1, 1.55), fov0: 34, fov1: 22, dof: 12, focus: dlook(1021, 0.1, 1.55), light: "gurun", note: "Merapat ke wajah Yahya." },
  { id: "12-wajah-menyatu", a: 1021, b: 1081, region: "main", pos0: [1.2, 1.0, -5.9], pos1: [1.5, 1.0, -5.6], look0: YH, look1: YH, fov0: 26, fov1: 22, dof: 16, focus: YH, light: "majelis", dissolveIn: 15, note: "Menyatu kembali ke Yahya yang duduk di masjid." },
  { id: "13-bahu-yahya", a: 1081, b: 1231, region: "main", pos0: [4.0, 1.3, -0.9], pos1: [3.6, 1.25, -1.6], look0: ML, look1: [0, 1.2, -8.2], fov0: 30, fov1: 24, dof: 10, focus: ML, light: "majelis", note: "Dari belakang bahu Yahya ke Imam Malik yang bertanya." },
  { id: "14-melirik-gerbang", a: 1231, b: 1381, region: "main", pos0: [5.2, 1.05, -5.4], pos1: [4.6, 1.05, -5.2], look0: YH, look1: YH, fov0: 28, fov1: 24, dof: 14, focus: YH, light: "majelis", note: "Yahya melirik gerbang, menarik napas, kembali menatap guru." },
  { id: "15-rendah-mantap", a: 1381, b: 1531, region: "main", pos0: [0.9, 0.42, -6.0], pos1: [1.3, 0.45, -5.5], look0: [2.8, 0.52, -3.6], look1: [2.8, 0.54, -3.6], fov0: 34, fov1: 26, dof: 12, focus: YH, light: "majelis", note: "Sudut rendah mendongak: Yahya menjawab dengan mantap." },
  { id: "16-orbit-dua-sosok", a: 1531, b: 1741, region: "main", pos0: [0, 0, 0], pos1: [0, 0, 0], look0: MID, look1: MID, fov0: 48, fov1: 46, dof: 0, light: "majelis", ease: "io", orbit: { c: MID, r: 5.5, a0: 1.5, a1: 0.75, h0: 1.25, h1: 1.3 }, note: "Orbit pelan menyatukan Yahya dan Imam Malik dalam satu bingkai." },
  { id: "17-gajah-menjauh", a: 1741, b: 1831, region: "main", pos0: [5.4, 1.32, -7.0], pos1: [6.0, 1.34, -6.6], look0: [36, 2.2, -6], look1: [40, 2.2, -6], fov0: 24, fov1: 18, dof: 0, light: "majelis", note: "Lewat lengkung gerbang: gajah dan kerumunan menjauh." },
  { id: "18-guru-murid", a: 1831, b: 1921, region: "main", pos0: [4.9, 1.2, -0.2], pos1: [4.3, 1.15, 0.1], look0: [1.1, 0.95, -6.0], look1: [1.1, 0.95, -6.0], fov0: 34, fov1: 30, dof: 8, focus: ML, light: "majelis", note: "Imam membuka kitab, Yahya menunduk menyimak." },
  { id: "19-mundur-tenang", a: 1921, b: 2010, region: "main", pos0: [3.6, 1.3, -1.0], pos1: [-5.5, 2.0, 2.5], look0: MID, look1: MID, fov0: 44, fov1: 52, dof: 0, light: "majelis", ease: "lin", note: "Mundur perlahan menjauhi gerbang ke ketenangan ruang dalam." },
];
