// Draw-on stroke animation for any SVG: lucide icons, arrows, diagram lines.
//
// Every stroked element inside (path, line, polyline, polygon, circle, ellipse, rect) gets
// pathLength=1 and a dash offset driven by `progress`, so no length measuring is needed and the
// result depends only on the frame. Elements draw one after another; `overlap` lets them run together.
//
//   import { TrendingUp, ICON_HUD, DrawOn } from "../../core/icons";
//   const p = interpolate(frame, [2 * fps, 2.6 * fps], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
//   <DrawOn progress={p}><TrendingUp {...ICON_HUD} color="#FFD700" /></DrawOn>
import React, { useLayoutEffect, useRef } from "react";

const STROKED = "path, line, polyline, polygon, circle, ellipse, rect";

export type DrawOnProps = {
  /** 0 = nothing drawn, 1 = fully drawn. */
  progress: number;
  /** 0 = elements draw strictly in turn, 1 = all at once. */
  overlap?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
};

const smooth = (x: number) => {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
};

export const DrawOn: React.FC<DrawOnProps> = ({ progress, overlap = 0.35, children, style }) => {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const els = ref.current ? Array.from(ref.current.querySelectorAll<SVGGeometryElement>(STROKED)) : [];
    const n = els.length;
    if (!n) return;
    // each element gets a window of length `win`; windows start evenly so the last ends at progress 1
    const win = 1 / (n - (n - 1) * overlap);
    const step = n > 1 ? (1 - win) / (n - 1) : 0;
    els.forEach((el, i) => {
      const p = smooth((progress - i * step) / win);
      el.setAttribute("pathLength", "1");
      el.style.strokeDasharray = "1 1";
      el.style.strokeDashoffset = String(1 - p);
      // a zero-length dash still paints round caps as dots: hide elements that have not started
      el.style.visibility = p > 0 ? "visible" : "hidden";
    });
  }, [progress, overlap, children]);
  return (
    <span ref={ref} style={{ display: "inline-flex", ...style }}>
      {children}
    </span>
  );
};
