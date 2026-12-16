import React from "react";
import { Composition } from "remotion";
import { Majelis } from "./majelis/Majelis";
import { TOTAL_FRAMES } from "./majelis/shots";

export const Root: React.FC = () => (
  <Composition id="Majelis" component={Majelis} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} />
);
