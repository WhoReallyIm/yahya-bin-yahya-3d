import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { World } from "./world";

/** Satu kanvas WebGL2 layar penuh. Tanpa teks, tanpa audio: murni visual. */
export const Majelis: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const [handle] = useState(() => delayRender("membangun dunia 3D", { timeoutInMilliseconds: 240000 }));
  const released = useRef(false);

  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = Math.round(width * dpr);
    const H = Math.round(height * dpr);
    if (!world.current) world.current = new World(canvas, W, H);
    world.current.render(frame);
    if (!released.current) {
      released.current = true;
      continueRender(handle);
    }
  }, [frame, width, height, handle]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas ref={ref} style={{ width: "100%", height: "100%", display: "block" }} />
    </AbsoluteFill>
  );
};
