import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import * as THREE from "three";
import { getCake } from "./cake";
import { getCandles } from "./candles";
import { PuffSystem } from "./particles";
import { clamp01, easeOut } from "./geometry";
import { CakeSvg } from "./CakeSvg";

/* =========================================================
   The procedural birthday cake, presented as a real 3D object.

   React Three Fiber renders the meshes built in ./cake.ts and
   the candles from ./candles.ts. The canvas is transparent so
   the diary paper shows through; the cake scales up on entry,
   the camera settles into a 3/4 view, and once the candles are
   out the camera eases a little closer as sparkles drift up.
   ========================================================= */

const LOOK_AT = new THREE.Vector3(0, 0.86, 0);
/* the model arrives from further out and a touch higher… */
const CAM_INTRO = new THREE.Vector3(4.35, 3.8, 5.75);
/* …then rests on the hero 3/4 angle */
const CAM_BASE = new THREE.Vector3(3.5, 2.85, 4.62);
/* after the wish is made, we step a touch nearer */
const CAM_NEAR = new THREE.Vector3(3.02, 2.52, 4.0);

function detectWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (document.createElement("canvas").getContext("webgl2")) return true;
    return !!document.createElement("canvas").getContext("webgl");
  } catch {
    return false;
  }
}

/* a soft studio gradient used only for gentle reflections on the cream */
function makeEnvTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.42, "#fff4f5");
  grad.addColorStop(0.68, "#f8e3e4");
  grad.addColorStop(1, "#efd6d0");
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function SoftEnvironment() {
  const { scene } = useThree();
  useEffect(() => {
    const tex = makeEnvTexture();
    scene.environment = tex;
    return () => {
      scene.environment = null;
      tex.dispose();
    };
  }, [scene]);
  return null;
}

function CakeStage({ lit, celebrate }: { lit: boolean; celebrate: boolean }) {
  const cake = useMemo(() => getCake(), []);
  const candles = useMemo(() => getCandles(), []);
  const sparkPink = useMemo(
    () =>
      new PuffSystem({
        count: 26,
        spawnR: 1.85,
        spawnY: 0.2,
        rise: 0.5,
        drift: 0.22,
        lifeMin: 2.4,
        lifeMax: 3.8,
        sizeStart: 0.045,
        sizeEnd: 0.19,
        color: "#F6C2CE",
        opacity: 0.8,
      }),
    []
  );
  const sparkWhite = useMemo(
    () =>
      new PuffSystem({
        count: 20,
        spawnR: 1.5,
        spawnY: 0.95,
        rise: 0.42,
        drift: 0.2,
        lifeMin: 2.2,
        lifeMax: 3.6,
        sizeStart: 0.035,
        sizeEnd: 0.15,
        color: "#FFF7F2",
        opacity: 0.75,
      }),
    []
  );

  const pivot = useRef<THREE.Group>(null);
  const startRef = useRef<number | null>(null);
  const celebRef = useRef(0);
  const { camera } = useThree();
  const reduced = useMemo(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  // the spark fields are rebuilt per mount, so release them on unmount
  useEffect(
    () => () => {
      for (const s of [sparkPink, sparkWhite]) {
        s.points.geometry.dispose();
        (s.points.material as THREE.Material).dispose();
      }
    },
    [sparkPink, sparkWhite]
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    if (startRef.current === null) startRef.current = t;
    const raw = reduced ? 1 : clamp01((t - (startRef.current ?? t)) / 1.7);
    const e = easeOut(raw);

    // entrance: grow up to size, with a gentle introduce-turn that settles
    const g = pivot.current;
    if (g) {
      g.scale.setScalar(0.5 + 0.5 * e);
      g.rotation.y = (1 - e) * -0.55;
    }

    // celebration ramps in once the candles are out
    celebRef.current += ((celebrate ? 1 : 0) - celebRef.current) * (1 - Math.exp(-dt * 1.6));
    const cs = celebRef.current;

    // candles: flames flicker, then tilt/shrink/smoke when blown
    candles.update(t, dt, lit, e);

    // idle life — only a whisper, never a spin
    for (const o of cake.parts.sway) {
      o.rotation.z = reduced ? 0 : Math.sin(t * 1.15) * 0.035;
      o.rotation.x = reduced ? 0 : Math.sin(t * 0.9 + 1.3) * 0.018;
    }

    sparkPink.update(dt, celebrate, cs * 0.85);
    sparkWhite.update(dt, celebrate, cs * 0.7);

    // camera dollies in from the intro pose, then eases nearer on the wish
    const target = CAM_INTRO.clone().lerp(CAM_BASE, e);
    if (cs > 0) target.lerp(CAM_NEAR, cs);
    camera.position.lerp(target, 1 - Math.exp(-delta * 2.4));
    camera.lookAt(LOOK_AT);
  });

  return (
    <>
      <group ref={pivot}>
        {/* singletons — never let R3F dispose their geometry */}
        <primitive object={cake.group} dispose={null} />
        <primitive object={candles.group} dispose={null} />
      </group>
      <primitive object={sparkPink.points} dispose={null} />
      <primitive object={sparkWhite.points} dispose={null} />
    </>
  );
}

class GLBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export interface Cake3DProps {
  /** candles burning */
  lit: boolean;
  /** the wish has been made — sparkles + a closer camera */
  celebrate: boolean;
  className?: string;
  style?: CSSProperties;
}

export default function Cake3D({ lit, celebrate, className = "", style }: Cake3DProps) {
  const [supported] = useState(() => detectWebGL());
  const [mobile] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches
  );

  const fallback = <CakeSvg lit={lit} className="mx-auto w-full max-w-[340px]" />;
  if (!supported) return fallback;

  return (
    <div className={`relative ${className}`} style={style}>
      <GLBoundary fallback={fallback}>
        <Canvas
          shadows
          dpr={mobile ? [1, 1.5] : [1, 2]}
          camera={{ position: [CAM_INTRO.x, CAM_INTRO.y, CAM_INTRO.z], fov: 32, near: 0.1, far: 60 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.NeutralToneMapping;
            gl.toneMappingExposure = 1.02;
            gl.setClearColor(new THREE.Color("#000000"), 0);
          }}
          style={{ display: "block", width: "100%", height: "100%" }}
        >
          <SoftEnvironment />
          <ambientLight intensity={0.55} />
          <hemisphereLight args={["#fffdfb", "#f3ded6", 0.85]} />
          <directionalLight
            color="#fff6ef"
            intensity={3}
            position={[-5, 8, 4.4]}
            castShadow
            shadow-mapSize={mobile ? [512, 512] : [1024, 1024]}
            shadow-bias={-0.0012}
            shadow-camera-near={1}
            shadow-camera-far={26}
            shadow-camera-left={-3.4}
            shadow-camera-right={3.4}
            shadow-camera-top={3.4}
            shadow-camera-bottom={-3.4}
          />
          <directionalLight color="#ffe8ec" intensity={0.95} position={[5.5, 2.4, 3.4]} />
          <directionalLight color="#ffffff" intensity={0.7} position={[0.5, 2.6, -6]} />

          <CakeStage lit={lit} celebrate={celebrate} />

          <ContactShadows
            position={[0, -0.078, 0]}
            scale={6.4}
            far={3.2}
            blur={2.4}
            opacity={0.26}
            color="#8a5a60"
            resolution={mobile ? 256 : 512}
          />
        </Canvas>
      </GLBoundary>
    </div>
  );
}
