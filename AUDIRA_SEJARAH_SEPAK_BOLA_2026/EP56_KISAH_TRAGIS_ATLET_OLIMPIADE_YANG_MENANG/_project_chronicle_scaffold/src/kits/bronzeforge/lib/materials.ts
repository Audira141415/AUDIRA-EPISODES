import * as THREE from 'three';

export const BRONZE_PALETTE = {
  bg:        '#0E0A06',
  forge:     '#2A1A0E',
  floor:     '#1A1008',
  bronze:    '#CD7F32',
  bronzeDark:'#6B3A18',
  patina:    '#4A7A6A',
  patinaLight:'#6EB8A4',
  molten:    '#FF8020',
  moltenCore:'#FFEE40',
  mold:      '#8A7A6A',
  moldDark:  '#5A4A3A',
  hud:       '#F5E0C0',
  accent:    '#E09040',
  chip:      'rgba(14,10,6,0.82)',
};

export const BRONZEFORGE_SECONDS = 12;

// Scene timeline
export const CAST = {
  prep:    0.0,
  pour:    2.0,
  cool:    5.0,
  unmold:  7.5,
  patina:  9.0,
};

function srng(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s ^ (s << 13)) >>> 0; s = (s ^ (s >> 7)) >>> 0; s = (s ^ (s << 17)) >>> 0;
    return (s >>> 0) / 0xFFFFFFFF;
  };
}

function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
function clamp01(x: number) { return Math.max(0, Math.min(1, x)); }

/** How much patina has formed (0 = fresh bronze, 1 = full patina) */
export function patinaAt(t: number): number {
  if (t < CAST.patina) return 0;
  return clamp01((t - CAST.patina) / (BRONZEFORGE_SECONDS - CAST.patina));
}

/** Molten pour progress */
export function pourProgress(t: number): number {
  if (t < CAST.pour) return 0;
  if (t > CAST.cool) return 1;
  return clamp01((t - CAST.pour) / (CAST.cool - CAST.pour));
}

/** Cooling glow falloff */
export function coolGlow(t: number): number {
  if (t < CAST.cool) return pourProgress(t);
  return Math.max(0, 1 - (t - CAST.cool) / 2.5);
}

export function bronzeTexture(seed = 0, patina = 0): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d')!;
  const rng = srng(seed + 30);

  // Base bronze
  ctx.fillStyle = BRONZE_PALETTE.bronze; ctx.fillRect(0, 0, 256, 256);

  // Casting grain
  ctx.globalAlpha = 0.12;
  for (let i = 0; i < 400; i++) {
    const lx = rng() * 256; const ly = rng() * 256;
    ctx.strokeStyle = rng() > 0.5 ? '#8A5020' : '#E0A050';
    ctx.lineWidth = 0.4 + rng() * 1.2;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + (rng() - 0.5) * 18, ly + (rng() - 0.5) * 18); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Patina overlay
  if (patina > 0) {
    ctx.globalAlpha = patina * 0.75;
    for (let i = 0; i < 200; i++) {
      const lx = rng() * 256; const ly = rng() * 256;
      ctx.fillStyle = rng() > 0.4 ? BRONZE_PALETTE.patina : BRONZE_PALETTE.patinaLight;
      ctx.beginPath(); ctx.arc(lx, ly, 2 + rng() * 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  return new THREE.CanvasTexture(c);
}

export function moldTexture(seed = 0): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d')!;
  const rng = srng(seed + 60);
  ctx.fillStyle = BRONZE_PALETTE.mold; ctx.fillRect(0, 0, 128, 128);
  ctx.globalAlpha = 0.2;
  for (let i = 0; i < 300; i++) {
    const lx = rng() * 128; const ly = rng() * 128;
    ctx.fillStyle = rng() > 0.5 ? '#6A5A4A' : '#A09080';
    ctx.fillRect(lx, ly, 1 + rng() * 2, 1);
  }
  ctx.globalAlpha = 1;
  return new THREE.CanvasTexture(c);
}

export function getBronzeMaterial(patina: number): THREE.MeshPhysicalMaterial {
  const map = bronzeTexture(0, patina);
  const patinaColor = new THREE.Color(BRONZE_PALETTE.patina);
  const freshColor  = new THREE.Color(BRONZE_PALETTE.bronze);
  return new THREE.MeshPhysicalMaterial({
    color: freshColor.clone().lerp(patinaColor, patina),
    map,
    metalness: lerp(0.85, 0.3, patina),
    roughness: lerp(0.28, 0.72, patina),
    clearcoat: lerp(0.3, 0, patina),
  });
}

export function getMoltenMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: BRONZE_PALETTE.molten,
    emissive: new THREE.Color(BRONZE_PALETTE.moltenCore),
    emissiveIntensity: 1.8,
    roughness: 0.08,
    metalness: 0.6,
    toneMapped: false,
  });
}

export function getMoldMaterial(): THREE.MeshStandardMaterial {
  const map = moldTexture(0);
  return new THREE.MeshStandardMaterial({ color: BRONZE_PALETTE.moldDark, map, roughness: 0.95 });
}

export function getForgeFloorMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: BRONZE_PALETTE.floor, roughness: 0.95 });
}

export function getForgeWallMaterial(glow: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: BRONZE_PALETTE.forge,
    roughness: 0.9,
    emissive: new THREE.Color(BRONZE_PALETTE.molten).multiplyScalar(glow * 0.3),
  });
}
