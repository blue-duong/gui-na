import * as THREE from "three";
import { buildSheet, catmull } from "./geometry";

/* =========================================================
   Wrapping paper and satin ribbon bow.

   The paper is one continuous 360° sheet per layer, cinched at a
   narrow waist (where the satin band ties) and flaring into a wide
   ruffled mouth up among the blooms and a splayed hem below — the
   classic florist silhouette. Three layers sit a few degrees apart
   so the sheets read as stacked tissue, never as loose petals.

   The bow is built from real ribbon tubes: two loops, a knot and
   two draping tails, each with width, thickness and gentle folds.
   Palette: cream #FFF1E9, blush #F7CCD3, pink #EFA6B5.
   ========================================================= */

const CREAM = new THREE.Color("#FFF1E9");
const BLUSH = new THREE.Color("#F7CCD3");
const SOFT_PINK = new THREE.Color("#F4B8C6");
const PINK = new THREE.Color("#EFA6B5");
const DUSTY = new THREE.Color("#D992A1");

let paperMaterial: THREE.MeshPhysicalMaterial | null = null;
function getPaperMaterial(): THREE.MeshPhysicalMaterial {
  if (!paperMaterial) {
    paperMaterial = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0,
      clearcoat: 0.1,
      clearcoatRoughness: 0.95,
      sheen: 0.4,
      sheenRoughness: 0.9,
      sheenColor: new THREE.Color("#FFF7F1"),
      side: THREE.DoubleSide,
      envMapIntensity: 0.5,
    });
  }
  return paperMaterial;
}

let satinMaterial: THREE.MeshPhysicalMaterial | null = null;
function getSatinMaterial(): THREE.MeshPhysicalMaterial {
  if (!satinMaterial) {
    satinMaterial = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.32,
      metalness: 0,
      clearcoat: 0.55,
      clearcoatRoughness: 0.35,
      sheen: 0.85,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color("#FFF0F3"),
      envMapIntensity: 1.0,
      side: THREE.DoubleSide,
    });
  }
  return satinMaterial;
}

/* ---------------------------------------------------------
   Wrapping paper — one continuous cone around the stem bundle
   --------------------------------------------------------- */

interface WrapLayerOptions {
  /** radius at u = 0 (wide mouth among the blooms) → u = 1 (splayed hem) */
  radius: number[];
  /** height at the same five control points */
  height: number[];
  /** rotational offset so stacked sheets don't line up */
  azOffset: number;
  /** vertical creases running down the sheet */
  pleats: number;
  pleatAmp: number;
  /** how steeply the creases grow from the smooth waist to the free edges */
  foldFalloff: number;
  /** ruffled edge: wave count and depth at the mouth and hem */
  waveFreq: number;
  waveAmp: number;
  /** how strongly the lobes push the free edges outward */
  lobe: number;
  colorMid: THREE.Color;
  colorEdge: THREE.Color;
  thickness: number;
}

/**
 * One continuous sheet of the wrap. The profile (radius + height control
 * points) pinches at a waist and flares into a wide ruffled mouth and hem;
 * creases and edge lobes are added on top so the paper reads as soft folded
 * tissue rather than a plain cone.
 */
function buildWrapLayer(o: WrapLayerOptions): THREE.Mesh {
  const geo = buildSheet(
    40,
    152,
    (u, v, out) => {
      const r0 = catmull(o.radius, u);
      const y0 = catmull(o.height, u);
      const az = v * Math.PI + o.azOffset;

      // 0 at the cinched waist, 1 at the two free edges
      const edge = Math.pow(Math.abs(2 * u - 1), o.foldFalloff);

      // creases: gentle at the waist, crumpling toward the free edges
      const fold = 1 + o.pleatAmp * (0.3 + 0.7 * edge) * Math.sin(v * Math.PI * o.pleats);

      // ruffled mouth + hem — the sheet rises and falls in soft lobes
      const wave = Math.sin(v * Math.PI * o.waveFreq);

      const r = r0 * fold + o.lobe * o.waveAmp * edge * wave;
      const y = y0 + o.waveAmp * edge * wave;
      out.set(r * Math.sin(az), y, r * Math.cos(az));
    },
    o.thickness,
    (u) => o.colorMid.clone().lerp(o.colorEdge, Math.pow(Math.abs(2 * u - 1), 1.05))
  );
  const mesh = new THREE.Mesh(geo, getPaperMaterial());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/* ---------------------------------------------------------
   Ribbon — a flattened satin tube
   --------------------------------------------------------- */

interface RibbonOptions {
  points: THREE.Vector3[];
  closed?: boolean;
  samples?: number;
  halfWidth: (u: number, foldPhase?: number) => number;
  halfThickness: (u: number) => number;
  colorStart?: THREE.Color;
  colorEnd?: THREE.Color;
  refUp?: THREE.Vector3;
  radialSegments?: number;
  /** extra ripple in the width so the ribbon catches soft folds */
  foldAmp?: number;
}

function buildRibbonTube(o: RibbonOptions): THREE.BufferGeometry {
  const closed = o.closed ?? false;
  const samples = o.samples ?? 48;
  const cols = o.radialSegments ?? 10;
  const refUp = (o.refUp ?? new THREE.Vector3(0, 0, 1)).clone().normalize();
  const colorStart = o.colorStart ?? BLUSH;
  const colorEnd = o.colorEnd ?? PINK;
  const foldAmp = o.foldAmp ?? 0;

  const curve = new THREE.CatmullRomCurve3(o.points, closed, "centripetal", 0.5);

  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const p = new THREE.Vector3();
  const t = new THREE.Vector3();
  const w = new THREE.Vector3();
  const th = new THREE.Vector3();
  const col = new THREE.Color();

  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    curve.getPointAt(u, p);
    curve.getTangentAt(u, t).normalize();
    w.crossVectors(t, refUp);
    if (w.lengthSq() < 1e-9) w.set(1, 0, 0);
    w.normalize();
    th.crossVectors(t, w).normalize();
    const hw = o.halfWidth(u, u * Math.PI * 2);
    const ht = o.halfThickness(u);
    for (let k = 0; k < cols; k++) {
      const phi = (k / cols) * Math.PI * 2;
      const cx = Math.cos(phi) * hw;
      const cy = Math.sin(phi) * ht;
      const ripple = foldAmp * Math.sin(phi * 3 + u * Math.PI * 6) * hw * 0.12;
      positions.push(
        p.x + w.x * (cx + ripple) + th.x * cy,
        p.y + w.y * (cx + ripple) + th.y * cy,
        p.z + w.z * (cx + ripple) + th.z * cy
      );
      col.copy(colorStart).lerp(colorEnd, u);
      colors.push(col.r, col.g, col.b);
      uvs.push(u, k / cols);
    }
  }

  for (let i = 0; i < samples; i++) {
    for (let k = 0; k < cols; k++) {
      const k2 = (k + 1) % cols;
      const a = i * cols + k;
      const b = i * cols + k2;
      const c = (i + 1) * cols + k;
      const d = (i + 1) * cols + k2;
      indices.push(a, c, d, a, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

export interface BowParts {
  group: THREE.Group;
  /** objects the animation can gently rock */
  sway: THREE.Object3D[];
}

/**
 * A soft satin bow: two rounded loops pinched at the knot, a small knot and
 * two ribbon tails falling with a subtle S-curve. Every part is a real ribbon
 * tube so it has width, thickness and a soft satin sheen.
 */
export function buildRibbonBow(scale = 1): BowParts {
  const group = new THREE.Group();
  const sway: THREE.Object3D[] = [];

  // the ribbon is a flat band whose ends pinch together at the knot
  const bandWidth = (u: number) => 0.084 + 0.05 * Math.sin(Math.PI * u);
  const bandThick = () => 0.016;

  const makeLoop = (side: number, lift: number) => {
    const rx = 0.38;
    const ry = 0.31;
    const n = 28;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) {
      const s = i / n;
      const th = Math.PI + s * Math.PI * 2;
      const px = side * (rx + rx * Math.cos(th));
      const py = ry * Math.sin(th) + lift;
      // nudge the loop forward out of its plane so it has volume
      const pz = 0.11 * Math.sin(th);
      pts.push(new THREE.Vector3(px, py, pz));
    }
    const geo = buildRibbonTube({
      points: pts,
      samples: 64,
      halfWidth: bandWidth,
      halfThickness: bandThick,
      colorStart: BLUSH,
      colorEnd: PINK,
      foldAmp: 0.6,
    });
    const pivot = new THREE.Group();
    pivot.rotation.y = side * 0.34;
    pivot.rotation.z = side * 0.16;
    pivot.rotation.x = -0.1;
    const mesh = new THREE.Mesh(geo, getSatinMaterial());
    mesh.castShadow = true;
    pivot.add(mesh);
    return pivot;
  };

  const leftLoop = makeLoop(-1, 0.06);
  const rightLoop = makeLoop(1, 0.06);
  group.add(leftLoop, rightLoop);
  sway.push(leftLoop, rightLoop);

  // gathered knot at the centre
  const knot = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 22, 16),
    new THREE.MeshPhysicalMaterial({
      color: PINK,
      roughness: 0.34,
      clearcoat: 0.5,
      clearcoatRoughness: 0.35,
      sheen: 0.8,
      sheenColor: new THREE.Color("#FFF0F3"),
    })
  );
  knot.scale.set(1.5, 1.0, 0.8);
  knot.castShadow = true;
  group.add(knot);

  // tails sweep down AND forward so they drape across the paper cone instead
  // of plunging straight through it
  const makeTail = (side: number, len: number) => {
    const pts = [
      new THREE.Vector3(0.02 * side, -0.02, 0.06),
      new THREE.Vector3(0.08 * side, -0.02 - 0.3 * len, 0.05 + 0.18 * len),
      new THREE.Vector3(0.16 * side, -0.02 - 0.62 * len, 0.05 + 0.3 * len),
      new THREE.Vector3(0.22 * side, -0.02 - 0.94 * len, 0.05 + 0.4 * len),
      new THREE.Vector3(0.27 * side, -0.02 - 1.24 * len, 0.05 + 0.5 * len),
    ];
    const geo = buildRibbonTube({
      points: pts,
      samples: 52,
      halfWidth: (u) => 0.1 * (1 - Math.pow(u, 4)) + 0.014,
      halfThickness: () => 0.012,
      colorStart: PINK,
      colorEnd: DUSTY,
      foldAmp: 0.9,
    });
    const pivot = new THREE.Group();
    pivot.rotation.y = side * -0.24;
    pivot.rotation.z = side * 0.14;
    const mesh = new THREE.Mesh(geo, getSatinMaterial());
    mesh.castShadow = true;
    pivot.add(mesh);
    return pivot;
  };

  const tailA = makeTail(-1, 1.0);
  const tailB = makeTail(1, 0.82);
  group.add(tailA, tailB);
  sway.push(tailA, tailB);

  group.scale.setScalar(scale);
  return { group, sway };
}

/**
 * The paper wrap around the stem bundle: three continuous sheets cinched at a
 * narrow waist and flaring into a wide ruffled mouth (up among the blooms) and
 * a splayed hem below. Each layer is turned a little so they read as stacked
 * tissue paper.
 */
export function buildWrapping(): THREE.Group {
  const group = new THREE.Group();

  // outermost sheet — widest mouth rising up among the blooms, deepest splay
  group.add(
    buildWrapLayer({
      radius: [1.0, 0.72, 0.42, 0.58, 0.9],
      height: [1.34, 0.66, -0.16, -0.72, -1.26],
      azOffset: 0.0,
      pleats: 6,
      pleatAmp: 0.085,
      foldFalloff: 1.05,
      waveFreq: 3,
      waveAmp: 0.12,
      lobe: 0.3,
      colorMid: SOFT_PINK,
      colorEdge: BLUSH,
      thickness: 0.016,
    })
  );

  // middle sheet, turned so its gather hides behind the first
  group.add(
    buildWrapLayer({
      radius: [0.82, 0.58, 0.34, 0.46, 0.68],
      height: [1.08, 0.52, -0.12, -0.58, -1.02],
      azOffset: 0.7,
      pleats: 6,
      pleatAmp: 0.08,
      foldFalloff: 1.1,
      waveFreq: 3,
      waveAmp: 0.1,
      lobe: 0.28,
      colorMid: BLUSH,
      colorEdge: CREAM,
      thickness: 0.015,
    })
  );

  // innermost sheet hugging the stems
  group.add(
    buildWrapLayer({
      radius: [0.62, 0.46, 0.26, 0.34, 0.5],
      height: [0.88, 0.42, -0.06, -0.44, -0.8],
      azOffset: 1.3,
      pleats: 5,
      pleatAmp: 0.075,
      foldFalloff: 1.15,
      waveFreq: 3,
      waveAmp: 0.09,
      lobe: 0.26,
      colorMid: CREAM,
      colorEdge: BLUSH,
      thickness: 0.014,
    })
  );

  // a satin band cinching the paper at the waist, under the bow
  const bandY = -0.12;
  const bandPts: THREE.Vector3[] = [];
  const bandR = 0.46;
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2;
    bandPts.push(new THREE.Vector3(bandR * Math.sin(a), bandY, bandR * Math.cos(a)));
  }
  const band = new THREE.Mesh(
    buildRibbonTube({
      points: bandPts,
      closed: true,
      samples: 130,
      halfWidth: () => 0.055,
      halfThickness: () => 0.013,
      colorStart: DUSTY,
      colorEnd: PINK,
    }),
    getSatinMaterial()
  );
  band.castShadow = true;
  group.add(band);

  return group;
}
