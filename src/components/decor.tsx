import { motion } from "framer-motion";
import { useMemo, type CSSProperties } from "react";

/* =========================================================
   PaperTexture — grain + vignette over the whole page
   ========================================================= */
export function PaperTexture() {
  return (
    <>
      <div aria-hidden className="vignette pointer-events-none fixed inset-0 z-0" />
      <div aria-hidden className="grain pointer-events-none fixed inset-0 z-0 opacity-[0.28]" />
    </>
  );
}

/* =========================================================
   Petals — soft petals drifting down
   ========================================================= */
export function Petals({ count = 12, className = "" }: { count?: number; className?: string }) {
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const left = (i * 97) % 100;
        const size = 8 + ((i * 13) % 5) * 4;
        const duration = 13 + (i % 6) * 2.5;
        const delay = -(i * 1.1);
        const drift = (i % 2 ? 1 : -1) * (18 + (i % 5) * 12);
        const rot = (i * 47) % 360;
        return { left, size, duration, delay, drift, rot };
      }),
    [count]
  );

  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {items.map((p, i) => (
        <motion.span
          key={i}
          className="petal"
          style={{ left: `${p.left}%`, top: "-8%", width: p.size, height: p.size * 0.82 }}
          initial={{ y: "-12vh", x: 0, rotate: p.rot, opacity: 0 }}
          animate={{
            y: ["-12vh", "114vh"],
            x: [0, p.drift, 0],
            rotate: p.rot + 320,
            opacity: [0, 0.9, 0.9, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      ))}
    </div>
  );
}

/* =========================================================
   Heart — tiny hand-drawn heart (inherits currentColor)
   ========================================================= */
export function Heart({ size = 16, style }: { size?: number; style?: CSSProperties }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden
      style={{ flexShrink: 0, ...style }}
    >
      <path d="M12 21C7 17 2 13.4 2 8.6 2 5.6 4.3 3.5 7 3.5c1.9 0 3.6 1 4.6 2.6C12.6 4.5 14.3 3.5 16.2 3.5 18.9 3.5 21.2 5.6 21.2 8.6 21.2 13.4 17 17 12 21Z" />
    </svg>
  );
}

/* =========================================================
   Feathered — blend a (non-transparent) PNG into the paper
   with a soft radial mask.
   ========================================================= */
export function Feathered({
  src,
  alt = "",
  feather = 60,
  className = "",
  style,
}: {
  src: string;
  alt?: string;
  feather?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const inner = Math.max(0, Math.min(96, 100 - feather));
  const mask = `radial-gradient(ellipse 100% 100% at 50% 50%, #000 ${inner}%, rgba(0,0,0,0) 100%)`;

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      className={className}
      style={{ WebkitMaskImage: mask, maskImage: mask, ...style }}
    />
  );
}
