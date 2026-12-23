import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import * as THREE from "three";
import { getBouquet } from "./bouquet";
import { BouquetSvg } from "../tulip";

/* =========================================================
   The procedural bouquet, presented as a real 3D object on
   the page. React Three Fiber renders the geometry built in
   ./bouquet.ts; the canvas is transparent so the scrapbook
   paper shows through behind it.
   ========================================================= */

/* camera poses — a light 3/4 view that dollies in a touch as it blooms */
const CAM_BASE = new THREE.Vector3(6.55, 3.7, 9.82);
const CAM_NEAR = new THREE.Vector3(6.3, 3.58, 9.44);
const LOOK_AT = new THREE.Vector3(0, 1.1, 0);

/* how far the viewer may spin the bouquet with a drag (radians) */
const SWAY_MAX = 0.5;

function detectWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (document.createElement("canvas").getContext("webgl2")) return true;
    return !!document.createElement("canvas").getContext("webgl");
  } catch {
    return false;
  }
}

/* a soft studio gradient used only for reflections on the petals */
function makeEnvTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.42, "#fff1f4");
  grad.addColorStop(0.68, "#f6e0e2");
  grad.addColorStop(1, "#e8cec6");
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

function BouquetModel({
  open,
  dragY,
  pointer,
}: {
  open: boolean;
  dragY: React.MutableRefObject<number>;
  pointer: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const handle = useMemo(() => getBouquet(), []);
  const pivot = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const openRef = useRef(0);
  const startRef = useRef<number | null>(null);
  const { camera } = useThree();
  const reduced = useMemo(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;

    // ease the global bloom 0→1; each flower staggers inside update()
    if (open) {
      if (startRef.current === null) startRef.current = t;
    } else {
      startRef.current = null;
    }
    const raw = startRef.current === null ? 0 : Math.min(1, (t - startRef.current) / 2.4);
    openRef.current = reduced ? (open ? 1 : 0) : 1 - Math.pow(1 - raw, 3);

    handle.update(t, openRef.current);

    // drag-to-turn, eased back toward the target angle
    const p = pivot.current;
    if (p) {
      p.rotation.y += (dragY.current - p.rotation.y) * (1 - Math.exp(-delta * 5));
    }

    // a whisper of parallax as the pointer drifts across the bouquet
    const g = tilt.current;
    if (g) {
      const targetX = reduced ? 0 : -pointer.current.y * 0.05;
      const targetZ = reduced ? 0 : pointer.current.x * 0.045;
      const k = 1 - Math.exp(-delta * 2.6);
      g.rotation.x += (targetX - g.rotation.x) * k;
      g.rotation.z += (targetZ - g.rotation.z) * k;
    }

    // drift the camera a touch closer as the flowers open
    const desired = CAM_BASE.clone().lerp(CAM_NEAR, openRef.current);
    camera.position.lerp(desired, 1 - Math.exp(-delta * 2.2));
    camera.lookAt(LOOK_AT);
  });

  return (
    <group ref={tilt}>
      <group ref={pivot}>
        {/* the bouquet is a cached singleton — never let R3F dispose its geometry */}
        <primitive object={handle.group} dispose={null} />
      </group>
    </group>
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

export interface Bouquet3DProps {
  open: boolean;
  className?: string;
  style?: CSSProperties;
}

export default function Bouquet3D({ open, className = "", style }: Bouquet3DProps) {
  const [supported] = useState(() => detectWebGL());
  const dragY = useRef(0);
  const dragging = useRef(false);
  const lastX = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });

  const fallback = <BouquetSvg bloom className={className} style={style} />;

  if (!supported) return fallback;

  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragging.current = true;
    lastX.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    // feed parallax from the pointer's position within the canvas
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width && rect.height) {
      pointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    }
    if (!dragging.current) return;
    const dx = e.clientX - lastX.current;
    lastX.current = e.clientX;
    dragY.current = THREE.MathUtils.clamp(dragY.current + dx * 0.0062, -SWAY_MAX, SWAY_MAX);
  };
  const onUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };
  const onLeave = () => {
    // gently return the parallax to rest when the pointer leaves
    pointer.current.x = 0;
    pointer.current.y = 0;
  };

  return (
    <div
      className={`relative cursor-grab active:cursor-grabbing ${className}`}
      style={{ touchAction: "pan-y", ...style }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={onLeave}
      onLostPointerCapture={() => {
        dragging.current = false;
      }}
    >
      <GLBoundary fallback={fallback}>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [CAM_BASE.x, CAM_BASE.y, CAM_BASE.z], fov: 34, near: 0.1, far: 120 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          onCreated={({ camera, gl }) => {
            camera.lookAt(LOOK_AT);
            gl.toneMapping = THREE.NeutralToneMapping;
            gl.toneMappingExposure = 1.0;
            gl.setClearColor(new THREE.Color("#000000"), 0);
          }}
          style={{ display: "block", width: "100%", height: "100%" }}
        >
          <SoftEnvironment />
          <ambientLight intensity={0.5} />
          <hemisphereLight args={["#fffdfb", "#f3ded6", 0.9]} />
          <directionalLight
            color="#fff6ef"
            intensity={3}
            position={[-5, 8, 4.4]}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0012}
            shadow-camera-near={1}
            shadow-camera-far={26}
            shadow-camera-left={-5}
            shadow-camera-right={5}
            shadow-camera-top={5}
            shadow-camera-bottom={-5}
          />
          <directionalLight color="#ffe8ec" intensity={1} position={[5.5, 2.4, 3.4]} />
          <directionalLight color="#ffffff" intensity={0.85} position={[0.5, 2.4, -6]} />
          <BouquetModel open={open} dragY={dragY} pointer={pointer} />
          <ContactShadows
            position={[0, -1.5, 0]}
            scale={7.5}
            far={4.2}
            blur={2.6}
            opacity={0.28}
            color="#8a5a60"
            resolution={512}
          />
        </Canvas>
      </GLBoundary>
    </div>
  );
}
