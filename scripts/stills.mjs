// Render frame tertentu ke PNG lewat Chromium + SwiftShader (tanpa Remotion).
// Pakai: node scripts/stills.mjs <skala> <frame> [frame ...]   -> out/stills/f0000.png
import { build } from "esbuild";
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const scale = parseFloat(process.argv[2] ?? "0.5");
const frames = process.argv.slice(3).map(Number);
const W = Math.round(1080 * scale), H = Math.round(1920 * scale);
fs.mkdirSync("out/stills", { recursive: true });
fs.mkdirSync("out/tmp", { recursive: true });
await build({ entryPoints: ["src/majelis/harness.ts"], bundle: true, format: "iife", outfile: "out/tmp/h.js", target: "es2020", logLevel: "error" });
fs.writeFileSync("out/tmp/h.html", `<!doctype html><body style="margin:0;background:#000"><canvas id="c"></canvas><script src="h.js"></script></body>`);
const exe = process.env.CHROME_PATH || undefined;
const browser = await chromium.launch({
  executablePath: exe,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-gpu-compositing", "--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on("console", (m) => console.log("[page]", m.text()));
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
await page.goto("file://" + path.resolve("out/tmp/h.html"));
console.log(await page.evaluate(([w, h]) => window.__init(w, h), [W, H]));
for (const f of frames) {
  const t0 = Date.now();
  const url = await page.evaluate((fr) => window.__render(fr), f);
  fs.writeFileSync(`out/stills/f${String(f).padStart(4, "0")}.png`, Buffer.from(url.split(",")[1], "base64"));
  console.log(`frame ${f} ${(Date.now() - t0)} ms`);
}
await browser.close();
