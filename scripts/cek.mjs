// Pakai: node scripts/cek.mjs  -> memeriksa logika semua frame. Keluar dengan kode 1 bila ada yang gagal.
import { build } from "esbuild";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import path from "node:path";

fs.mkdirSync("out/tmp", { recursive: true });
await build({ entryPoints: ["src/majelis/cek.ts"], bundle: true, format: "esm", platform: "node", outfile: "out/tmp/cek.mjs", logLevel: "error" });
const { runCek } = await import(pathToFileURL(path.resolve("out/tmp/cek.mjs")).href);
const r = runCek();
console.log(r.lines.join("\n"));
console.log(r.ok ? "\nSEMUA LOLOS" : "\nADA YANG GAGAL");
process.exit(r.ok ? 0 : 1);
