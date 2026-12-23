import * as THREE from "three";
import {
  getFlowerParts,
  INNER_AZIMUTHS,
  OUTER_AZIMUTHS,
  PALETTES,
  type FlowerKind,
  type FlowerVariant,
} from "./variants";

/* =========================================================
   A single tulip head, assembled from real petal meshes.
   Each of the 6 petals is its own mesh; the outer and inner
   rings sit 60° apart and tilt outwards as the flower opens.
   ========================================================= */

const petalMaterials = new Map<FlowerKind, THREE.MeshPhysicalMaterial>();

/** Soft, slightly glossy petal surface — pastel, not plastic. */
export function getPetalMaterial(kind: FlowerKind): THREE.MeshPhysicalMaterial {
  const hit = petalMaterials.get(kind);
  if (hit) return hit;
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.5,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.5,
    sheen: 0.55,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color("#FFF2F4"),
    envMapIntensity: 0.85,
    side: THREE.DoubleSide,
  });
  petalMaterials.set(kind, mat);
  return mat;
}

export interface FlowerHeadOptions {
  kind: FlowerKind;
  variant: FlowerVariant;
  /** 0 = closed, 1 = fully open */
  open?: number;
}

export function buildFlowerHead({
  kind,
  variant,
  open = 1,
}: FlowerHeadOptions): THREE.Group {
  const parts = getFlowerParts(kind, variant);
  const spread = parts.spreadClosed + (parts.spreadOpen - parts.spreadClosed) * open;
  const mat = getPetalMaterial(kind);
  const head = new THREE.Group();
  const tilts: { node: THREE.Group; scale: number }[] = [];

  const addRing = (geo: THREE.BufferGeometry, azimuths: number[], tiltScale: number) => {
    for (const az of azimuths) {
      const yaw = new THREE.Group();
      yaw.rotation.y = az;
      const tilt = new THREE.Group();
      tilt.rotation.x = spread * tiltScale;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      tilt.add(mesh);
      yaw.add(tilt);
      head.add(yaw);
      tilts.push({ node: tilt, scale: tiltScale });
    }
  };

  // outer ring flares widest, inner ring stays a little more upright
  addRing(parts.outer, OUTER_AZIMUTHS, 1);
  addRing(parts.inner, INNER_AZIMUTHS, 0.82);

  // soft dark heart so an opened cup reads with depth
  const pal = PALETTES[kind];
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 20, 16),
    new THREE.MeshStandardMaterial({ color: pal.core, roughness: 0.72, metalness: 0 })
  );
  core.position.y = 0.2;
  core.scale.set(1, 1.25, 1);
  head.add(core);

  // small green receptacle rounding the flower base onto the stem
  const receptacle = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 22, 16),
    new THREE.MeshStandardMaterial({ color: "#91A982", roughness: 0.78, metalness: 0 })
  );
  receptacle.position.y = 0.03;
  receptacle.scale.set(1, 0.95, 1);
  head.add(receptacle);

  head.userData.tilts = tilts;
  head.userData.spreadOpen = parts.spreadOpen;
  head.userData.spreadClosed = parts.spreadClosed;

  return head;
}

interface HeadAnimData {
  tilts?: { node: THREE.Group; scale: number }[];
  spreadOpen?: number;
  spreadClosed?: number;
}

/** Re-open an already-built flower head without rebuilding its geometry. */
export function setHeadOpen(head: THREE.Group, open: number): void {
  const d = head.userData as HeadAnimData;
  if (!d.tilts) return;
  const so = d.spreadOpen ?? 0;
  const sc = d.spreadClosed ?? 0;
  const spread = sc + (so - sc) * open;
  for (const t of d.tilts) t.node.rotation.x = spread * t.scale;
}
