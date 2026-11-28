// EP51 cover — PIXELSTORY. Michael Jordan: six NBA Finals, six titles, six Finals MVP, zero Finals lost (1991–1998).
// Night arena painted once into albedo layers, one overhead spot (upper left) plus a cool rim from the backboard.
// One hero: a generic red-and-black #23 player (no face, no team mark) flying to the rim. Brand: AUDIRA on the LED board.
// The set and headline live in ArenaShot.tsx so the film opens (and loops back) on exactly this frame.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "../../kits/pixelstory/core/palette.ts";
import { SCREEN } from "../../kits/pixelstory/camera/CinematicCamera.tsx";
import { Grade, Grain, Vignette } from "../../kits/pixelstory/lighting/overlays.tsx";
import { useFonts } from "../../kits/pixelstory/typography/fonts.ts";
import { ArenaShot, CoverText } from "./ArenaShot.tsx";

const FILM_FPS = 60;

export const Cover: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const f = (frame / fps) * FILM_FPS;
  const k = width / SCREEN.w;
  return (
    <AbsoluteFill style={{ background: C.ink, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN.w, height: SCREEN.h, transform: `scale(${k})`, transformOrigin: "0 0", filter: "brightness(0.96)" }}>
        <ArenaShot />
        <CoverText />
        <Grade />
        <Vignette strength={0.6} />
        <Grain frame={Math.floor(f)} />
      </div>
    </AbsoluteFill>
  );
};
