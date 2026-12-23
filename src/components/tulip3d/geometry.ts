import * as THREE from "three";

/* =========================================================
   Procedural geometry helpers for the 3D tulip bouquet.
   Everything here is generated from maths — no raster art,
   no primitives faking petals. Surfaces are real meshes with
   curvature and a slight thickness.
   ========================================================= */

/** Catmull-Rom interpolation across evenly spaced control values in [0,1]. */
export function catmull(values: number[], t: number): number {
  const n = values.length - 1;
  const x = Math.min(Math.max(t, 0), 1) * n;
  const i = Math.min(Math.floor(x), n - 1);
  const f = x - i;
  const p0 = values[Math.max(i - 1, 0)];
  const p1 = values[i];
  const p2 = values[i + 1];
  const p3 = values[Math.min(i + 2, n)];
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * f +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f +
      (-p0 + 3 * p1 - 3 * p2 + p3) * f * f * f)
  );
}

export type SurfaceFn = (u: number, v: number, out: THREE.Vector3) => void;
export type ColorFn = (u: number, v: number) => THREE.Color | null;
export type ThicknessFn = (u: number, v: number) => number;

/**
 * Build a solid, slightly thick sheet from a mid-surface function.
 * u runs along the length (0 = attached base, 1 = free tip).
 * v runs across the width (-1 .. 1).
 * The surface is duplicated along its normals and stitched at the rim so the
 * mesh has real thickness rather than being an infinitely thin plane.
 *
 * `thickness` may be a function so the shell can thin out toward its rim —
 * that turns the hard 90° edge of a constant-offset shell into a soft,
 * bevelled edge the way a real petal rolls over.
 */
export function buildSheet(
  uSeg: number,
  vSeg: number,
  surface: SurfaceFn,
  thickness: number | ThicknessFn,
  colorAt?: ColorFn
): THREE.BufferGeometry {
  const rows = uSeg + 1;
  const cols = vSeg + 1;

  const P: THREE.Vector3[][] = [];
  for (let i = 0; i < rows; i++) {
    const row: THREE.Vector3[] = [];
    for (let j = 0; j < cols; j++) {
      const p = new THREE.Vector3();
      surface(i / uSeg, (j / vSeg) * 2 - 1, p);
      row.push(p);
    }
    P.push(row);
  }

  const N: THREE.Vector3[][] = [];
  for (let i = 0; i < rows; i++) {
    const row: THREE.Vector3[] = [];
    for (let j = 0; j < cols; j++) {
      const du = new THREE.Vector3().subVectors(
        P[Math.min(i + 1, rows - 1)][j],
        P[Math.max(i - 1, 0)][j]
      );
      const dv = new THREE.Vector3().subVectors(
        P[i][Math.min(j + 1, cols - 1)],
        P[i][Math.max(j - 1, 0)]
      );
      const n = new THREE.Vector3().crossVectors(dv, du);
      if (n.lengthSq() < 1e-12) n.set(0, 1, 0);
      row.push(n.normalize());
    }
    N.push(row);
  }

  const thicknessAt: ThicknessFn =
    typeof thickness === "function" ? thickness : () => thickness;

  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (const sign of [1, -1]) {
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const vv = (j / vSeg) * 2 - 1;
        const half = thicknessAt(i / uSeg, vv) * 0.5;
        const p = P[i][j].clone().addScaledVector(N[i][j], half * sign);
        positions.push(p.x, p.y, p.z);
        if (colorAt) {
          const c = colorAt(i / uSeg, vv);
          if (c) colors.push(c.r, c.g, c.b);
        }
        uvs.push(j / vSeg, i / uSeg);
      }
    }
  }

  const layer = rows * cols;
  const F = (i: number, j: number) => i * cols + j;
  const B = (i: number, j: number) => layer + i * cols + j;

  for (let i = 0; i < uSeg; i++) {
    for (let j = 0; j < vSeg; j++) {
      indices.push(F(i, j), F(i + 1, j), F(i + 1, j + 1));
      indices.push(F(i, j), F(i + 1, j + 1), F(i, j + 1));
      indices.push(B(i, j), B(i, j + 1), B(i + 1, j + 1));
      indices.push(B(i, j), B(i + 1, j + 1), B(i + 1, j));
    }
  }
  for (let i = 0; i < uSeg; i++) {
    indices.push(F(i, 0), F(i + 1, 0), B(i + 1, 0));
    indices.push(F(i, 0), B(i + 1, 0), B(i, 0));
    const jv = vSeg;
    indices.push(F(i, jv), B(i, jv), B(i + 1, jv));
    indices.push(F(i, jv), B(i + 1, jv), F(i + 1, jv));
  }
  for (let j = 0; j < vSeg; j++) {
    indices.push(F(0, j), B(0, j), B(0, j + 1));
    indices.push(F(0, j), B(0, j + 1), F(0, j + 1));
    const iu = uSeg;
    indices.push(F(iu, j), F(iu, j + 1), B(iu, j + 1));
    indices.push(F(iu, j), B(iu, j + 1), B(iu, j));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  if (colors.length) geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/* ---------------------------------------------------------
   Tulip petal
   --------------------------------------------------------- */

export interface PetalShape {
  /** y the petal springs from */
  yStart: number;
  /** distance from the flower axis, sampled base→tip (5 control values) */
  radius: number[];
  /** rise of the petal above yStart, sampled base→tip (5 control values) —
      letting this flatten at the end makes the rim recurve outwards */
  height: number[];
  /** angular half-width around the axis, in radians (5 control values) */
  halfAngle: number[];
  /** rotation of the petal about the axis (radians) */
  azimuth: number;
  /** extra outward lean added toward the tip */
  bend: number;
  /** thickness of the petal shell at its fattest */
  thickness: number;
  /** how strongly the side edges fold toward the axis (0 = flat sheet) */
  cup: number;
  /** gentle outward swell of the mid-surface */
  bulge: number;
  /** how far the rim droops at the sides so the apex reads as a dome */
  rimFall: number;
  /** where the apex begins rounding off into a lobe (0..1, higher = blunter) */
  shoulder: number;
  colorBase: THREE.Color;
  colorTip: THREE.Color;
}

const _tmpColor = new THREE.Color();

/** Thins the shell toward every free rim so its edge rolls over softly. */
function rimFade(u: number, v: number): number {
  const du = Math.min(u, 1 - u);
  const dv = 1 - Math.abs(v);
  const soft = (t: number) => 0.16 + 0.84 * Math.pow(THREE.MathUtils.clamp(t / 0.14, 0, 1), 0.55);
  return Math.min(soft(du), soft(dv));
}

/**
 * A single tulip petal: a cupped, curved shell.
 *
 * The mid-surface is swept around the flower axis (that is what makes the
 * petals cup together into a goblet) while the outline stays broad through the
 * body and rounds off into a soft lobe at the apex — no flat cut, no square
 * corners. `cup` folds the side edges inward, `bulge` swells the centre and
 * the shell tapers toward its rims so the edge reads as a rolled-over petal
 * rather than a thick slab.
 */
export function makePetalGeometry(shape: PetalShape, uSeg = 44, vSeg = 34): THREE.BufferGeometry {
  const { azimuth } = shape;
  const shoulder = THREE.MathUtils.clamp(shape.shoulder, 0.34, 0.9);

  // relative half-width: full through the body, then a circular arc to the apex
  const outline = (u: number) => {
    if (u <= shoulder) return 1;
    const t = (u - shoulder) / (1 - shoulder);
    return Math.sqrt(Math.max(0, 1 - t * t));
  };

  return buildSheet(
    uSeg,
    vSeg,
    (u, v, out) => {
      const close = outline(u);
      const half = catmull(shape.halfAngle, u) * close;
      const rSpine = catmull(shape.radius, u) + shape.bend * u * u;
      const ySpine = shape.yStart + catmull(shape.height, u);

      // cross-section: sides fold toward the axis, the centre swells outward;
      // both fade at the apex so the petal closes to a soft point, not a wall
      const sides = v * v;
      const curl = shape.cup * u * sides * close;
      const swell = shape.bulge * Math.sin(Math.PI * u) * (1 - sides);
      const r = rSpine - curl + swell;

      // and the rim drops at the sides so the apex domes instead of cutting off
      const y = ySpine - shape.rimFall * u * u * sides * close;

      const theta = azimuth + half * v;
      out.set(r * Math.sin(theta), y, r * Math.cos(theta));
    },
    (u, v) => shape.thickness * rimFade(u, v),
    (u) => _tmpColor.copy(shape.colorBase).lerp(shape.colorTip, Math.pow(u, 0.8))
  );
}

/* ---------------------------------------------------------
   Tulip leaf — long, tapered, pointed, gently arching
   --------------------------------------------------------- */

export function makeLeafGeometry(
  length: number,
  width: number,
  arch: number,
  fold: number,
  thickness: number,
  colorBase: THREE.Color,
  colorTip: THREE.Color,
  uSeg = 32,
  vSeg = 14
): THREE.BufferGeometry {
  return buildSheet(
    uSeg,
    vSeg,
    (u, v, out) => {
      // lanceolate blade: a narrow sheathing base, widest low, tapering to a
      // fine point at the tip (never a flat rectangle)
      const taper = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.82);
      const blade = width * (0.16 + 0.84 * taper);
      const x = blade * v;
      const y = length * u;
      // arch back, curl the edges up and raise a soft ridge along the midrib
      const ridge = fold * (v * v) - fold * 0.35;
      const z = -arch * Math.sin(u * Math.PI) + ridge;
      out.set(x, y, z);
    },
    (u, v) =>
      thickness *
      (0.35 + 0.65 * Math.min(1, Math.sin(Math.PI * Math.pow(u, 0.7)) * 2)) *
      (1 - 0.55 * Math.pow(Math.abs(v), 6)),
    (u, v) => {
      const c = _tmpColor.copy(colorBase).lerp(colorTip, Math.pow(u, 0.9));
      // a deeper midrib and faint lateral veins so the blade reads as a leaf
      const midrib = 1 - 0.16 * Math.exp(-Math.pow(v / 0.13, 2));
      const veins = 0.045 * Math.sin(u * 30 + Math.abs(v) * 3.5);
      c.multiplyScalar(midrib + veins);
      return c;
    }
  );
}

/* ---------------------------------------------------------
   Curved stem — a real tube so it has volume
   --------------------------------------------------------- */

export function makeStemGeometry(
  points: THREE.Vector3[],
  radius: number,
  tubularSegments = 24,
  radialSegments = 8
): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  return new THREE.TubeGeometry(curve, tubularSegments, radius, radialSegments, false);
}
