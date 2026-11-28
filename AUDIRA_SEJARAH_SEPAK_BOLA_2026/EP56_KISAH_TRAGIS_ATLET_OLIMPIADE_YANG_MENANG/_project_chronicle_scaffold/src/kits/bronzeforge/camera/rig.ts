import { BRONZEFORGE_SECONDS, CAST } from '../lib/materials';

export interface CameraState {
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
}

function srng(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s ^ (s << 13)) >>> 0; s = (s ^ (s >> 7)) >>> 0; s = (s ^ (s << 17)) >>> 0;
    return (s >>> 0) / 0xFFFFFFFF;
  };
}

function noiseDrift(seed: number, t: number, hz = 1.5): number {
  const idx = Math.floor(t * hz);
  const frac = t * hz - idx;
  const r0 = srng(seed * 919 + idx)();
  const r1 = srng(seed * 919 + idx + 1)();
  const x = frac * frac * (3 - 2 * frac);
  return (r0 + (r1 - r0) * x) * 2 - 1;
}

function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
function clamp01(x: number) { return Math.max(0, Math.min(1, x)); }
function smooth(a: number, b: number, t: number) {
  const x = clamp01(t); return lerp(a, b, x * x * (3 - 2 * x));
}

export function getBronzeforgeCamera(t: number): CameraState {
  const aliveDeg = 1.5 * (Math.PI / 180);
  const breath  = 0.012;
  const nx = noiseDrift(11, t, 1.5) * aliveDeg;
  const ny = noiseDrift(23, t, 1.3) * breath;

  if (t < CAST.pour) {
    // Mold close-up
    const p = clamp01(t / CAST.pour);
    return {
      pos: [nx * 0.1 + 0.3, smooth(1.4, 1.0, p) + ny, smooth(2.0, 1.6, p)],
      target: [0, 0, 0],
      fov: smooth(36, 34, p),
    };
  }

  if (t < CAST.cool) {
    // Follow molten pour — dramatic low angle
    const p = clamp01((t - CAST.pour) / (CAST.cool - CAST.pour));
    return {
      pos: [nx * 0.1 + smooth(0.3, -0.2, p), smooth(1.0, 0.6, p) + ny, smooth(1.6, 1.4, p)],
      target: [0, smooth(0, 0.1, p), 0],
      fov: smooth(34, 30, p),
    };
  }

  if (t < CAST.unmold) {
    // Pull back as it cools, light fades
    const p = clamp01((t - CAST.cool) / (CAST.unmold - CAST.cool));
    return {
      pos: [nx * 0.1 - 0.2 + smooth(0, 0.4, p), smooth(0.6, 0.9, p) + ny, smooth(1.4, 1.8, p)],
      target: [0, 0.1, 0],
      fov: smooth(30, 36, p),
    };
  }

  if (t < CAST.patina) {
    // Unmolding reveal
    const p = clamp01((t - CAST.unmold) / (CAST.patina - CAST.unmold));
    return {
      pos: [nx * 0.08 + smooth(0.4, 0.2, p), smooth(0.9, 1.0, p) + ny, smooth(1.8, 1.6, p)],
      target: [0, smooth(0.1, 0.2, p), 0],
      fov: smooth(36, 36, p),
    };
  }

  // Patina time-lapse — slow orbit
  const p = clamp01((t - CAST.patina) / (BRONZEFORGE_SECONDS - CAST.patina));
  const az = smooth(0.2, 1.1, p);
  const dist = smooth(1.6, 2.4, p);
  return {
    pos: [nx * 0.08 + Math.sin(az) * dist, smooth(1.0, 1.2, p) + ny, Math.cos(az) * dist],
    target: [0, smooth(0.2, 0.3, p), 0],
    fov: smooth(36, 42, p),
  };
}
