import * as THREE from "three";
import { makeLeafGeometry, makeStemGeometry } from "./geometry";

/* =========================================================
   Stems and leaves — real tubes / curved blades, not sticks
   or flat triangles. Colours pulled straight from the brief:
   sage #91A982 and olive #647D55.
   ========================================================= */

export const STEM_COLOR = new THREE.Color("#7E9A6C");
export const LEAF_BASE = new THREE.Color("#64805A");
export const LEAF_TIP = new THREE.Color("#A6BC90");

let stemMaterial: THREE.MeshStandardMaterial | null = null;
function getStemMaterial(): THREE.MeshStandardMaterial {
  if (!stemMaterial) {
    stemMaterial = new THREE.MeshStandardMaterial({
      color: STEM_COLOR,
      roughness: 0.72,
      metalness: 0,
      envMapIntensity: 0.55,
    });
  }
  return stemMaterial;
}

let leafMaterial: THREE.MeshPhysicalMaterial | null = null;
function getLeafMaterial(): THREE.MeshPhysicalMaterial {
  if (!leafMaterial) {
    leafMaterial = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.74,
      metalness: 0,
      clearcoat: 0.08,
      clearcoatRoughness: 0.9,
      sheen: 0.25,
      sheenColor: new THREE.Color("#BCCEA6"),
      side: THREE.DoubleSide,
      envMapIntensity: 0.6,
    });
  }
  return leafMaterial;
}

/**
 * A slender stem built along a hand-authored path so it can bow, lean and
 * converge with its siblings at the neck of the bouquet.
 */
export function buildStemPath(
  points: THREE.Vector3[],
  radius = 0.036,
  segments = 26
): THREE.Mesh {
  const geo = makeStemGeometry(points, radius, segments, 7);
  const mesh = new THREE.Mesh(geo, getStemMaterial());
  mesh.castShadow = true;
  return mesh;
}

export interface LeafOptions {
  length: number;
  width: number;
  /** how far the blade arches away from its own base */
  arch: number;
  /** midrib fold strength */
  fold: number;
  /** point on the stem the leaf springs from */
  position: THREE.Vector3;
  /** which way the blade points, around the stem */
  yaw: number;
  /** how far it leans out from the stem (radians) */
  lean: number;
  /** roll of the blade about its own length */
  twist?: number;
}

/**
 * A tulip leaf: sheathes the stem, then arch up and outwards in a smooth
 * lanceolate blade with a fold along the midrib.
 */
export function buildLeaf({
  length,
  width,
  arch,
  fold,
  position,
  yaw,
  lean,
  twist = 0,
}: LeafOptions): THREE.Group {
  const geo = makeLeafGeometry(length, width, arch, fold, 0.018, LEAF_BASE, LEAF_TIP);
  const mesh = new THREE.Mesh(geo, getLeafMaterial());
  mesh.castShadow = true;

  const blade = new THREE.Group();
  blade.add(mesh);

  const root = new THREE.Group();
  root.position.copy(position);
  root.rotation.order = "YZX";
  root.rotation.y = yaw;
  root.rotation.z = lean;
  root.rotation.x = twist;
  root.add(blade);

  // keep a handle so the animation pass can rock the blade
  root.userData.blade = blade;
  return root;
}
