// QA fixture for the subject-framing checks of audit:layout (core/qa/subject-mask.tsx).
//   npm run stills -- out/subject-good 0.5s,1.5s SubjectFrameGoodPreview  → audit:layout: no subject fault
//   npm run stills -- out/subject-bad  0.5s,1.5s SubjectFrameBadPreview   → subject-hud at 0.5 s, subject-cut at 1.5 s
//   npm run audit:layout -- out/subject-good   (exit 0)   /   out/subject-bad   (exit 1)
// "bad" is wrong on purpose: first a HUD card sits on the subject, then the subject runs half off the right edge.
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Stage3D } from "../../core/film/Stage3D.tsx";
import { Subject } from "../../core/qa/subject-mask.tsx";

export const SUBJECT_FRAME_DEMO_SECONDS = 2;

const card: React.CSSProperties = {
  position: "absolute", left: 140, width: 800, padding: "28px 36px", borderRadius: 24,
  background: "rgba(16, 22, 34, 0.92)", color: "#ffffff", fontFamily: "sans-serif", fontWeight: 800, fontSize: 64, textAlign: "center",
};
const caption: React.CSSProperties = {
  position: "absolute", left: 90, width: 900, top: 1400, color: "#ffffff", fontFamily: "sans-serif", fontWeight: 700, fontSize: 52,
  textAlign: "center", textShadow: "0 3px 10px rgba(0,0,0,0.8)", WebkitTextStroke: "1.5px #10161f",
};

export const SubjectFrameDemo: React.FC<{ bad: boolean }> = ({ bad }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const second = frame >= fps; // 0–1 s: HUD over the subject (bad); 1–2 s: subject cut by the edge (bad)
  const x = bad && second ? 6.4 : 0;
  return (
    <Stage3D
      background="#c9d3dd"
      overlay={() => (
        <>
          <div style={{ ...card, top: bad && !second ? 820 : 230 }}>2.672 PANEL RELIEF</div>
          <div style={caption}>setiap panel dipahat tangan</div>
        </>
      )}
    >
      <color attach="background" args={["#c9d3dd"]} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[6, 10, 12]} intensity={2.2} />
      <mesh position={[0, -9, -6]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#8a96a3" />
      </mesh>
      <Subject id="relief" position={[x, 0.6, 0]} rotation={[0.3, frame * 0.02, 0]}>
        <mesh>
          <torusKnotGeometry args={[2.6, 0.85, 160, 24]} />
          <meshStandardMaterial color="#c08a3e" metalness={0.3} roughness={0.45} />
        </mesh>
      </Subject>
    </Stage3D>
  );
};
