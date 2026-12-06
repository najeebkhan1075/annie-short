import React from "react";
import { Composition } from "remotion";
import { AnnieShort, ANNIE_FRAMES } from "./videos/annie/Bridge";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="AnnieShort" component={AnnieShort} durationInFrames={ANNIE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
