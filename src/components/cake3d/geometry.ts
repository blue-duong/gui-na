import * as THREE from "three";

/* =========================================================
   Procedural geometry helpers for the 3D birthday cake.

   Like the bouquet, nothing here is a raster image: tiers,
   frosting, drips, piped cream and the fruit are all real
   meshes generated from maths so they read with genuine
   volume, curvature and a soft cream sheen.
   ========================================================= */

export { catmull } from "../tulip3d/geometry";

export const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

export const smoothstep = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/** ease-out-quart — a lively settle for entrances */
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/* ---------------------------------------------------------
   Revolved shell — a surface of revolution with real thickness
   --------------------------------------------------------- */

export type RevolveSurface = (u: number, a: number, out: THREE.Vector3) => void;

/**
 * Build a closed loop of revolution from a mid-surface function and give it
 * thickness, so a frosting hem reads as soft piped cream rather than paper.
 * `u` runs along the profile (0 = centre/top, 1 = hanging drip tip), `a` is the
 * angle around the Y axis in [0, 2π). Both rims are stitched shut, so the shell
 * has no open edges.
 */
export function buildRevolveShell(
  uSeg: number,
  aSeg: number,
  surface: RevolveSurface,
  thickness: number | ((u: number, a: number) => number),
  colorAt?: (u: number, a: number) => THREE.Color | null
): THREE.BufferGeometry {
  const rows = uSeg + 1;
  const cols = aSeg;

  const P: THREE.Vector3[][] = [];
  for (let i = 0; i < rows; i++) {
    const row: THREE.Vector3[] = [];
    for (let j = 0; j < cols; j++) {
      const p = new THREE.Vector3();
      surface(i / uSeg, (j / cols) * Math.PI * 2, p);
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
      const dv = new THREE.Vector3().subVectors(P[i][(j + 1) % cols], P[i][(j - 1 + cols) % cols]);
      const n = new THREE.Vector3().crossVectors(dv, du);
      if (n.lengthSq() < 1e-12) n.set(0, 1, 0);
      row.push(n.normalize());
    }
    N.push(row);
  }

  const th = typeof thickness === "function" ? thickness : () => thickness;

  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (const sign of [1, -1]) {
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const u = i / uSeg;
        const a = (j / cols) * Math.PI * 2;
        const half = th(u, a) * 0.5;
        const p = P[i][j].clone().addScaledVector(N[i][j], half * sign);
        positions.push(p.x, p.y, p.z);
        if (colorAt) {
          const c = colorAt(u, a);
          if (c) colors.push(c.r, c.g, c.b);
        }
        uvs.push(j / cols, u);
      }
    }
  }

  const layer = rows * cols;
  const F = (i: number, j: number) => i * cols + (j % cols);
  const B = (i: number, j: number) => layer + i * cols + (j % cols);

  for (let i = 0; i < uSeg; i++) {
    for (let j = 0; j < cols; j++) {
      const j2 = (j + 1) % cols;
      indices.push(F(i, j), F(i + 1, j), F(i + 1, j2));
      indices.push(F(i, j), F(i + 1, j2), F(i, j2));
      indices.push(B(i, j), B(i, j2), B(i + 1, j2));
      indices.push(B(i, j), B(i + 1, j2), B(i + 1, j));
    }
  }
  // stitch the two free rims shut
  for (let j = 0; j < cols; j++) {
    const j2 = (j + 1) % cols;
    indices.push(F(0, j), B(0, j), B(0, j2));
    indices.push(F(0, j), B(0, j2), F(0, j2));
    const iu = uSeg;
    indices.push(F(iu, j), F(iu, j2), B(iu, j2));
    indices.push(F(iu, j), B(iu, j2), B(iu, j));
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
   Tier profile — a rounded cake drum
   --------------------------------------------------------- */

/**
 * Lathe profile for one cake tier: a gently rounded shoulder and a shallow
 * domed top (the frosting settles into a soft crown) sitting on a flat base.
 * Returned as Vector2(r, y) points ready for THREE.LatheGeometry.
 */
export function roundedTierProfile(R: number, H: number, shoulder = 0.16, dome = 0.05): THREE.Vector2[] {
  const p: THREE.Vector2[] = [];
  p.push(new THREE.Vector2(0, 0));
  p.push(new THREE.Vector2(R * 0.45, 0));
  p.push(new THREE.Vector2(R, 0));
  const yTop = H - shoulder;
  p.push(new THREE.Vector2(R, yTop * 0.5));
  p.push(new THREE.Vector2(R, yTop));
  const cx = R - shoulder;
  for (let i = 1; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    p.push(new THREE.Vector2(cx + Math.cos(a) * shoulder, yTop + Math.sin(a) * shoulder));
  }
  const rTop = R - shoulder;
  for (let i = 1; i <= 4; i++) {
    const t = i / 4;
    p.push(new THREE.Vector2(Math.max(rTop * (1 - t), 0.0001), H + dome * Math.sin((t * Math.PI) / 2)));
  }
  p.push(new THREE.Vector2(0, H + dome));
  return p;
}

/* ---------------------------------------------------------
   Piped cream rope — a tube swirled around a circle
   --------------------------------------------------------- */

/** A continuous piped bead of buttercream: a tube riding a slightly wavy ring. */
export function pipeRope(
  radius: number,
  y: number,
  beads: number,
  amp: number,
  tubeRadius: number,
  tubularSeg = 200,
  radialSeg = 8
): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= tubularSeg; i++) {
    const a = (i / tubularSeg) * Math.PI * 2;
    pts.push(new THREE.Vector3(radius * Math.sin(a), y + amp * Math.sin(beads * a), radius * Math.cos(a)));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.5);
  return new THREE.TubeGeometry(curve, tubularSeg, tubeRadius, radialSeg, false);
}

/** A single-stroke tube through a list of points — used for the "24" topper. */
export function strokeTube(
  pts: [number, number][],
  radius: number,
  tubularSeg = 90,
  radialSeg = 7
): THREE.BufferGeometry {
  const v = pts.map(([x, y]) => new THREE.Vector3(x, y, 0));
  const curve = new THREE.CatmullRomCurve3(v, false, "centripetal", 0.5);
  return new THREE.TubeGeometry(curve, tubularSeg, radius, radialSeg, false);
}

/* ---------------------------------------------------------
   Small canvas textures
   --------------------------------------------------------- */

let softTex: THREE.CanvasTexture | null = null;

/** A soft white radial puff, used for flames' glow and for smoke/sparkles. */
export function getSoftTexture(): THREE.CanvasTexture {
  if (softTex) return softTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.55)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  softTex = t;
  return t;
}

const stripeCache = new Map<string, THREE.CanvasTexture>();

/** Candy spiral for the candles: diagonal stripes that tile seamlessly. */
export function getStripeTexture(base: string, stripe: string): THREE.CanvasTexture {
  const key = `${base}|${stripe}`;
  const hit = stripeCache.get(key);
  if (hit) return hit;
  const w = 64;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = stripe;
  g.lineWidth = 9;
  g.lineCap = "round";
  const stripes = 8;
  const step = h / stripes; // 32 → 64 is a whole number of steps, so x wraps
  for (let i = -stripes; i <= stripes * 2; i++) {
    const y = i * step;
    g.beginPath();
    g.moveTo(-w, y);
    g.lineTo(w * 2, y + w * 3);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  stripeCache.set(key, t);
  return t;
}

/* ---------------------------------------------------------
   Point-sprite material — soft puffs for smoke and sparkles
   --------------------------------------------------------- */

export const PARTICLE_VERT = /* glsl */ `
  attribute float aAlpha;
  attribute float aSize;
  varying float vAlpha;
  uniform float uScale;
  void main() {
    vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uScale / max(-mv.z, 0.001);
    gl_Position = projectionMatrix * mv;
  }
`;

export const PARTICLE_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  void main() {
    vec4 tex = texture2D(uMap, gl_PointCoord);
    float a = tex.a * vAlpha * uOpacity;
    if (a < 0.008) discard;
    gl_FragColor = vec4(uColor, a);
  }
`;

/** A per-point alpha/size sprite material (smoke, sparkles). */
export function makePuffMaterial(color: string, opacity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: getSoftTexture() },
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uScale: { value: 260 },
    },
    vertexShader: PARTICLE_VERT,
    fragmentShader: PARTICLE_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: true,
  });
}

