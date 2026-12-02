// Subject mask for audit:layout (HUD over subject, subject cut by the frame edge).
//   <Subject id="hero">…</Subject>   tags the main subject of a shot (renders exactly as a plain group).
// A <Solid> of kind "body" or "prop" (core/qa/scene-qa.tsx) counts as a subject too, so scenes already tagged for the
// scene QA need nothing new. Do not tag the ground, the sky, the set or particles.
//
// Active only when scripts/stills.mjs bundles lib/layout-probe.js (window.__audiraLayoutProbe). Then, per measured
// frame, the probe calls the function registered here: it renders the tagged subjects once, as flat id colours with
// every other opaque mesh as a black occluder, into a small off-screen target that covers twice the frame in each
// direction (so the part of a subject outside the frame is counted too). The on-screen canvas is not touched.
// QaProbe mounts this, so every Stage3D / HybridStage film has it; a kit with its own canvas mounts <QaProbe />.

import React, { useEffect } from "react";
import { useThree, type RootState, type ThreeElements } from "@react-three/fiber";
import {
  Color, LinearSRGBColorSpace, MeshBasicMaterial, WebGLRenderTarget,
  type Camera, type Material, type Mesh, type Object3D, type OrthographicCamera, type PerspectiveCamera, type Side,
} from "three";

/** Tags the main subject of a shot for the layout audit (renders exactly as a plain group). */
export const Subject: React.FC<Omit<ThreeElements["group"], "id"> & { id: string }> = ({ id, userData, children, ...group }) => (
  <group {...group} userData={{ ...(userData ?? {}), audiraSubject: id }}>
    {children}
  </group>
);

type ProbeWindow = Window & { __audiraLayoutProbe?: boolean; __audiraSubjectProbes?: Set<() => unknown> };

const MAX_SUBJECTS = 15; // ids are encoded in the red channel in steps of 1/16
const SPAN = 2; // the mask covers SPAN × the frame in each direction, centred on it

const subjectOf = (o: Object3D): { id: string; kind: string } | null => {
  const s = o.userData?.audiraSubject;
  if (typeof s === "string") return { id: s, kind: "subject" };
  const solid = o.userData?.voynannSolid as { id: string; kind: string } | undefined;
  if (solid && solid.kind !== "set") return { id: solid.id, kind: solid.kind };
  return null;
};

const shownMat = (m: Material) => m && m.visible !== false && m.colorWrite !== false;
const opaqueMat = (m: Material) => shownMat(m) && !(m.transparent && m.opacity < 0.9) && m.depthWrite !== false;

function measure(state: RootState) {
  const { gl, scene, camera } = state;
  const rect = gl.domElement.getBoundingClientRect();
  const out = { canvas: [rect.left, rect.top, rect.width, rect.height].map((v) => +v.toFixed(1)), gw: 0, gh: 0, subjects: [] as unknown[] };
  if (rect.width < 2 || rect.height < 2) return out;
  // frame grid: 108 cells across a 9:16 frame (10 px cells at 1080), 192 across a 16:9 one
  const gw = rect.width >= rect.height ? 192 : 108;
  const gh = Math.max(1, Math.round((gw * rect.height) / rect.width));
  out.gw = gw;
  out.gh = gh;

  // subjects: nearest tagged ancestor owns a mesh (a subject nested inside another subject keeps its own id)
  const ids: { id: string; kind: string }[] = [];
  const index = new Map<Object3D, number>();
  scene.traverseVisible((o) => {
    const s = subjectOf(o);
    if (s && ids.length < MAX_SUBJECTS) {
      index.set(o, ids.length);
      ids.push(s);
    }
  });
  if (!ids.length) return out;

  const owner = (o: Object3D): number => {
    for (let p: Object3D | null = o; p; p = p.parent) {
      const i = index.get(p);
      if (i !== undefined) return i;
    }
    return -1;
  };

  // swap materials: subjects in id colours, opaque meshes as black occluders, everything else not drawn
  const cache = new Map<string, MeshBasicMaterial>();
  const mat = (key: string, side: Side, make: () => MeshBasicMaterial) => {
    const k = `${key}:${side}`;
    let m = cache.get(k);
    if (!m) cache.set(k, (m = make()));
    m.side = side;
    return m;
  };
  const idMat = (i: number, side: Side) =>
    mat(`s${i}`, side, () => new MeshBasicMaterial({ color: new Color().setRGB((i + 1) / 16, 0, 1, LinearSRGBColorSpace), toneMapped: false, fog: false }));
  const occluder = (side: Side) => mat("occ", side, () => new MeshBasicMaterial({ color: 0x000000, toneMapped: false, fog: false }));
  const none = (side: Side) => mat("none", side, () => new MeshBasicMaterial({ colorWrite: false, depthWrite: false, toneMapped: false, fog: false }));

  const swapped: [Mesh, Material | Material[]][] = [];
  const hidden: Object3D[] = [];
  scene.traverse((o) => {
    const any = o as Object3D & { isMesh?: boolean; isPoints?: boolean; isLine?: boolean; isSprite?: boolean };
    if (any.isMesh) {
      const m = o as Mesh;
      const list = (Array.isArray(m.material) ? m.material : [m.material]) as Material[];
      const first = list.find(shownMat) ?? list[0];
      const side = (first?.side ?? 0) as Side;
      const i = owner(o);
      swapped.push([m, m.material]);
      if (o.userData?.qaIgnore || !list.some(shownMat)) m.material = none(side);
      else if (i >= 0) m.material = idMat(i, side);
      else m.material = list.some(opaqueMat) ? occluder(side) : none(side);
    } else if ((any.isPoints || any.isLine || any.isSprite) && o.visible) {
      o.visible = false;
      hidden.push(o);
    }
  });

  const rw = gw * SPAN, rh = gh * SPAN;
  const rt = new WebGLRenderTarget(rw, rh);
  const prev = {
    target: gl.getRenderTarget(),
    clear: gl.getClearColor(new Color()),
    alpha: gl.getClearAlpha(),
    shadows: gl.shadowMap.autoUpdate,
    background: scene.background,
    override: scene.overrideMaterial,
  };
  const cam = camera as Camera & Partial<PerspectiveCamera & OrthographicCamera>;
  const view = cam.view ? { ...cam.view } : null;
  const buf = new Uint8Array(rw * rh * 4);
  try {
    if (cam.setViewOffset) {
      // widen the view around the frame; composes with a view offset the film already set
      const fw = view?.enabled ? view.fullWidth : rect.width, fh = view?.enabled ? view.fullHeight : rect.height;
      const ox = view?.enabled ? view.offsetX : 0, oy = view?.enabled ? view.offsetY : 0;
      const w = view?.enabled ? view.width : rect.width, h = view?.enabled ? view.height : rect.height;
      cam.setViewOffset(fw, fh, ox - (w * (SPAN - 1)) / 2, oy - (h * (SPAN - 1)) / 2, w * SPAN, h * SPAN);
    }
    gl.shadowMap.autoUpdate = false;
    scene.background = null;
    scene.overrideMaterial = null;
    gl.setRenderTarget(rt);
    gl.setClearColor(0x000000, 0);
    gl.clear(true, true, true);
    gl.render(scene, camera);
    gl.readRenderTargetPixels(rt, 0, 0, rw, rh, buf);
  } finally {
    for (const [m, original] of swapped) m.material = original;
    for (const o of hidden) o.visible = true;
    if (cam.setViewOffset) {
      if (view?.enabled) cam.setViewOffset(view.fullWidth, view.fullHeight, view.offsetX, view.offsetY, view.width, view.height);
      else cam.clearViewOffset?.();
    }
    gl.setRenderTarget(prev.target);
    gl.setClearColor(prev.clear, prev.alpha);
    gl.shadowMap.autoUpdate = prev.shadows;
    scene.background = prev.background;
    scene.overrideMaterial = prev.override;
    rt.dispose();
    for (const m of cache.values()) m.dispose();
  }

  // decode: per subject, cells in the whole mask, cells in the frame (as row runs), and both bounding boxes
  const x0f = Math.floor((rw - gw) / 2), y0f = Math.floor((rh - gh) / 2);
  const acc = ids.map(() => ({ total: 0, inFrame: 0, edge: false, bb: [Infinity, Infinity, -Infinity, -Infinity], runs: [] as number[] }));
  for (let ry = 0; ry < rh; ry++) {
    const y = rh - 1 - ry; // readPixels rows start at the bottom
    let open = -1, openId = -1;
    const close = (xEnd: number) => {
      if (open >= 0) acc[openId].runs.push(y - y0f, open - x0f, xEnd - 1 - x0f);
      open = -1;
    };
    for (let x = 0; x < rw; x++) {
      const p = (ry * rw + x) * 4;
      const id = buf[p + 3] > 0 && buf[p + 2] > 200 ? Math.round((buf[p] * 16) / 255) - 1 : -1;
      const inside = x >= x0f && x < x0f + gw && y >= y0f && y < y0f + gh;
      const cur = id >= 0 && id < ids.length && inside ? id : -1;
      if (cur !== openId || cur < 0) {
        close(x);
        if (cur >= 0) (open = x), (openId = cur);
        else openId = -1;
      }
      if (id < 0 || id >= ids.length) continue;
      const a = acc[id];
      a.total++;
      if (x === 0 || y === 0 || x === rw - 1 || y === rh - 1) a.edge = true;
      a.bb[0] = Math.min(a.bb[0], x - x0f); a.bb[1] = Math.min(a.bb[1], y - y0f);
      a.bb[2] = Math.max(a.bb[2], x - x0f); a.bb[3] = Math.max(a.bb[3], y - y0f);
      if (inside) a.inFrame++;
    }
    close(rw);
  }
  out.subjects = ids.map((s, i) => {
    const a = acc[i];
    return a.total ? { id: s.id, kind: s.kind, total: a.total, inFrame: a.inFrame, beyondMask: a.edge, bbox: a.bb, runs: a.runs } : { id: s.id, kind: s.kind, total: 0, inFrame: 0 };
  });
  return out;
}

/** Mounted by QaProbe. Registers the mask pass for the layout probe; does nothing in a normal render. */
export const SubjectMask: React.FC = () => {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const w = window as ProbeWindow;
    if (!w.__audiraLayoutProbe) return;
    const set = (w.__audiraSubjectProbes ??= new Set());
    const fn = () => measure(get());
    set.add(fn);
    return () => {
      set.delete(fn);
    };
  }, [get]);
  return null;
};
