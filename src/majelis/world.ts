// Perender WebGL2: langit, serambi (cahaya dipanggang), jalan, gurun, kartu karakter 2D di dunia 3D,
// berkas cahaya, bayangan miring, bloom + DOF + pendar matahari (shade.ts apa adanya).
import * as S from "./shade";
import { Prog, Mesh, Quad, Target, MsaaTarget, makeTarget, makeMsaa, texFromCanvas } from "./gl";
import { V3, add, mul, norm, dot, mix3, smooth, rng, perspective, camBasis, viewMatrix, mat4mul, project, M4 } from "./math";
import * as L from "./layout";
import * as B from "./build";
import * as P from "./paint";
import { Preset, lightAt } from "./lights";
import { SHOTS } from "./shots";
import { Shot, camAt, shotIndex } from "./story";
import { castAt, finalizePose, poseKey, ActorState } from "./cast";
import { drawCharacter, drawElephantCard, CARD_W, CARD_H, SOLE_Y, PX_PER_UNIT, ELEPH_W, ELEPH_H, ELEPH_GROUND, ELEPH_UNIT_PX, Pose, ElephantPose } from "./toon";

const NEAR = 0.15, FAR = 1500;
const CARD_MAX = 100, ELEPH_MAX = 24;

type CardTex = { tex: WebGLTexture };

export class World {
  gl: WebGL2RenderingContext;
  W: number; H: number; ps: number;
  private canvas: HTMLCanvasElement;
  private pWorld: Prog; private pGround: Prog; private pCard: Prog; private pSoft: Prog; private pSky: Prog;
  private pBright: Prog; private pBlur: Prog; private pPost: Prog;
  private quad: Quad;
  private msaa: MsaaTarget; private res: Target; private bloomA: Target; private bloomB: Target;
  private hall: Mesh; private hallInk: Mesh; private hallGlow: Mesh; private floor: Mesh; private street: Mesh;
  private ext: Mesh; private extInk: Mesh; private palmTrunk: Mesh; private palmFronds: Mesh;
  private desert: Mesh; private sea: Mesh; private tufts: Mesh;
  private tFloor: WebGLTexture; private tStreet: WebGLTexture; private tDesert: WebGLTexture;
  private tRadial: WebGLTexture; private tDisc: WebGLTexture; private tPuff: WebGLTexture; private tStreak: WebGLTexture; private tShaft: WebGLTexture;
  private chars = new Map<string, CardTex>();
  private eleph = new Map<string, CardTex>();
  private charCanvas: HTMLCanvasElement; private elephCanvas: HTMLCanvasElement;
  private motes: { p: V3; s: number; ph: number }[] = [];
  private lampPos: V3[] = [];
  public stats = { cards: 0, drawn: 0 };

  constructor(canvas: HTMLCanvasElement, W: number, H: number) {
    this.canvas = canvas;
    canvas.width = W;
    canvas.height = H;
    this.W = W; this.H = H; this.ps = H / 1920;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }) as WebGL2RenderingContext | null;
    if (!gl) throw new Error("WebGL2 tidak tersedia");
    this.gl = gl;
    const hdr = !!gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("EXT_color_buffer_half_float");
    gl.getExtension("OES_texture_float_linear");
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);

    this.pWorld = new Prog(gl, S.WORLD_VS, S.WORLD_FS, "world");
    this.pGround = new Prog(gl, S.WORLD_VS, S.GROUND_FS, "ground");
    this.pCard = new Prog(gl, S.CARD_VS, S.CARD_FS, "card");
    this.pSoft = new Prog(gl, S.CARD_VS, S.SOFT_FS, "soft");
    this.pSky = new Prog(gl, S.QUAD_VS, S.SKY_FS, "sky");
    this.pBright = new Prog(gl, S.QUAD_VS, S.BRIGHT_FS, "bright");
    this.pBlur = new Prog(gl, S.QUAD_VS, S.BLUR_FS, "blur");
    this.pPost = new Prog(gl, S.QUAD_VS, S.POST_FS, "post");
    this.quad = new Quad(gl);

    this.msaa = makeMsaa(gl, W, H, hdr, samples);
    this.res = makeTarget(gl, W, H, hdr, true);
    const bw = Math.max(2, W >> 2), bh = Math.max(2, H >> 2);
    this.bloomA = makeTarget(gl, bw, bh, hdr, false);
    this.bloomB = makeTarget(gl, bw, bh, hdr, false);

    const hall = B.buildHall();
    this.hall = new Mesh(gl, hall.hall);
    this.hallInk = new Mesh(gl, hall.ink);
    this.hallGlow = new Mesh(gl, hall.glow);
    this.floor = new Mesh(gl, B.buildFloor());
    this.street = new Mesh(gl, B.buildStreetGround());
    const ex = B.buildExterior();
    this.ext = new Mesh(gl, ex.ext);
    this.extInk = new Mesh(gl, ex.ink);
    const palm = B.buildPalm();
    const pinst = B.palmInstances();
    this.palmTrunk = new Mesh(gl, palm.trunk, pinst);
    this.palmFronds = new Mesh(gl, palm.fronds, pinst);
    this.desert = new Mesh(gl, B.buildDesert());
    this.sea = new Mesh(gl, B.buildSea());
    this.tufts = new Mesh(gl, B.buildTuft(), B.tuftInstances());

    this.tFloor = texFromCanvas(gl, P.paintHallFloor(), true);
    this.tStreet = texFromCanvas(gl, P.paintStreet(), true);
    this.tDesert = texFromCanvas(gl, P.paintDesert(), true);
    this.tRadial = texFromCanvas(gl, P.paintRadial(), true);
    this.tDisc = texFromCanvas(gl, P.paintDisc(), true);
    this.tPuff = texFromCanvas(gl, P.paintPuff(), true);
    this.tStreak = texFromCanvas(gl, P.paintStreak(), true);
    this.tShaft = texFromCanvas(gl, P.paintShaft(), true);

    this.charCanvas = document.createElement("canvas");
    this.charCanvas.width = CARD_W; this.charCanvas.height = CARD_H;
    this.elephCanvas = document.createElement("canvas");
    this.elephCanvas.width = ELEPH_W; this.elephCanvas.height = ELEPH_H;

    const r = rng(1234);
    for (let i = 0; i < 4000 && this.motes.length < 260; i++) {
      const p: V3 = [-8 + r() * 18, 0.3 + r() * 5.2, -11 + r() * 22];
      if (L.sunVisible(p) > 0.5) this.motes.push({ p, s: 0.04 + r() * 0.06, ph: r() });
    }
    this.lampPos = L.LAMPS.map((l) => [l.x, L.HALL.ceil - 0.3 - l.drop + 0.45, l.z] as V3);
  }

  // ───────── util ─────────
  private cache(map: Map<string, CardTex>, key: string, max: number, draw: () => HTMLCanvasElement): WebGLTexture {
    const hit = map.get(key);
    if (hit) {
      map.delete(key);
      map.set(key, hit);
      return hit.tex;
    }
    const tex = texFromCanvas(this.gl, draw(), true);
    map.set(key, { tex });
    this.stats.cards++;
    if (map.size > max) {
      const first = map.keys().next().value as string;
      const old = map.get(first);
      if (old) this.gl.deleteTexture(old.tex);
      map.delete(first);
    }
    return tex;
  }

  private charTex(pose: Pose): WebGLTexture {
    return this.cache(this.chars, poseKey(pose), CARD_MAX, () => {
      const c = this.charCanvas.getContext("2d") as CanvasRenderingContext2D;
      drawCharacter(c, pose);
      return this.charCanvas;
    });
  }
  private elephTex(pose: ElephantPose): WebGLTexture {
    const key = `${Math.round((pose.phase ?? 0) * 12) % 12}|${Math.round((pose.trunk ?? 0) * 3)}|${pose.mood}`;
    return this.cache(this.eleph, key, ELEPH_MAX, () => {
      const c = this.elephCanvas.getContext("2d") as CanvasRenderingContext2D;
      drawElephantCard(c, { ...pose, phase: Math.round((pose.phase ?? 0) * 12) / 12, trunk: Math.round((pose.trunk ?? 0) * 3) / 3 });
      return this.elephCanvas;
    });
  }

  private setFog(p: Prog, mode: "in" | "out", pre: Preset, cam: V3): void {
    if (mode === "in") {
      p.v3("uFog", pre.inFog).f("uFogNear", 70).f("uFogFar", 260).v3("uSunCol", [1, 1, 1]).v3("uAmb", [1, 1, 1]).f("uGlow", 0.12);
    } else {
      p.v3("uFog", pre.fog).f("uFogNear", pre.fogNear).f("uFogFar", pre.fogFar).v3("uSunCol", pre.sunCol).v3("uAmb", pre.amb).f("uGlow", pre.glow);
    }
    p.v3("uSunDir", pre.sunDir).f("uSplit", 0).f("uMist", 0).v3("uCam", cam);
  }

  private drawWorld(m: Mesh, mode: "in" | "out", pre: Preset, cam: V3, vp: M4, time: number, leaf: boolean, ink: number): void {
    const p = this.pWorld.use();
    p.m4("uVP", vp).f("uTime", time).f("uInk", ink).f("uLeaf", leaf ? 1 : 0);
    this.setFog(p, mode, pre, cam);
    m.draw();
  }

  private drawGround(m: Mesh, tex: WebGLTexture, bounds: [number, number, number, number], mode: "in" | "out", pre: Preset, cam: V3, vp: M4, time: number): void {
    const p = this.pGround.use();
    p.m4("uVP", vp).f("uTime", time).f("uInk", 0).v4("uBounds", bounds).v3("uHole", [1e5, 1e5, 0]).tex("uMap", 3, tex);
    this.setFog(p, mode, pre, cam);
    m.draw();
  }

  private sprite(tex: WebGLTexture, o: V3, right: V3, up: V3, color: [number, number, number, number], vp: M4, cam: V3, anchor: [number, number] = [0.5, 0.5], size: [number, number] = [1, 1]): void {
    const p = this.pSoft.use();
    p.m4("uVP", vp).v3("uOrigin", o).v3("uRight", right).v3("uUp", up).v2("uSize", size[0], size[1]).v2("uAnchor", anchor[0], anchor[1]).f("uRot", 0).v4("uColor", color).v3("uCam", cam).tex("uMap", 4, tex);
    this.quad.draw();
  }

  // ───────── satu tampilan penuh (adegan + pasca-proses) ─────────
  private renderView(frame: number, shot: Shot, camFrame: number, alpha: number): void {
    const gl = this.gl;
    const { W, H, ps } = this;
    const cam = camAt(shot, camFrame);
    const pre = lightAt(shot.light, undefined, 0);
    const basis = camBasis(cam.pos, cam.look, (cam.roll * Math.PI) / 180);
    const fovY = (cam.fov * Math.PI) / 180;
    const proj = perspective(fovY, W / H, NEAR, FAR);
    const vp = mat4mul(proj, viewMatrix(cam.pos, basis));
    const time = frame / 30;
    const sd = pre.sunDir;
    const main = shot.region === "main";

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.msaa.fbo);
    gl.viewport(0, 0, W, H);
    gl.clearColor(pre.fog[0], pre.fog[1], pre.fog[2], 1);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);

    // langit
    gl.disable(gl.DEPTH_TEST);
    const tanY = Math.tan(fovY / 2);
    this.pSky.use().v3("uRight", basis.right).v3("uUp", basis.up).v3("uFwd", basis.fwd).v3("uSkyTop", pre.skyTop).v3("uSkyHor", pre.skyHor)
      .v3("uSunDir", sd).v3("uSunCol", pre.sunCol).v3("uFog", pre.fog).v2("uTan", tanY * (W / H), tanY).f("uGlow", pre.glow).f("uTime", time);
    this.quad.draw();

    // piringan matahari (stilisasi besar)
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    const sunDist = 800;
    const sunR = sunDist * Math.tan((pre.sunR * Math.PI) / 180);
    this.sprite(this.tDisc, add(cam.pos, mul(sd, sunDist)), mul(basis.right, sunR), mul(basis.up, sunR), [pre.sunCol[0] * 2.4, pre.sunCol[1] * 2.1, pre.sunCol[2] * 1.7, 1], vp, cam.pos);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);

    // dunia padat
    if (main) {
      this.drawGround(this.floor, this.tFloor, P.FLOOR_BOUNDS, "in", pre, cam.pos, vp, time);
      this.drawWorld(this.hall, "in", pre, cam.pos, vp, time, false, 0);
      this.drawWorld(this.hallGlow, "in", pre, cam.pos, vp, time, false, 0);
      this.drawGround(this.street, this.tStreet, P.STREET_BOUNDS, "out", pre, cam.pos, vp, time);
      this.drawWorld(this.ext, "out", pre, cam.pos, vp, time, false, 0);
      this.drawWorld(this.palmTrunk, "out", pre, cam.pos, vp, time, false, 0);
      this.drawWorld(this.palmFronds, "out", pre, cam.pos, vp, time, true, 0);
    } else {
      this.drawGround(this.desert, this.tDesert, B.DESERT_BOUNDS(), "out", pre, cam.pos, vp, time);
      this.drawWorld(this.sea, "out", pre, cam.pos, vp, time, false, 0);
      this.drawWorld(this.tufts, "out", pre, cam.pos, vp, time, true, 0);
    }
    // tinta (inverted hull)
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    const ink = 1.4 * ps;
    if (main) {
      this.drawWorld(this.hallInk, "in", pre, cam.pos, vp, time, false, ink);
      this.drawWorld(this.extInk, "out", pre, cam.pos, vp, time, false, ink);
      this.drawWorld(this.palmTrunk, "out", pre, cam.pos, vp, time, false, ink);
    }
    gl.disable(gl.CULL_FACE);
    this.drawWorld(this.hallInk, "in", pre, cam.pos, vp, time, false, 0);
    this.drawWorld(this.extInk, "out", pre, cam.pos, vp, time, false, 0);

    // pemeran
    this.drawActors(frame, shot, pre, cam.pos, basis.right, vp);

    // efek aditif
    gl.enable(gl.BLEND);
    gl.depthMask(false);
    gl.blendFunc(gl.ONE, gl.ONE);
    if (main) this.drawLightFx(frame, time, pre, cam.pos, basis.right, basis.up, vp);
    else this.drawDesertFx(frame, time, cam.pos, vp);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    // resolve MSAA (warna + kedalaman)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.msaa.fbo);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.res.fbo);
    gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);

    // bloom
    gl.disable(gl.DEPTH_TEST);
    const A = this.bloomA, Bt = this.bloomB;
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.fbo);
    gl.viewport(0, 0, A.w, A.h);
    this.pBright.use().tex("uMap", 0, this.res.color).v2("uStep", 1.5 / W, 1.5 / H).f("uThreshold", pre.bloomThr);
    this.quad.draw();
    for (const k of [1.6, 3.2]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, Bt.fbo);
      this.pBlur.use().tex("uMap", 0, A.color).v2("uStep", k / A.w, 0);
      this.quad.draw();
      gl.bindFramebuffer(gl.FRAMEBUFFER, A.fbo);
      this.pBlur.use().tex("uMap", 0, Bt.color).v2("uStep", 0, k / A.h);
      this.quad.draw();
    }

    // pasca-proses ke kanvas
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    if (alpha < 0.999) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    } else gl.disable(gl.BLEND);
    const sp = project(vp, add(cam.pos, mul(sd, 1000)));
    const sunVis = smooth((dot(basis.fwd, sd) + 0.15) / 0.5);
    const su = sp[3] > 0 ? sp[0] / sp[3] * 0.5 + 0.5 : 0.5;
    const sv = sp[3] > 0 ? sp[1] / sp[3] * 0.5 + 0.5 : 0.5;
    this.pPost.use().tex("uMap", 0, this.res.color).tex("uDepth", 1, this.res.depth as WebGLTexture).tex("uBloom", 2, this.bloomA.color)
      .v2("uPx", 1 / W, 1 / H).v2("uSun", su, sv).v3("uSunCol", pre.sunCol).f("uNear", NEAR).f("uFar", FAR)
      .f("uFocus", cam.focusDist).f("uDof", cam.dof * ps).f("uSat", pre.sat).f("uGlow", pre.glow * sunVis * (main ? 0.6 : 1))
      .f("uVignette", pre.vignette).f("uFade", 0).f("uAlpha", alpha);
    this.quad.draw();
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
  }

  // ───────── karakter 2D di dunia 3D ─────────
  private drawActors(frame: number, shot: Shot, pre: Preset, cam: V3, right: V3, vp: M4): void {
    const gl = this.gl;
    const rh = norm([right[0], 0, right[2]]);
    const sd = pre.sunDir;
    const sxz = norm([sd[0], 0, sd[2]]);
    const horiz = Math.hypot(sd[0], sd[2]);
    const tailK = Math.min(9, horiz / Math.max(0.05, sd[1]));
    const perp: V3 = [-sxz[2], 0, sxz[0]];
    const info = { pos: cam, right: rh, sunXZ: [sxz[0], sxz[2]] as [number, number] };
    const list = castAt(frame).filter((a) => a.region === shot.region)
      .map((a) => ({ a, d: Math.hypot(a.pos[0] - cam[0], a.pos[2] - cam[2]) }))
      .filter((o) => o.d < 150)
      .sort((x, y) => y.d - x.d);

    const cw = CARD_W / PX_PER_UNIT, ch = CARD_H / PX_PER_UNIT;
    const anchorY = 1 - SOLE_Y / CARD_H;
    const ew = ELEPH_W / ELEPH_UNIT_PX, eh = ELEPH_H / ELEPH_UNIT_PX;
    const eAnchorY = 1 - ELEPH_GROUND / ELEPH_H;

    type Item = { a: ActorState; tex: WebGLTexture; flip: boolean };
    const items: Item[] = [];
    for (const { a } of list) {
      if (a.kind === "elephant") {
        const rs = Math.sin(a.yaw) * rh[0] + Math.cos(a.yaw) * rh[2];
        items.push({ a, tex: this.elephTex(a.eleph as ElephantPose), flip: rs < 0 });
      } else {
        const fp = finalizePose(a, info);
        items.push({ a, tex: this.charTex(fp.pose), flip: false });
      }
    }

    // bayangan: kontak + proyeksi miring searah menjauhi matahari
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const it of items) {
      const a = it.a;
      const o: V3 = [a.pos[0], a.pos[1] + 0.014, a.pos[2]];
      const big = a.kind === "elephant";
      this.sprite(this.tRadial, o, [big ? 2.6 : 0.8, 0, 0], [0, 0, big ? 1.1 : 0.5], [0.1, 0.06, 0.22, 0.5], vp, cam);
      if (a.lit > 0.35) {
        const wC = big ? ew : cw, hC = big ? eh : ch;
        const ay = big ? eAnchorY : anchorY;
        this.sprite(it.tex, o, perp, mul(sxz, -tailK), [0.12, 0.07, 0.27, 0.55 * a.lit], vp, cam, [0.5, ay], [wC, hC]);
      }
    }
    gl.depthMask(true);

    // kartu, jauh ke dekat
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const it of items) {
      const a = it.a;
      const mode: "in" | "out" = a.pos[0] < L.HALL.x1 - 0.1 && shot.region === "main" ? "in" : "out";
      const tint = mix3(pre.tintShade, pre.tintLit, a.lit);
      const p = this.pCard.use();
      const big = a.kind === "elephant";
      const rgt = mul(rh, it.flip ? -1 : 1);
      p.m4("uVP", vp).v3("uOrigin", a.pos).v3("uRight", rgt).v3("uUp", [0, 1, 0]).v2("uSize", big ? ew : cw, big ? eh : ch)
        .v2("uAnchor", 0.5, big ? eAnchorY : anchorY).f("uRot", a.tilt).v3("uTint", tint).tex("uMap", 4, it.tex).v3("uCam", cam);
      this.setFog(p, mode, pre, cam);
      this.quad.draw();
      this.stats.drawn++;
    }
    gl.disable(gl.BLEND);
  }

  // ───────── berkas cahaya, debu, halo lampu (aditif) ─────────
  private drawLightFx(frame: number, time: number, pre: Preset, cam: V3, right: V3, up: V3, vp: M4): void {
    const bay0 = L.GATE_BAYS[0];
    const totalH = bay0.spring + bay0.half;
    const kz = L.SUN[2] / L.SUN[0], ky = L.SUN[1] / L.SUN[0];
    for (const b of L.GATE_BAYS) {
      for (let j = 0; j < 24; j++) {
        const dx = 0.4 + j * 0.62;
        const o: V3 = [L.HALL.x1 - dx, -ky * dx, b.cz - b.half - kz * dx];
        const fl = 0.9 + 0.1 * Math.sin(time * 0.6 + j * 0.7 + b.cz);
        this.sprite(this.tShaft, o, [0, 0, b.half * 2], [0, totalH, 0], [1.0, 0.72, 0.4, 0.021 * fl], vp, cam, [0, 0]);
      }
    }
    // debu melayang di dalam berkas
    for (const m of this.motes) {
      const t = (time * 0.05 + m.ph) % 1;
      const p: V3 = [m.p[0] + 0.25 * Math.sin(time * 0.4 + m.ph * 20), m.p[1] - t * 0.9, m.p[2] + 0.25 * Math.cos(time * 0.33 + m.ph * 15)];
      if (p[1] < 0.1) continue;
      const tw = 0.6 + 0.4 * Math.sin(time * 2 + m.ph * 40);
      this.sprite(this.tRadial, p, mul(right, m.s), mul(up, m.s), [1.0, 0.82, 0.5, 0.75 * tw], vp, cam);
    }
    // halo lampu minyak
    this.lampPos.forEach((p, i) => {
      const fl = 0.88 + 0.12 * Math.sin(time * 7 + i * 2.3) * Math.sin(time * 3.1 + i);
      this.sprite(this.tRadial, p, mul(right, 1.5), mul(up, 1.5), [1.0, 0.62, 0.26, 0.5 * fl], vp, cam);
      this.sprite(this.tRadial, p, mul(right, 0.45), mul(up, 0.45), [1.6, 1.2, 0.7, 0.9 * fl], vp, cam);
    });
    void pre; void frame;
  }

  private drawDesertFx(frame: number, time: number, cam: V3, vp: M4): void {
    const yx = L.YAHYA_DESERT_X(Math.max(811, frame));
    const r = rng(77);
    for (let i = 0; i < 90; i++) {
      const ph = r(), oz = (r() - 0.5) * 16, oy = r() * 2.0, spd = 4 + r() * 4;
      const x = yx - 24 + ((time * spd + ph * 48) % 48);
      const z = L.crestZ(yx) + oz;
      const y = L.desertH(x, z) + 0.12 + oy;
      this.sprite(this.tStreak, [x, y, z], [1.6 + r() * 1.2, 0, 0], [0, 0.07, 0], [1.0, 0.72, 0.42, 0.34], vp, cam);
    }
    // debu langkah
    const x0 = L.DESERT.cx - 14;
    const nNow = Math.floor((yx - x0) / 0.525);
    for (let n = Math.max(0, nNow - 14); n <= nNow; n++) {
      const sx = x0 + n * 0.525;
      const age = (yx - sx) / 0.037;
      if (age < 0 || age > 46) continue;
      const z = L.crestZ(sx) + (n % 2 ? 0.1 : -0.1);
      const k = age / 46;
      const sz = 0.35 + 1.1 * k;
      this.sprite(this.tPuff, [sx - 0.1 * age * 0.05 - 0.2, L.desertH(sx, z) + 0.12 + 0.5 * k, z], [sz, 0, 0], [0, sz, 0], [1.0, 0.72, 0.44, 0.5 * (1 - k)], vp, cam);
    }
  }

  // ───────── masuk ─────────
  render(frame: number): void {
    const idx = shotIndex(SHOTS, frame);
    const s = SHOTS[idx];
    if (s.dissolveIn && idx > 0 && frame < s.a + s.dissolveIn) {
      const k = (frame - s.a + 1) / s.dissolveIn;
      const prev = SHOTS[idx - 1];
      this.renderView(frame, prev, prev.b - 1, 1);
      this.renderView(frame, s, frame, smooth(k));
    } else {
      this.renderView(frame, s, frame, 1);
    }
  }
}

