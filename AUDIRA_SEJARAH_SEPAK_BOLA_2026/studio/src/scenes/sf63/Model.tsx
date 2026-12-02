// Catalog GLB loader for EP63 (copied from sf55/Model.tsx, path public/sf63/). Same delayRender contract:
// hold taken in a layout effect, canvas redrawn once the model is in the scene, then released.
// Added: `clip`/`time` for skinned catalog characters (as ep64). Added earlier: `fit` (scale by height or by the longest horizontal side) and `mat` (replace every material).
// `tint` and `mat` must be module-level constants, or the model is re-cloned every frame.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clone as skinClone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { continueRender, delayRender, staticFile } from "remotion";

type V3 = [number, number, number];
// Smooth shading for faceted catalog meshes: weld by position only, then recompute normals. Cached per geometry.
const smoothed = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const smoothGeo = (g: THREE.BufferGeometry) => {
  let out = smoothed.get(g);
  if (!out) {
    const p = new THREE.BufferGeometry();
    p.setAttribute("position", g.getAttribute("position"));
    if (g.index) p.setIndex(g.index);
    out = mergeVertices(p, 1e-4);
    out.computeVertexNormals();
    smoothed.set(g, out);
  }
  return out;
};
type Src = { scene: THREE.Group; clips: THREE.AnimationClip[] };
const cache = new Map<string, Promise<Src>>();
const load = (id: string) => {
  if (!cache.has(id)) cache.set(id, new GLTFLoader().loadAsync(staticFile(`sf63/${id}.glb`)).then((g) => ({ scene: g.scene, clips: g.animations })));
  return cache.get(id)!;
};

export const Model: React.FC<{
  id: string;
  position?: V3;
  rotation?: V3;
  /** Target size in world units: height, or longest horizontal side when fit = "w". */
  size: number;
  fit?: "h" | "w";
  scale?: number;
  tint?: (m: THREE.MeshStandardMaterial) => void;
  mat?: THREE.Material;
  /** Weld vertices and recompute normals (only with `mat`: UVs are dropped). */
  smooth?: boolean;
  /** Skinned models: play this baked clip, sampled at `time` seconds (pure function of time). */
  clip?: string;
  time?: number;
}> = ({ id, position = [0, 0, 0], rotation = [0, 0, 0], size, fit = "h", scale = 1, tint, mat, smooth, clip, time = 0 }) => {
  const [src, setSrc] = useState<Src | null>(null);
  const [failed, setFailed] = useState(false);
  const hold = useRef<number | null>(null);
  useLayoutEffect(() => {
    hold.current = delayRender(`model ${id}`, { timeoutInMilliseconds: 60000 });
    return () => {
      if (hold.current !== null) continueRender(hold.current);
      hold.current = null;
    };
  }, [id]);
  useEffect(() => {
    let live = true;
    load(id)
      .then((s) => live && setSrc(s))
      .catch((e) => {
        console.error(e);
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, [id]);
  const obj = useMemo(() => {
    if (!src) return null;
    const o = (clip ? skinClone(src.scene) : src.scene.clone(true)) as THREE.Object3D;
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      if (smooth) m.geometry = smoothGeo(m.geometry);
      if (mat) m.material = mat;
      else if (tint) {
        m.material = (m.material as THREE.MeshStandardMaterial).clone();
        tint(m.material as THREE.MeshStandardMaterial);
      }
    });
    o.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    const s = box.getSize(new THREE.Vector3());
    const k = size / Math.max(1e-6, fit === "h" ? s.y : Math.max(s.x, s.z));
    const c = box.getCenter(new THREE.Vector3());
    o.scale.setScalar(k);
    o.position.set(-c.x * k, -box.min.y * k, -c.z * k);
    const g = new THREE.Group();
    g.add(o);
    const c0 = clip ? src.clips.find((a) => a.name === clip) : undefined;
    const mixer = c0 ? new THREE.AnimationMixer(o) : null;
    if (mixer && c0) mixer.clipAction(c0).play();
    return { g, mixer };
  }, [src, size, fit, tint, mat, smooth, clip]);
  useLayoutEffect(() => {
    if (obj?.mixer) obj.mixer.setTime(time);
  }, [obj, time]);
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    if (!obj && !failed) return;
    advance(performance.now()); // det-ok: redraw timestamp only
    const h = hold.current;
    hold.current = null;
    if (h !== null) requestAnimationFrame(() => continueRender(h));
  }, [obj, failed, advance]);
  return obj ? <primitive object={obj.g} position={position} rotation={rotation} scale={scale} /> : null;
};
