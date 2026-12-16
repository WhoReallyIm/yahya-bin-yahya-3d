// Pintu masuk uji tanpa Remotion: dipakai scripts/stills.mjs lewat Playwright.
import { World } from "./world";

declare global {
  interface Window {
    __init: (w: number, h: number) => string;
    __render: (f: number) => string;
  }
}

let world: World | null = null;
window.__init = (w: number, h: number): string => {
  const c = document.getElementById("c") as HTMLCanvasElement;
  const t0 = performance.now();
  world = new World(c, w, h);
  return `dunia dibangun ${(performance.now() - t0).toFixed(0)} ms`;
};
window.__render = (f: number): string => {
  if (!world) throw new Error("belum init");
  const c = document.getElementById("c") as HTMLCanvasElement;
  world.render(f);
  return c.toDataURL("image/png");
};
