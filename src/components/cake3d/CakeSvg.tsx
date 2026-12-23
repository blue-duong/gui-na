import type { CSSProperties } from "react";

/* =========================================================
   CakeSvg — the lightweight stand-in shown while the WebGL
   scene loads, or on devices without WebGL. It mirrors the
   real model's silhouette (two tiers, frosting drips, piped
   beads, five candles) so the swap-in never feels jarring.
   It is never the intended experience — only a graceful
   fallback for the procedural 3D cake.
   ========================================================= */

/** A frosting hem: a scalloped edge that reads as soft drips. */
function dripPath(x0: number, x1: number, yTop: number, yBase: number, bumps: number): string {
  const step = (x1 - x0) / bumps;
  let d = `M${x0},${yTop} L${x0},${yBase} `;
  for (let i = 0; i < bumps; i++) {
    const sx = x0 + i * step;
    const depth = yBase + 9 + (i % 3) * 5;
    d += `Q${sx + step / 2},${depth} ${sx + step},${yBase} `;
  }
  return `${d}L${x1},${yTop} Z`;
}

const CANDLE_X = [110, 140, 170, 200, 230];
const CANDLE_TOP = 84;
const CANDLE_BASE = 120;

export function CakeSvg({
  className = "",
  style,
  lit = true,
}: {
  className?: string;
  style?: CSSProperties;
  lit?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 340 320"
      className={className}
      style={style}
      role="img"
      aria-label="Bánh kem sinh nhật hai tầng với nến"
    >
      <defs>
        <linearGradient id="ckIvor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFBF6" />
          <stop offset="1" stopColor="#FBE3E4" />
        </linearGradient>
        <linearGradient id="ckPink" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FBE7EA" />
          <stop offset="1" stopColor="#F0C4CC" />
        </linearGradient>
        <linearGradient id="ckCream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFDF9" />
          <stop offset="1" stopColor="#F8DCE0" />
        </linearGradient>
        <radialGradient id="ckGlow" cx="50%" cy="60%" r="60%">
          <stop offset="0" stopColor="#FFE9AE" stopOpacity="0.85" />
          <stop offset="1" stopColor="#FFE9AE" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* board + soft contact shadow */}
      <ellipse cx="170" cy="290" rx="146" ry="15" fill="rgba(129,63,76,0.1)" />
      <rect x="30" y="272" width="280" height="18" rx="9" fill="#FFFFFF" />

      {/* lower tier */}
      <path
        d="M44,182 L296,182 L296,270 Q296,284 282,284 L58,284 Q44,284 44,270 Z"
        fill="url(#ckPink)"
      />
      {/* lower frosting cap with drips + piped beads */}
      <path d={dripPath(46, 294, 166, 194, 9)} fill="url(#ckCream)" />
      {Array.from({ length: 13 }, (_, i) => (
        <circle key={`b${i}`} cx={54 + i * 19.5} cy={192} r={3.4} fill="#FFFDFA" opacity="0.95" />
      ))}

      {/* upper tier */}
      <path
        d="M90,116 L250,116 L250,190 Q250,202 238,202 L102,202 Q90,202 90,190 Z"
        fill="url(#ckIvor)"
      />
      <path d={dripPath(92, 248, 100, 128, 7)} fill="url(#ckCream)" />
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={`t${i}`} cx={104 + i * 16.5} cy={126} r={3} fill="#FFFDFA" opacity="0.95" />
      ))}

      {/* "24" tag on the upper tier */}
      <g transform="rotate(-4 170 168)">
        <rect x="146" y="152" width="48" height="30" rx="7" fill="#FFF6F2" stroke="rgba(129,63,76,0.25)" />
        <text x="170" y="174" textAnchor="middle" fontFamily="Playfair Display, serif" fontSize="20" fill="#B7757F">
          24
        </text>
      </g>

      {/* strawberries + pearls */}
      <g>
        {[
          [78, 150],
          [258, 152],
          [176, 146],
        ].map(([cx, cy], i) => (
          <g key={`s${i}`}>
            <path d={`M${cx},${cy + 20} C${cx - 12},${cy + 6} ${cx - 10},${cy - 12} ${cx},${cy - 14} C${cx + 10},${cy - 12} ${cx + 12},${cy + 6} ${cx},${cy + 20} Z`} fill="#D8455D" />
            <circle cx={cx - 3} cy={cy + 2} r="1.1" fill="#FFE3C6" />
            <circle cx={cx + 3} cy={cy - 2} r="1.1" fill="#FFE3C6" />
            <circle cx={cx} cy={cy + 8} r="1.1" fill="#FFE3C6" />
          </g>
        ))}
        {[
          [104, 156],
          [232, 158],
          [140, 150],
          [200, 150],
        ].map(([cx, cy], i) => (
          <circle key={`p${i}`} cx={cx} cy={cy} r={i % 2 ? 3.6 : 2.6} fill="#FFF8F0" />
        ))}
      </g>

      {/* candles */}
      {CANDLE_X.map((x, i) => {
        const pink = i % 2 === 1;
        return (
          <g key={`c${i}`}>
            <rect
              x={x - 4.5}
              y={CANDLE_TOP}
              width="9"
              height={CANDLE_BASE - CANDLE_TOP}
              rx="3"
              fill={pink ? "#F6D3DA" : "#FFF7EF"}
              stroke={pink ? "#F0BCC6" : "#F2DCCB"}
              strokeWidth="1"
            />
            <path
              d={`M${x - 4.5},${CANDLE_TOP} L${x + 4.5},${CANDLE_BASE - 8}`}
              stroke={pink ? "#FFFFFF" : "#F4C6D0"}
              strokeWidth="2.4"
              opacity="0.6"
            />
            <rect x={x - 1} y={CANDLE_TOP - 7} width="2" height="8" rx="1" fill="#6B4A3A" />
            {lit && (
              <>
                <circle cx={x} cy={CANDLE_TOP - 16} r="20" fill="url(#ckGlow)" />
                <path
                  d={`M${x},${CANDLE_TOP - 28} C${x + 7},${CANDLE_TOP - 18} ${x + 5},${CANDLE_TOP - 6} ${x},${CANDLE_TOP - 6} C${x - 5},${CANDLE_TOP - 6} ${x - 7},${CANDLE_TOP - 18} ${x},${CANDLE_TOP - 28} Z`}
                  fill="#F5A34A"
                />
                <path
                  d={`M${x},${CANDLE_TOP - 22} C${x + 4},${CANDLE_TOP - 16} ${x + 3},${CANDLE_TOP - 7} ${x},${CANDLE_TOP - 7} C${x - 3},${CANDLE_TOP - 7} ${x - 4},${CANDLE_TOP - 16} ${x},${CANDLE_TOP - 22} Z`}
                  fill="#FFD98C"
                />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
