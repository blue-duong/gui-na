import type { CSSProperties, ReactNode } from "react";
import { Heart } from "./decor";

/* =========================================================
   Small deterministic PRNG so hand-made edges are stable
   across renders (same seed → same torn edge).
   ========================================================= */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* =========================================================
   TornEdge — a deckle (hand-torn) paper edge
   ========================================================= */
export function TornEdge({
  color = "#FFF8F3",
  flip = false,
  height = 16,
  seed = 1,
  style,
}: {
  color?: string;
  flip?: boolean;
  height?: number;
  seed?: number;
  style?: CSSProperties;
}) {
  const rand = mulberry32(seed);
  const N = 42;
  const pts = Array.from({ length: N + 1 }, (_, i) => {
    const x = (i / N) * 100;
    const y = 7 + rand() * 34;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const d = `M0,100 L${pts.join(" L")} L100,100 Z`;

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden
      style={{
        display: "block",
        width: "100%",
        height,
        transform: flip ? "scaleY(-1)" : undefined,
        ...style,
      }}
    >
      <path d={d} fill={color} />
    </svg>
  );
}

/* =========================================================
   Tape — a small strip of washi tape
   ========================================================= */
export function Tape({
  rotate = 0,
  width = 110,
  height = 28,
  rose = false,
  style,
}: {
  rotate?: number;
  width?: number;
  height?: number;
  rose?: boolean;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute"
      style={{
        width,
        height,
        transform: `rotate(${rotate}deg)`,
        backgroundImage: rose
          ? "repeating-linear-gradient(90deg, rgba(255,255,255,0.16) 0 5px, rgba(255,255,255,0) 5px 10px), linear-gradient(180deg, rgba(217,146,161,0.55), rgba(217,146,161,0.36))"
          : "repeating-linear-gradient(90deg, rgba(255,255,255,0.4) 0 5px, rgba(255,255,255,0) 5px 10px), linear-gradient(180deg, rgba(255,252,245,0.8), rgba(245,221,224,0.55))",
        boxShadow: "0 1px 2px rgba(129,63,76,0.14)",
        ...style,
      }}
    />
  );
}

/* =========================================================
   Sheet — a page of the diary
   ========================================================= */
export function Sheet({
  index = 0,
  children,
}: {
  index?: number;
  children: ReactNode;
}) {
  return (
    <section className="paper relative mx-auto w-full max-w-[1180px] overflow-hidden rounded-[8px] px-6 py-10 shadow-card ring-1 ring-inset ring-white/50 sm:px-12 sm:py-14">
      <span
        aria-hidden
        className="binding absolute inset-y-8 left-3 hidden w-px sm:block"
      />
      <div aria-hidden className="paper-lines absolute inset-0 rounded-[8px]" />

      <div className="relative">{children}</div>

      <span className="display absolute bottom-4 right-6 text-[0.6rem] uppercase tracking-[0.3em] text-burgundy/35">
        {String(index + 1).padStart(2, "0")}
      </span>
    </section>
  );
}

/* =========================================================
   Stamp — little inked label
   ========================================================= */
export function Stamp({
  rotate = 0,
  children,
}: {
  rotate?: number;
  children: ReactNode;
}) {
  return (
    <span
      className="display inline-block rounded-[3px] border border-dashed border-burgundy/35 px-3.5 py-1.5 text-[0.6rem] uppercase tracking-[0.3em] text-burgundy/70"
      style={{ transform: `rotate(${rotate}deg)`, background: "rgba(255,248,243,0.75)" }}
    >
      {children}
    </span>
  );
}

/* =========================================================
   Divider — dotted rule with a tiny heart
   ========================================================= */
export function Divider({ label }: { label?: string }) {
  return (
    <div className="my-10 flex items-center gap-4">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent via-burgundy/25 to-burgundy/25" />
      {label ? (
        <span className="hand whitespace-nowrap text-lg text-burgundy/55">{label}</span>
      ) : (
        <Heart size={15} style={{ color: "rgba(129,63,76,0.45)" }} />
      )}
      <span className="h-px flex-1 bg-gradient-to-l from-transparent via-burgundy/25 to-burgundy/25" />
    </div>
  );
}
