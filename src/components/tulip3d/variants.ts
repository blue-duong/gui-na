import * as THREE from "three";
import { makePetalGeometry, type PetalShape } from "./geometry";

/* =========================================================
   Tulip flower definitions — 3 genuinely different head
   structures (bud / open / wide) built from real petal maths.
   ========================================================= */

export type FlowerKind = "pink" | "cream";
export type FlowerVariant = "bud" | "open" | "wide";

interface Palette {
  base: THREE.Color;
  tip: THREE.Color;
  core: THREE.Color;
}

export const PALETTES: Record<FlowerKind, Palette> = {
  pink: {
    base: new THREE.Color("#EBA3B3"),
    tip: new THREE.Color("#FAD9DE"),
    core: new THREE.Color("#C57F90"),
  },
  cream: {
    base: new THREE.Color("#F0DAC8"),
    tip: new THREE.Color("#FFF6EF"),
    core: new THREE.Color("#CFAF95"),
  },
};

interface PetalSpec {
  /** rise above the petal base, base→tip */
  height: number[];
  /** distance from the flower axis, base→tip */
  radius: number[];
  /** angular half-width around the axis, base→tip */
  halfAngle: number[];
  /** extra outward lean added toward the tip */
  bend: number;
  /** how strongly the side edges fold toward the axis (cupping) */
  cup: number;
  /** gentle outward swell of the mid-surface */
  bulge: number;
  /** how far the rim droops at the sides so the apex domes */
  rimFall: number;
  /** where the apex begins rounding off into a soft lobe */
  shoulder: number;
}

interface VariantSpec {
  outer: PetalSpec;
  inner: PetalSpec;
  /** outward tilt of the petals once fully open (radians) */
  spread: number;
  /** outward tilt while the flower is still closed */
  closedSpread: number;
}

const VARIANTS: Record<FlowerVariant, VariantSpec> = {
  // gently closed: a tall plump egg, the rim only just parting
  bud: {
    outer: {
      height: [0, 0.46, 0.94, 1.34, 1.6],
      radius: [0.13, 0.28, 0.36, 0.34, 0.27],
      halfAngle: [0.78, 0.92, 1.02, 1.06, 1.08],
      bend: 0.06,
      cup: 0.22,
      bulge: 0.008,
      rimFall: 0.13,
      shoulder: 0.62,
    },
    inner: {
      height: [0, 0.42, 0.86, 1.22, 1.44],
      radius: [0.11, 0.25, 0.32, 0.3, 0.24],
      halfAngle: [0.74, 0.88, 0.98, 1.02, 1.04],
      bend: 0.06,
      cup: 0.2,
      bulge: 0.007,
      rimFall: 0.12,
      shoulder: 0.64,
    },
    spread: 0.03,
    closedSpread: -0.02,
  },
  // blooming: a tulip goblet — a narrow foot, a swelling belly, a rim that
  // draws back in so the silhouette reads as a cup rather than a funnel
  open: {
    outer: {
      height: [0, 0.44, 0.88, 1.26, 1.54],
      radius: [0.13, 0.31, 0.43, 0.45, 0.42],
      halfAngle: [0.74, 0.9, 1.03, 1.09, 1.11],
      bend: 0.13,
      cup: 0.26,
      bulge: 0.008,
      rimFall: 0.12,
      shoulder: 0.64,
    },
    inner: {
      height: [0, 0.38, 0.76, 1.1, 1.36],
      radius: [0.11, 0.26, 0.36, 0.38, 0.36],
      halfAngle: [0.7, 0.86, 0.99, 1.05, 1.07],
      bend: 0.11,
      cup: 0.23,
      bulge: 0.007,
      rimFall: 0.11,
      shoulder: 0.66,
    },
    spread: 0.13,
    closedSpread: -0.02,
  },
  // fully open: a deeper bowl, the belly widest and the tips splaying wide
  wide: {
    outer: {
      height: [0, 0.36, 0.72, 1.04, 1.28],
      radius: [0.15, 0.37, 0.51, 0.55, 0.5],
      halfAngle: [0.76, 0.92, 1.05, 1.11, 1.13],
      bend: 0.17,
      cup: 0.24,
      bulge: 0.008,
      rimFall: 0.11,
      shoulder: 0.62,
    },
    inner: {
      height: [0, 0.32, 0.64, 0.94, 1.14],
      radius: [0.13, 0.32, 0.44, 0.49, 0.45],
      halfAngle: [0.72, 0.88, 1.0, 1.06, 1.08],
      bend: 0.16,
      cup: 0.22,
      bulge: 0.007,
      rimFall: 0.1,
      shoulder: 0.64,
    },
    spread: 0.26,
    closedSpread: -0.02,
  },
};

export interface FlowerParts {
  outer: THREE.BufferGeometry;
  inner: THREE.BufferGeometry;
  spreadOpen: number;
  spreadClosed: number;
}

const cache = new Map<string, FlowerParts>();

/**
 * Build (and cache) the petal geometries of one flower head.
 * A single geometry per layer is reused across the 3 petals — the petals are
 * positioned by rotating the group, so there is no need to duplicate meshes.
 */
export function getFlowerParts(kind: FlowerKind, variant: FlowerVariant): FlowerParts {
  const key = `${kind}:${variant}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const spec = VARIANTS[variant];
  const pal = PALETTES[kind];

  const make = (s: PetalSpec, yStart: number, innerPet: boolean): THREE.BufferGeometry => {
    const shape: PetalShape = {
      yStart,
      radius: s.radius,
      height: s.height,
      halfAngle: s.halfAngle,
      azimuth: 0,
      bend: s.bend,
      thickness: innerPet ? 0.013 : 0.016,
      cup: s.cup,
      bulge: s.bulge,
      rimFall: s.rimFall,
      shoulder: s.shoulder,
      colorBase: innerPet ? pal.base.clone().multiplyScalar(0.96) : pal.base,
      colorTip: pal.tip,
    };
    return makePetalGeometry(shape);
  };

  const parts: FlowerParts = {
    outer: make(spec.outer, 0.08, false),
    inner: make(spec.inner, 0.05, true),
    spreadOpen: spec.spread,
    spreadClosed: spec.closedSpread,
  };
  cache.set(key, parts);
  return parts;
}

/** Azimuths for the 3 outer and 3 inner petals (60° offset). */
export const OUTER_AZIMUTHS = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
export const INNER_AZIMUTHS = [
  Math.PI / 3,
  Math.PI,
  (Math.PI * 5) / 3,
];
