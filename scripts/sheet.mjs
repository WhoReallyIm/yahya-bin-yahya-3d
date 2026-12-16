// Lembar kontak: satu frame per shot (titik tengah), disusun 5 kolom. Pakai: node scripts/sheet.mjs [skala]
import { spawnSync } from "node:child_process";
import { build } from "esbuild";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";

const scale = process.argv[2] ?? "0.25";
fs.mkdirSync("out/tmp", { recursive: true });
await build({ entryPoints: ["src/majelis/shots.ts"], bundle: true, format: "esm", platform: "node", outfile: "out/tmp/shots.mjs", logLevel: "error" });
const { SHOTS } = await import(pathToFileURL(path.resolve("out/tmp/shots.mjs")).href);
const frames = SHOTS.map((s) => Math.floor((s.a + s.b) / 2));
for (const f of fs.readdirSync("out/stills")) fs.unlinkSync(path.join("out/stills", f));
const r = spawnSync("node", ["scripts/stills.mjs", scale, ...frames.map(String)], { stdio: "inherit" });
if (r.status !== 0) process.exit(r.status ?? 1);
const t = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-pattern_type", "glob", "-i", "out/stills/f*.png", "-vf", "tile=5x4", "-frames:v", "1", "out/lembar.png"], { stdio: "inherit" });
console.log(t.status === 0 ? "lembar kontak: out/lembar.png" : "ffmpeg gagal");
