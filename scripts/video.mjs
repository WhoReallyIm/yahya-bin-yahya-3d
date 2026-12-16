// Pratinjau cepat tanpa Remotion: render semua frame lewat Playwright, encode dengan ffmpeg.
// Pakai: node scripts/video.mjs out/pratinjau.mp4 0.25 [awal] [akhir]
import { build } from "esbuild";
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const out = process.argv[2] ?? "out/pratinjau.mp4";
const scale = parseFloat(process.argv[3] ?? "0.25");
const a = parseInt(process.argv[4] ?? "0", 10);
const b = parseInt(process.argv[5] ?? "2009", 10);
const W = Math.round((1080 * scale) / 2) * 2, H = Math.round((1920 * scale) / 2) * 2;
fs.mkdirSync("out/tmp", { recursive: true });
await build({ entryPoints: ["src/majelis/harness.ts"], bundle: true, format: "iife", outfile: "out/tmp/h.js", target: "es2020", logLevel: "error" });
fs.writeFileSync("out/tmp/h.html", `<!doctype html><body style="margin:0;background:#000"><canvas id="c"></canvas><script src="h.js"></script></body>`);
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-gpu-compositing", "--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto("file://" + path.resolve("out/tmp/h.html"));
await page.evaluate(([w, h]) => window.__init(w, h), [W, H]);
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "png", "-i", "-", "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", out], { stdio: ["pipe", "inherit", "inherit"] });
for (let f = a; f <= b; f++) {
  const url = await page.evaluate((fr) => window.__render(fr), f);
  ff.stdin.write(Buffer.from(url.split(",")[1], "base64"));
  if (f % 60 === 0) console.log(`frame ${f}/${b}`);
}
ff.stdin.end();
await new Promise((r) => ff.on("close", r));
await browser.close();
console.log("selesai:", out);
