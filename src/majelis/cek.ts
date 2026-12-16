// Pemeriksaan logika semua frame (tanpa DOM): kontinuitas shot, kamera diam, jarak lensa >= 2 m, miring kamera, tabrakan kolom.
import { SHOTS, TOTAL_FRAMES } from "./shots";
import { camAt, shotIndex } from "./story";
import { castAt } from "./cast";
import * as L from "./layout";
import { dist } from "./math";

export function runCek(): { ok: boolean; lines: string[] } {
  const lines: string[] = [];
  let ok = true;
  const bad = (s: string): void => { ok = false; lines.push("GAGAL  " + s); };
  const info = (s: string): void => { lines.push("ok     " + s); };

  // 1. shot kontigu
  let expect = 0;
  for (const s of SHOTS) {
    if (s.a !== expect) bad(`celah/tumpang tindih sebelum shot ${s.id}: harus mulai ${expect}, mulai ${s.a}`);
    expect = s.b;
  }
  if (expect !== TOTAL_FRAMES) bad(`total frame ${expect} != ${TOTAL_FRAMES}`);
  else info(`${SHOTS.length} shot kontigu, total ${TOTAL_FRAMES} frame (${(TOTAL_FRAMES / 30).toFixed(1)} dtk)`);

  // 2. kamera tidak pernah diam
  for (const s of SHOTS) {
    const moves = s.orbit ? true : s.pos0.some((v, i) => Math.abs(v - s.pos1[i]) > 1e-4) || s.look0.some((v, i) => Math.abs(v - s.look1[i]) > 1e-4) || s.fov0 !== s.fov1;
    if (!moves) bad(`shot ${s.id}: kamera diam`);
  }
  let still = 0;
  for (let f = 1; f < TOTAL_FRAMES; f++) {
    const i = shotIndex(SHOTS, f), j = shotIndex(SHOTS, f - 1);
    if (i !== j) { still = 0; continue; }
    const a = camAt(SHOTS[i], f), b = camAt(SHOTS[i], f - 1);
    const d = dist(a.pos, b.pos) + dist(a.look, b.look) + Math.abs(a.fov - b.fov) * 0.01;
    still = d < 1e-6 ? still + 1 : 0;
    if (still >= 4) { bad(`kamera diam >= 4 frame di frame ${f}`); break; }
  }

  // 3. jarak lensa >= 2 m, 4. miring, 5. kolom
  const viol = new Map<string, number[]>();
  let worstTilt = 0, worstTiltF = 0;
  let minDist = 1e9, minDistAt = "";
  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const idx = shotIndex(SHOTS, f);
    const s = SHOTS[idx];
    const cam = camAt(s, f);
    const tilt = (Math.atan2(cam.pos[1] - cam.look[1], Math.hypot(cam.pos[0] - cam.look[0], cam.pos[2] - cam.look[2])) * 180) / Math.PI;
    if (tilt > worstTilt) { worstTilt = tilt; worstTiltF = f; }
    for (const a of castAt(f)) {
      if (a.region !== s.region) continue;
      for (const hy of [0, 0.5, 1]) {
        const p: [number, number, number] = [a.pos[0], a.pos[1] + a.height * hy, a.pos[2]];
        const d = dist(cam.pos, p);
        if (d < minDist) { minDist = d; minDistAt = `frame ${f} ${a.id}`; }
        if (d < 2) {
          const k = `${s.id}:${a.id}`;
          if (!viol.has(k)) viol.set(k, []);
          (viol.get(k) as number[]).push(f);
        }
      }
    }
    if (s.region === "main" && cam.pos[0] < L.HALL.x1) {
      for (const cx of L.COLUMN_X) for (const cz of L.COLUMN_Z) {
        if (Math.hypot(cam.pos[0] - cx, cam.pos[2] - cz) < 0.7 && cam.pos[1] < L.COLUMN_TOP) bad(`frame ${f}: kamera menembus kolom (${cx},${cz})`);
      }
      if (cam.pos[1] > L.HALL.ceil - 0.5) bad(`frame ${f}: kamera menembus langit-langit`);
    }
  }
  for (const [k, fr] of viol) bad(`jarak lensa < 2 m: ${k} pada ${fr.length} frame (mis. ${fr[0]}..${fr[fr.length - 1]})`);
  if (viol.size === 0) info(`jarak lensa minimum ${minDist.toFixed(2)} m (${minDistAt}) >= 2 m`);
  if (worstTilt > 28) bad(`miring ke bawah ${worstTilt.toFixed(1)} derajat di frame ${worstTiltF} (> 28)`);
  else info(`miring ke bawah maksimum ${worstTilt.toFixed(1)} derajat (frame ${worstTiltF})`);

  // 6. jumlah pemeran
  const n = castAt(100).filter((a) => a.region === "main").length;
  info(`pemeran di adegan utama: ${n} (Imam, Yahya, gajah, pawang, murid, warga)`);
  return { ok, lines };
}
