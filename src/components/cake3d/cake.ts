import * as THREE from "three";
import { buildRevolveShell, pipeRope, roundedTierProfile, strokeTube } from "./geometry";

/* =========================================================
   The 3D celebration cake.

   Two tiers of pastel buttercream, a soft frosting cap with
   cream drips running over each shoulder, piped cream borders,
   a few strawberries, cherries and sugar pearls, and a slim
   "24" topper. Everything is generated procedurally — no
   raster art, no low-poly shortcuts.
   ========================================================= */

export const CAKE_DIMS = {
  baseR: 1.5,
  baseH: 0.92,
  baseShoulder: 0.18,
  baseDome: 0.05,
  topR: 0.96,
  topH: 0.78,
  topShoulder: 0.14,
  topDome: 0.045,
  /** the top tier sinks a little into the lower tier's frosting */
  topBaseY: 0.855,
};

export const BASE_RIM_R = CAKE_DIMS.baseR - CAKE_DIMS.baseShoulder;
export const TOP_RIM_R = CAKE_DIMS.topR - CAKE_DIMS.topShoulder;
export const TOP_TIER_TOP = CAKE_DIMS.topBaseY + CAKE_DIMS.topH;

/** Height of the domed frosting cap at radius r (r within the tier's top plate). */
export function capHeight(r: number, plateR: number, baseY: number, dome: number): number {
  const t = Math.min(r / plateR, 1);
  return baseY + dome * Math.sqrt(Math.max(0, 1 - t * t));
}

/* ---------------------------------------------------------
   Palette
   --------------------------------------------------------- */
const IVORY = new THREE.Color("#FFF4EC");
const CREAM = new THREE.Color("#FFFBF4");
const BLUSH = new THREE.Color("#F6CBD4");
const STRAWBERRY_PINK = new THREE.Color("#F0A7B6");
const PINK_BODY = new THREE.Color("#F3C6CE");
const STRAW_RED = new THREE.Color("#CE3450");
const STRAW_RED_DARK = new THREE.Color("#8E2236");
const CHERRY_RED = new THREE.Color("#A82338");
const GREEN = new THREE.Color("#7FA26A");
const PEARL = new THREE.Color("#FFF8F0");

/* ---------------------------------------------------------
   Materials
   --------------------------------------------------------- */
function vertexFrostingMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.44,
    metalness: 0,
    clearcoat: 0.4,
    clearcoatRoughness: 0.45,
    sheen: 0.55,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color("#FFF6F2"),
    envMapIntensity: 0.85,
    side: THREE.DoubleSide,
  });
}

function bodyMaterial(color: THREE.Color): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.46,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.5,
    sheen: 0.5,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color("#FFF6F2"),
    envMapIntensity: 0.8,
  });
}

/* ---------------------------------------------------------
   Frosting cap with drips
   --------------------------------------------------------- */
interface DripCapOptions {
  R: number; // tier radius
  H: number; // tier height (flat top plane)
  shoulder: number;
  rimR: number; // top plate radius
  dome: number;
  tongues: number;
  baseLen: number;
  dripLen: number;
  phase: number;
  colorTop: THREE.Color;
  colorTip: THREE.Color;
  uRim: number;
  thickness: number;
}

/** Radius of the tier wall at a given height, following the rounded shoulder. */
function tierRadiusAt(y: number, R: number, H: number, shoulder: number): number {
  const cy = H - shoulder;
  if (y >= cy) {
    const dy = Math.min(y - cy, shoulder);
    return R - shoulder + Math.sqrt(Math.max(0, shoulder * shoulder - dy * dy));
  }
  return R;
}

function buildDripCap(o: DripCapOptions): THREE.BufferGeometry {
  const tmp = new THREE.Color();
  return buildRevolveShell(
    46,
    128,
    (u, a, out) => {
      let r: number;
      let y: number;
      if (u < o.uRim) {
        const t = u / o.uRim;
        r = o.rimR * Math.sin((t * Math.PI) / 2);
        y = o.H + o.dome * Math.cos((t * Math.PI) / 2);
      } else {
        const t = (u - o.uRim) / (1 - o.uRim);
        const tongue = Math.pow(0.5 + 0.5 * Math.cos(o.tongues * a + o.phase), 1.35);
        const len = o.baseLen + o.dripLen * tongue;
        y = o.H - len * t;
        r =
          tierRadiusAt(y, o.R, o.H, o.shoulder) +
          0.013 +
          0.012 * Math.sin(a * 13 + 1.3) * t +
          0.006 * Math.sin(a * 29 + 0.5) * t;
      }
      out.set(r * Math.sin(a), y, r * Math.cos(a));
    },
    (u) => {
      if (u < o.uRim) return o.thickness;
      const t = (u - o.uRim) / (1 - o.uRim);
      return o.thickness * (1 - 0.34 * Math.pow(t, 2.1));
    },
    (u) => {
      const w = u < o.uRim ? 0 : (u - o.uRim) / (1 - o.uRim);
      return tmp.copy(o.colorTop).lerp(o.colorTip, Math.pow(w, 0.75));
    }
  );
}

/* ---------------------------------------------------------
   Strawberry
   --------------------------------------------------------- */
function buildStrawberry(radius: number, height: number): THREE.Mesh {
  const tmp = new THREE.Color();
  const rows = 7;
  const cols = 12;
  const geo = buildRevolveShell(
    34,
    44,
    (u, a, out) => {
      // u: 0 = bottom tip, 1 = top under the calyx
      const t = u;
      const r = radius * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 0.85) * (1 - 0.15 * t);
      // a soft shoulder so it isn't a perfect cone
      out.set(r * Math.sin(a), t * height, r * Math.cos(a));
    },
    0.006,
    (u, a) => {
      const red = tmp.copy(STRAW_RED_DARK).lerp(STRAW_RED, Math.pow(u, 0.7));
      // seed lattice (staggered rows, tiles around the fruit)
      const fi = u * rows;
      const row = Math.floor(fi);
      const off = row % 2 ? 0.5 : 0;
      const fj = (a / (Math.PI * 2)) * cols + off;
      const du = (fi - row - 0.5) * 1.9;
      const dv = (((fj % 1) + 1) % 1 - 0.5) * 2.5;
      const seed = Math.max(0, 1 - Math.sqrt(du * du + dv * dv) * 2.4);
      return red.lerp(STRAW_RED_DARK, seed * 0.75);
    }
  );
  return new THREE.Mesh(geo, fruitMaterial());
}

let fruitMat: THREE.MeshPhysicalMaterial | null = null;

function fruitMaterial(): THREE.MeshPhysicalMaterial {
  if (!fruitMat) {
    fruitMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.3,
      metalness: 0,
      clearcoat: 0.5,
      clearcoatRoughness: 0.35,
      sheen: 0.3,
      envMapIntensity: 0.9,
      side: THREE.DoubleSide,
    });
  }
  return fruitMat;
}

/* ---------------------------------------------------------
   Build
   --------------------------------------------------------- */
export interface CakeHandle {
  group: THREE.Group;
  parts: {
    board: THREE.Group;
    tiers: THREE.Group;
    frosting: THREE.Group;
    piped: THREE.Group;
    fruit: THREE.Group;
    topper: THREE.Group;
    sway: THREE.Object3D[];
  };
}

function buildCake(): CakeHandle {
  const group = new THREE.Group();
  const parts = {
    board: new THREE.Group(),
    tiers: new THREE.Group(),
    frosting: new THREE.Group(),
    piped: new THREE.Group(),
    fruit: new THREE.Group(),
    topper: new THREE.Group(),
    sway: [] as THREE.Object3D[],
  };
  group.add(parts.board, parts.tiers, parts.frosting, parts.piped, parts.fruit, parts.topper);

  const { baseR, baseH, baseShoulder, baseDome, topR, topH, topShoulder, topDome, topBaseY } = CAKE_DIMS;

  // ---- cake board --------------------------------------------------------
  const board = new THREE.Mesh(
    new THREE.CylinderGeometry(baseR + 0.24, baseR + 0.28, 0.07, 72, 1),
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#FFFFFF"),
      roughness: 0.5,
      metalness: 0,
      clearcoat: 0.3,
      clearcoatRoughness: 0.6,
    })
  );
  board.position.y = -0.035;
  board.receiveShadow = true;
  parts.board.add(board);

  // ---- tier bodies -------------------------------------------------------
  const baseBody = new THREE.Mesh(
    new THREE.LatheGeometry(roundedTierProfile(baseR, baseH, baseShoulder, 0), 72),
    bodyMaterial(PINK_BODY)
  );
  baseBody.castShadow = true;
  baseBody.receiveShadow = true;
  parts.tiers.add(baseBody);

  const topBody = new THREE.Mesh(
    new THREE.LatheGeometry(roundedTierProfile(topR, topH, topShoulder, 0), 64),
    bodyMaterial(IVORY)
  );
  topBody.position.y = topBaseY;
  topBody.castShadow = true;
  topBody.receiveShadow = true;
  parts.tiers.add(topBody);

  // ---- frosting caps with drips -----------------------------------------
  const baseCap = new THREE.Mesh(
    buildDripCap({
      R: baseR,
      H: baseH,
      shoulder: baseShoulder,
      rimR: BASE_RIM_R,
      dome: baseDome,
      tongues: 7,
      baseLen: 0.1,
      dripLen: 0.16,
      phase: 0.6,
      colorTop: CREAM,
      colorTip: BLUSH,
      uRim: 0.42,
      thickness: 0.03,
    }),
    vertexFrostingMaterial()
  );
  baseCap.castShadow = true;
  baseCap.receiveShadow = true;
  parts.frosting.add(baseCap);

  const topCap = new THREE.Mesh(
    buildDripCap({
      R: topR,
      H: topH,
      shoulder: topShoulder,
      rimR: TOP_RIM_R,
      dome: topDome,
      tongues: 6,
      baseLen: 0.08,
      dripLen: 0.15,
      phase: 2.1,
      colorTop: IVORY,
      colorTip: STRAWBERRY_PINK,
      uRim: 0.4,
      thickness: 0.028,
    }),
    vertexFrostingMaterial()
  );
  topCap.position.y = topBaseY;
  topCap.castShadow = true;
  topCap.receiveShadow = true;
  parts.frosting.add(topCap);

  // ---- piped cream borders ----------------------------------------------
  const pipedMat = new THREE.MeshPhysicalMaterial({
    color: CREAM,
    roughness: 0.4,
    metalness: 0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.4,
    sheen: 0.6,
    sheenColor: new THREE.Color("#FFF6F2"),
    envMapIntensity: 0.9,
  });
  const baseRope = new THREE.Mesh(pipeRope(BASE_RIM_R + 0.02, baseH - 0.01, 26, 0.022, 0.05), pipedMat);
  baseRope.castShadow = true;
  parts.piped.add(baseRope);

  const topRope = new THREE.Mesh(
    pipeRope(TOP_RIM_R + 0.015, topH - 0.01, 22, 0.018, 0.042),
    pipedMat
  );
  topRope.position.y = topBaseY;
  topRope.castShadow = true;
  parts.piped.add(topRope);

  // ---- strawberries, cherries, pearls ------------------------------------
  const strawPositions: { a: number; r: number; ly: number }[] = [
    { a: -0.4, r: 0.7, ly: 0 },
    { a: 0.6, r: 0.74, ly: 0 },
    { a: 1.72, r: 0.68, ly: 0 },
    { a: -2.3, r: 0.72, ly: 0 },
    { a: 2.85, r: 0.7, ly: 0 },
  ];
  for (const s of strawPositions) {
    const berry = buildStrawberry(0.085, 0.18);
    const plateR = TOP_RIM_R;
    const y = capHeight(s.r, plateR, TOP_TIER_TOP, topDome) + s.ly;
    berry.position.set(s.r * Math.sin(s.a), y, s.r * Math.cos(s.a));
    berry.rotation.y = s.a;
    berry.rotation.z = 0.12 * Math.sin(s.a * 2);
    berry.castShadow = true;
    parts.fruit.add(berry);

    // five-sided calyx on top
    const calyx = new THREE.Mesh(
      new THREE.ConeGeometry(0.055, 0.035, 5),
      new THREE.MeshStandardMaterial({ color: GREEN, roughness: 0.6, metalness: 0 })
    );
    calyx.scale.set(1, 0.7, 1);
    calyx.position.set(berry.position.x, y + 0.175, berry.position.z);
    calyx.rotation.y = s.a + 0.6;
    calyx.castShadow = true;
    parts.fruit.add(calyx);
  }

  // cherries nestled on the lower tier's frosting ledge
  const cherrySpecs = [
    { a: 0.1, r: BASE_RIM_R - 0.18 },
    { a: -0.85, r: BASE_RIM_R - 0.16 },
  ];
  for (const c of cherrySpecs) {
    const y = capHeight(c.r, BASE_RIM_R, baseH, baseDome) + 0.07;
    const x = c.r * Math.sin(c.a);
    const z = c.r * Math.cos(c.a);
    const cherry = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 22, 16),
      new THREE.MeshPhysicalMaterial({
        color: CHERRY_RED,
        roughness: 0.18,
        metalness: 0,
        clearcoat: 0.9,
        clearcoatRoughness: 0.15,
        envMapIntensity: 1.1,
      })
    );
    cherry.scale.set(1, 0.92, 1);
    cherry.position.set(x, y, z);
    cherry.castShadow = true;
    parts.fruit.add(cherry);

    const stem = new THREE.Mesh(
      strokeTube(
        [
          [0, 0.06],
          [0.02, 0.13],
          [-0.012, 0.21],
        ],
        0.006,
        20,
        6
      ),
      new THREE.MeshStandardMaterial({ color: "#5E7A4B", roughness: 0.65, metalness: 0 })
    );
    stem.position.set(x, y, z);
    parts.fruit.add(stem);
  }

  // sugar pearls, scattered sparingly
  const pearlMat = new THREE.MeshPhysicalMaterial({
    color: PEARL,
    roughness: 0.12,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.2,
  });
  const pearlSpecs = [
    { a: -0.85, r: 0.6, big: false },
    { a: 0.15, r: 0.57, big: true },
    { a: 1.2, r: 0.6, big: false },
    { a: 2.25, r: 0.58, big: false },
    { a: -1.6, r: 0.6, big: true },
    { a: 2.95, r: 0.56, big: false },
    { a: -0.2, r: BASE_RIM_R - 0.3, big: true, lower: true },
    { a: 1.9, r: BASE_RIM_R - 0.32, big: false, lower: true },
  ];
  for (const p of pearlSpecs) {
    const rad = p.big ? 0.034 : 0.023;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(rad, 16, 12), pearlMat);
    if (p.lower) {
      const y = capHeight(p.r, BASE_RIM_R, baseH, baseDome) + rad * 0.7;
      pearl.position.set(p.r * Math.sin(p.a), y, p.r * Math.cos(p.a));
    } else {
      const y = capHeight(p.r, TOP_RIM_R, TOP_TIER_TOP, topDome) + rad * 0.7;
      pearl.position.set(p.r * Math.sin(p.a), y, p.r * Math.cos(p.a));
    }
    pearl.castShadow = true;
    parts.fruit.add(pearl);
  }

  // ---- "24" topper -------------------------------------------------------
  const topperMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#E7A79E"),
    roughness: 0.28,
    metalness: 0.45,
    clearcoat: 0.6,
    clearcoatRoughness: 0.3,
    envMapIntensity: 1.1,
  });
  const topper = new THREE.Group();
  const plateR = TOP_RIM_R;
  const towY = capHeight(0.34, plateR, TOP_TIER_TOP, topDome);
  topper.position.set(0, towY, -0.34);
  topper.rotation.y = 0.06;

  const two: [number, number][] = [
    [0.2, 0.82],
    [0.45, 0.99],
    [0.72, 0.92],
    [0.86, 0.7],
    [0.72, 0.45],
    [0.3, 0.12],
    [0.12, 0.03],
    [0.88, 0.03],
  ];
  const four: [number, number][] = [
    [0.78, 1.0],
    [0.55, 0.6],
    [0.06, 0.4],
    [0.98, 0.44],
  ];
  const fourBar: [number, number][] = [
    [0.7, 0.66],
    [0.7, 0.0],
  ];
  const topperScale = 0.34;
  const digit = (pts: [number, number][]) => {
    const scaled = pts.map(([x, y]) => [x * topperScale * 0.62, y * topperScale] as [number, number]);
    const m = new THREE.Mesh(strokeTube(scaled, 0.021 * 0.9, 80, 7), topperMat);
    m.castShadow = true;
    return m;
  };
  const d2 = digit(two);
  const d4 = digit(four);
  const d4b = digit(fourBar);
  const dx = topperScale * 0.62 + 0.16;
  d4.position.x += dx;
  d4b.position.x += dx;
  topper.add(d2, d4, d4b);

  // a slim stick holding the topper (its lower half disappears into the cream)
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 8), topperMat);
  stick.position.set(dx * 0.5, 0.09, 0);
  topper.add(stick);
  parts.topper.add(topper);
  parts.sway.push(topper);

  return { group, parts };
}

let cached: CakeHandle | null = null;

/** Build once per session — the cake is a singleton scene object. */
export function getCake(): CakeHandle {
  if (!cached) cached = buildCake();
  return cached;
}
