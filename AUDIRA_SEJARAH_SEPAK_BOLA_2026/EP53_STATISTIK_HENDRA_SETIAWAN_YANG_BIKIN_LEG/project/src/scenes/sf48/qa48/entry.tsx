// EP48 private QA entry (stills/clips) — registers only Sf48, so a half-edited sibling episode cannot break the bundle.
import React from "react";
import { AbsoluteFill, Composition, Sequence, registerRoot, useVideoConfig } from "remotion";
import { PRESETS } from "../../../core/film/frame.ts";
import { AudiraSignature } from "../../../brand/AudiraSignature.tsx";
import { AudiraOutro } from "../../../brand/AudiraOutro.tsx";
import * as SF48 from "../index.ts";

const preview = PRESETS.preview;
const final = PRESETS.final;
const Signed: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <SF48.Film />
      <AudiraOutro seconds={3.8} />
      <Sequence from={Math.round(3 * fps)}>
        <AudiraSignature seed="sepakbola-EP48" outroSeconds={6.8} />
      </Sequence>
    </AbsoluteFill>
  );
};
const Root: React.FC = () => (
  <>
    <Composition id="Sf48Cover" component={SF48.Cover} durationInFrames={30} fps={30} width={1080} height={1920} />
    <Composition id="Sf48Preview" component={Signed} durationInFrames={Math.ceil(SF48.TOTAL_SECONDS * preview.fps)} fps={preview.fps} width={preview.width} height={preview.height} />
    <Composition id="Sf48Final" component={Signed} durationInFrames={Math.ceil(SF48.TOTAL_SECONDS * final.fps)} fps={final.fps} width={final.width} height={final.height} />
  </>
);
registerRoot(Root);
