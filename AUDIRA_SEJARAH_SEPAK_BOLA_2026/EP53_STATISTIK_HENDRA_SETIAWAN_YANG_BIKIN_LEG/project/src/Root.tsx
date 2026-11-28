import React from "react";
import { Composition, Still } from "remotion";
import { PRESETS } from "./core/film/frame.ts";
import { Ep53Film, EP53_SECONDS } from "./episodes/hendra/Ep53Film.tsx";
import { Ep53Cover } from "./episodes/hendra/Cover.tsx";

// EP53 Statistik Hendra Setiawan: preview 540x960@30 (draft), final 1080x1920@60, cover still 1080x1920.
const { preview, final } = PRESETS;

export const RemotionRoot: React.FC = () => (
  <>
    <Still id="Ep53Cover" component={Ep53Cover} width={1080} height={1920} />
    <Composition id="Ep53Preview" component={Ep53Film} durationInFrames={Math.round(EP53_SECONDS * preview.fps)} fps={preview.fps} width={preview.width} height={preview.height} />
    <Composition id="Ep53Final" component={Ep53Film} durationInFrames={Math.round(EP53_SECONDS * final.fps)} fps={final.fps} width={final.width} height={final.height} />
  </>
);
