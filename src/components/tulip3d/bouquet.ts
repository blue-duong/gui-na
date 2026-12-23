import * as THREE from "three";
import { buildFlowerHead, getPetalMaterial, setHeadOpen } from "./flower";
import { buildLeaf, buildStemPath } from "./parts";
import { getFlowerParts, type FlowerKind, type FlowerVariant } from "./variants";
import { buildRibbonBow, buildWrapping } from "./wrapping";

/* =========================================================
   The bouquet itself: 9 tulips fanning out of a hand-tied
   neck, leaves, layered paper and a satin bow — plus the
   little animation that opens every bloom in turn.

   Everything is grouped by part (stem / head / leaf / paper /
   bow) so a preview can isolate a single component when
   something looks off.
   ========================================================= */

interface FlowerSpec {
  /** direction around the bundle, 0 = toward the camera */
  az: number;
  /** horizontal distance of the head from the axis */
  radius: number;
  /** head height */
  height: number;
  kind: FlowerKind;
  variant: FlowerVariant;
  /** outward lean of the head */
  lean: number;
  /** spin of the petal rosette */
  twist: number;
  scale: number;
}

/* a hand-tied dome: the heads rise tallest on the axis and step down as they
   fan outward, so no two blooms sit at the same height and the whole cluster
   reads as one rounded bunch rather than a flat row */
const LAYOUT: FlowerSpec[] = [
  { az: 0.18, radius: 0.18, height: 2.5, kind: "cream", variant: "open", lean: 0.05, twist: 0.4, scale: 0.93 },
  { az: 2.2, radius: 0.44, height: 2.24, kind: "pink", variant: "open", lean: 0.1, twist: 1.3, scale: 0.87 },
  { az: -2.15, radius: 0.48, height: 2.14, kind: "cream", variant: "bud", lean: 0.12, twist: 2.1, scale: 0.9 },
  { az: 1.1, radius: 0.66, height: 1.96, kind: "pink", variant: "bud", lean: 0.18, twist: 1.0, scale: 0.86 },
  { az: -1.2, radius: 0.7, height: 1.88, kind: "pink", variant: "open", lean: 0.2, twist: 3.4, scale: 0.84 },
  { az: 0.55, radius: 0.42, height: 2.32, kind: "pink", variant: "wide", lean: 0.12, twist: 4.4, scale: 0.82 },
  { az: -0.6, radius: 0.9, height: 1.68, kind: "cream", variant: "open", lean: 0.26, twist: 5.1, scale: 0.84 },
  { az: 0.95, radius: 0.94, height: 1.6, kind: "pink", variant: "bud", lean: 0.3, twist: 0.9, scale: 0.84 },
  { az: -0.1, radius: 0.68, height: 1.84, kind: "pink", variant: "wide", lean: 0.24, twist: 2.7, scale: 0.86 },
];

interface LeafSpec {
  yaw: number;
  attachY: number;
  length: number;
  width: number;
  lean: number;
  arch: number;
}

/* leaves spring from the upper stem, just above the paper's wide mouth, and
   arch out and away so their tips stay wide of the flower heads instead of
   poking up through them or clipping the wrap */
const LEAF_LAYOUT: LeafSpec[] = [
  { yaw: 0.5, attachY: 0.98, length: 1.3, width: 0.2, lean: 1.14, arch: 0.5 },
  { yaw: -0.75, attachY: 0.82, length: 1.16, width: 0.18, lean: 1.22, arch: 0.48 },
  { yaw: 2.6, attachY: 1.12, length: 1.22, width: 0.19, lean: 1.08, arch: 0.52 },
  { yaw: -2.5, attachY: 0.78, length: 1.1, width: 0.17, lean: 1.24, arch: 0.48 },
  { yaw: 1.5, attachY: 0.92, length: 1.2, width: 0.185, lean: 1.16, arch: 0.5 },
];

/** where the paper is gathered and the satin bow is tied */
const WAIST_Y = -0.1;
const WAIST_R = 0.46;

interface FlowerHandle {
  head: THREE.Group;
  baseLean: number;
  height: number;
  scale: number;
  delay: number;
  phase: number;
}

interface Faller {
  mesh: THREE.Mesh;
  delay: number;
  x0: number;
  z0: number;
  amp: number;
  freq: number;
  phase: number;
  spin: number;
}

export interface BouquetParts {
  stems: THREE.Group;
  heads: THREE.Group;
  leaves: THREE.Group;
  wrapping: THREE.Group;
  bow: THREE.Group;
  fallen: THREE.Group;
}

export interface BouquetHandle {
  group: THREE.Group;
  /** named sub-groups so a debug preview can isolate a component */
  parts: BouquetParts;
  /** elapsed = seconds since start, open = 0..1 global bloom amount */
  update: (elapsed: number, open: number) => void;
}

const smoothstep = (t: number) => {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

/* one slow, uneven breeze that every moving part samples — flowers, leaves
   and ribbon each read it a beat later than the next, so the bouquet drifts
   as a whole instead of snapping between poses */
const breeze = (time: number) =>
  Math.sin(time * 0.55) * 0.6 + Math.sin(time * 0.83 + 1.7) * 0.4;

function buildBouquet(): BouquetHandle {
  const group = new THREE.Group();

  const parts: BouquetParts = {
    stems: new THREE.Group(),
    heads: new THREE.Group(),
    leaves: new THREE.Group(),
    wrapping: new THREE.Group(),
    bow: new THREE.Group(),
    fallen: new THREE.Group(),
  };
  group.add(parts.stems, parts.heads, parts.leaves, parts.wrapping, parts.bow, parts.fallen);

  const flowers: FlowerHandle[] = [];
  const leaves: THREE.Group[] = [];
  const fallers: Faller[] = [];

  // ---- flowers, each on its own curved stem ------------------------------
  LAYOUT.forEach((spec, i) => {
    const dx = Math.sin(spec.az);
    const dz = Math.cos(spec.az);
    const headPos = new THREE.Vector3(spec.radius * dx, spec.height, spec.radius * dz);

    const cut = new THREE.Vector3(0.13 * dx, -1.5, 0.13 * dz);
    const bundle = new THREE.Vector3(0.07 * dx, -1.12, 0.07 * dz);
    const neck = new THREE.Vector3(0.02 * dx, 0.06, 0.02 * dz);
    // a soft outward bow midway so the stem reads as a hand-thrown arc
    const mid = neck.clone().lerp(headPos, 0.55);
    mid.x += dx * spec.radius * 0.16;
    mid.z += dz * spec.radius * 0.16;
    mid.y -= 0.06;
    // finish right at the flower base (inside the green receptacle)
    const top = new THREE.Vector3(headPos.x, headPos.y - 0.14, headPos.z);
    parts.stems.add(buildStemPath([cut, bundle, neck, mid, top], 0.027, 30));

    const head = buildFlowerHead({ kind: spec.kind, variant: spec.variant, open: 0 });
    head.position.copy(headPos);
    head.rotation.order = "YXZ";
    head.rotation.y = spec.az + spec.twist;
    head.rotation.x = spec.lean;
    head.scale.setScalar(spec.scale);
    parts.heads.add(head);

    flowers.push({
      head,
      baseLean: spec.lean,
      height: spec.height,
      scale: spec.scale,
      delay: (i % 5) * 0.11 + (spec.height > 2.2 ? 0 : 0.06),
      phase: i * 1.7,
    });
  });

  // ---- leaves arching out from just above the neck -----------------------
  LEAF_LAYOUT.forEach((spec) => {
    const pos = new THREE.Vector3(0.06 * Math.sin(spec.yaw), spec.attachY, 0.06 * Math.cos(spec.yaw));
    const leaf = buildLeaf({
      length: spec.length,
      width: spec.width,
      arch: spec.arch,
      fold: 0.06,
      position: pos,
      yaw: spec.yaw,
      lean: spec.lean,
      twist: 0,
    });
    parts.leaves.add(leaf);
    leaves.push(leaf);
  });

  // ---- paper + bow -------------------------------------------------------
  parts.wrapping.add(buildWrapping());

  const bow = buildRibbonBow();
  // tied on the cinched waist, sitting on the front of the paper cone
  bow.group.position.set(0, WAIST_Y + 0.03, WAIST_R + 0.04);
  bow.group.rotation.set(0, 0, 0);
  bow.group.scale.setScalar(1.06);
  parts.bow.add(bow.group);

  // ---- a few stray petals that drift down once the flowers open ----------
  const PETALS: [number, number, number, number, number][] = [
    // x0, z0, amp, freq, phase
    [-0.55, 0.5, 0.24, 1.2, 0.4],
    [0.6, 0.62, 0.2, 1.5, 1.9],
    [-0.15, 0.82, 0.26, 1.1, 3.3],
    [0.35, 0.44, 0.18, 1.7, 4.6],
    [-0.75, 0.7, 0.22, 1.35, 2.5],
    [0.2, 0.92, 0.24, 1.25, 5.4],
  ];
  PETALS.forEach((p, i) => {
    const kind: FlowerKind = i % 2 === 0 ? "pink" : "cream";
    const mesh = new THREE.Mesh(getFlowerParts(kind, "open").outer, getPetalMaterial(kind));
    mesh.scale.setScalar(0.36);
    mesh.visible = false;
    parts.fallen.add(mesh);
    fallers.push({
      mesh,
      delay: i * 0.55,
      x0: p[0],
      z0: p[1],
      amp: p[2],
      freq: p[3],
      phase: p[4],
      spin: 1.4 + (i % 3) * 0.6,
    });
  });

  const update = (elapsed: number, open: number) => {
    // flowers open in turn with a soft stagger
    for (const f of flowers) {
      const t = smoothstep((open - f.delay) / 0.62);
      setHeadOpen(f.head, t);
      // each bloom samples the breeze a moment after the last, so the heads
      // sway slightly out of step with one another
      const sway = breeze(elapsed - f.phase * 0.16);
      f.head.rotation.x = f.baseLean + t * 0.1 + sway * 0.014;
      f.head.rotation.z = sway * 0.028;
      f.head.position.y = f.height + t * 0.05;
      f.head.scale.setScalar(f.scale * (1 + t * 0.02));
    }

    // leaves breathe, trailing the stems by a beat
    for (let i = 0; i < leaves.length; i++) {
      const blade = leaves[i].userData.blade as THREE.Object3D | undefined;
      if (blade) {
        const lag = breeze(elapsed - 0.4 - i * 0.13);
        blade.rotation.x = lag * 0.055 + Math.sin(elapsed * 0.7 + i * 1.4) * 0.015;
        blade.rotation.z = lag * 0.03;
      }
    }

    // ribbon flutters, lagging the blooms
    bow.sway.forEach((node, i) => {
      const s = breeze(elapsed - 0.5 - i * 0.15);
      node.rotation.z = s * 0.045;
      node.rotation.x = Math.sin(elapsed * 0.7 + i) * 0.03;
    });

    // petals only appear once the bloom is well under way
    const raining = open > 0.6;
    for (const fl of fallers) {
      fl.mesh.visible = raining;
      if (!raining) continue;
      const life = 3.6;
      const p = ((((elapsed - fl.delay) % life) + life) % life) / life;
      const y = 2.4 - p * 3.95;
      fl.mesh.position.set(
        fl.x0 + Math.sin(p * fl.freq * Math.PI * 2 + fl.phase) * fl.amp,
        y,
        fl.z0 + Math.cos(p * fl.freq * 3 + fl.phase) * fl.amp * 0.5
      );
      fl.mesh.rotation.set(p * 6 * fl.spin, fl.phase + p * 4, p * 5);
    }
  };

  // settle into the closed pose straight away
  update(0, 0);

  return { group, parts, update };
}

let cached: BouquetHandle | null = null;

/** Build once per session — the scene is a singleton. */
export function getBouquet(): BouquetHandle {
  if (!cached) cached = buildBouquet();
  return cached;
}
