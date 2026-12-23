import * as THREE from "three";
import { CAKE_DIMS, TOP_RIM_R, TOP_TIER_TOP, capHeight } from "./cake";
import { clamp01, easeOut, getSoftTexture, getStripeTexture, smoothstep } from "./geometry";
import { PuffSystem } from "./particles";

/* =========================================================
   Five birthday candles on the top tier, with 3D teardrop
   flames, a warm point-light glow and a thin ribbon of smoke
   that curls up once a flame is blown out.
   ========================================================= */

const CANDLE_H = 0.34;
const CANDLE_R = 0.042;

/* cream and pastel pink take turns */
const LAYOUT: { x: number; z: number; tone: "cream" | "pink" }[] = [
  { x: -0.5, z: 0.08, tone: "cream" },
  { x: -0.27, z: 0.38, tone: "pink" },
  { x: 0.02, z: 0.47, tone: "cream" },
  { x: 0.3, z: 0.38, tone: "pink" },
  { x: 0.51, z: 0.08, tone: "cream" },
];

/* ---------------------------------------------------------
   Flame geometry — a teardrop of revolution
   --------------------------------------------------------- */
function flameGeometry(h: number, w: number, seg = 18): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0.0001, 0)];
  for (let i = 1; i <= seg; i++) {
    const t = i / seg;
    const r = w * Math.sin(Math.PI * Math.pow(t, 0.7)) * (1 - 0.28 * t);
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), t * h));
  }
  return new THREE.LatheGeometry(pts, 22);
}

interface CandleUnit {
  root: THREE.Group;
  flame: THREE.Group;
  mats: { mat: THREE.MeshBasicMaterial; base: number }[];
  glow: THREE.Sprite;
  light: THREE.PointLight;
  lightBase: number;
  smoke: PuffSystem;
  phase: number;
  delay: number;
  startOut: number | null;
  smokeStart: number | null;
  out: number;
}

export interface CandlesHandle {
  group: THREE.Group;
  update: (elapsed: number, delta: number, lit: boolean, entrance: number) => void;
  /** how many candles are still burning (0..1 share) — for the page's status */
  litCount: () => number;
}

function buildCandles(): CandlesHandle {
  const group = new THREE.Group();
  const units: CandleUnit[] = [];

  const flameGeoOuter = flameGeometry(0.185, 0.052);
  const flameGeoMid = flameGeometry(0.15, 0.038);
  const flameGeoInner = flameGeometry(0.1, 0.025);

  const creamTex = getStripeTexture("#FFF6EC", "#F2B9C4");
  const pinkTex = getStripeTexture("#F5CBD5", "#FFF7EF");

  LAYOUT.forEach((spec, i) => {
    const r = Math.hypot(spec.x, spec.z);
    const baseY = capHeight(r, TOP_RIM_R, TOP_TIER_TOP, CAKE_DIMS.topDome);
    const root = new THREE.Group();
    root.position.set(spec.x, baseY - 0.02, spec.z);

    // wax body with its candy spiral
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(CANDLE_R, CANDLE_R * 1.06, CANDLE_H, 22, 1),
      new THREE.MeshStandardMaterial({
        map: spec.tone === "cream" ? creamTex : pinkTex,
        roughness: 0.4,
        metalness: 0,
      })
    );
    body.position.y = CANDLE_H / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    // wick
    const wick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0045, 0.0045, 0.036, 6),
      new THREE.MeshStandardMaterial({ color: "#4A3B33", roughness: 0.9, metalness: 0 })
    );
    wick.position.y = CANDLE_H + 0.016;
    root.add(wick);

    // flame — three nested shells, each its own material so they fade together
    const flame = new THREE.Group();
    flame.position.y = CANDLE_H + 0.028;
    const mkMat = (color: string, base: number) =>
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: base,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      });
    const mats: { mat: THREE.MeshBasicMaterial; base: number }[] = [];
    const addShell = (geo: THREE.BufferGeometry, color: string, base: number) => {
      const mat = mkMat(color, base);
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = 4;
      flame.add(m);
      mats.push({ mat, base });
    };
    addShell(flameGeoOuter, "#FF8A2B", 0.62);
    addShell(flameGeoMid, "#FFB43D", 0.8);
    addShell(flameGeoInner, "#FFE9A6", 0.95);
    root.add(flame);

    // soft warm halo behind the flame
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: getSoftTexture(),
        color: "#FFB066",
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        toneMapped: false,
      })
    );
    glow.scale.set(0.46, 0.5, 1);
    glow.position.y = flame.position.y + 0.05;
    glow.renderOrder = 3;
    root.add(glow);

    // a small point light so the flames kiss the frosting
    const lightBase = 1.9;
    const light = new THREE.PointLight("#FFB36B", lightBase, 3.6, 2);
    light.position.y = flame.position.y + 0.07;
    root.add(light);

    // the smoke ribbon that appears once the flame is out
    const smoke = new PuffSystem({
      count: 14,
      spawnR: 0.012,
      spawnY: flame.position.y + 0.02,
      rise: 0.14,
      drift: 0.05,
      lifeMin: 1.5,
      lifeMax: 2.6,
      sizeStart: 0.045,
      sizeEnd: 0.16,
      color: "#EFEAE6",
      opacity: 0.5,
    });
    root.add(smoke.points);

    group.add(root);
    units.push({
      root,
      flame,
      mats,
      glow,
      light,
      lightBase,
      smoke,
      phase: i * 1.9 + 0.7,
      delay: i * 0.11,
      startOut: null,
      smokeStart: null,
      out: 0,
    });
  });

  const update = (elapsed: number, delta: number, lit: boolean, entrance: number) => {
    const dt = Math.min(delta, 0.05);
    for (const c of units) {
      if (lit) c.startOut = null;
      else if (c.startOut === null) c.startOut = elapsed;

      const raw = c.startOut === null ? 0 : (elapsed - c.startOut - c.delay) / 0.5;
      const out = easeOut(clamp01(raw));
      c.out = out;

      const flick =
        1 +
        0.08 * Math.sin(elapsed * 11.3 + c.phase) +
        0.05 * Math.sin(elapsed * 17.7 + c.phase * 1.7) +
        0.03 * Math.sin(elapsed * 29 + c.phase * 3.1);
      const tilt = smoothstep(out / 0.6) * 1.05;
      const shrink = 1 - smoothstep((out - 0.05) / 0.6);
      const alpha = 1 - smoothstep((out - 0.28) / 0.72);

      c.flame.visible = shrink > 0.015;
      c.flame.rotation.z = -tilt * 0.9 + Math.sin(elapsed * 8.4 + c.phase) * 0.06 * (1 - out);
      c.flame.rotation.x = tilt * 0.38;
      const sx = shrink * (0.97 + 0.06 * Math.sin(elapsed * 13 + c.phase));
      const sy = shrink * flick * (1 - 0.12 * out);
      const sz = shrink * (0.97 + 0.06 * Math.cos(elapsed * 12.4 + c.phase));
      c.flame.scale.set(sx, sy, sz);

      for (const m of c.mats) m.mat.opacity = m.base * alpha;
      c.glow.material.opacity = 0.36 * alpha * (0.85 + 0.15 * flick);
      c.light.intensity = c.lightBase * alpha * entrance;

      // smoke: a finite ribbon that thins out again
      const smokeOn = out >= 0.82;
      if (smokeOn && c.smokeStart === null) c.smokeStart = elapsed;
      if (!smokeOn) c.smokeStart = null;
      let strength = 0;
      if (c.smokeStart !== null) {
        const age = elapsed - c.smokeStart;
        const dur = 5.4;
        if (age < dur) {
          strength = smoothstep(age / 0.5) * (1 - smoothstep((age - (dur - 1.7)) / 1.7));
        }
      }
      c.smoke.update(dt, strength > 0.02, strength);
    }
  };

  return {
    group,
    update,
    litCount: () => units.reduce((n, c) => n + (c.out < 0.5 ? 1 : 0), 0),
  };
}

let cached: CandlesHandle | null = null;

export function getCandles(): CandlesHandle {
  if (!cached) cached = buildCandles();
  return cached;
}
