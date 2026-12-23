import { motion, type MotionStyle } from "framer-motion";
import type { CSSProperties } from "react";
import { media } from "../data/content";

/* =========================================================
   Tulip bouquet
   ---------------------------------------------------------
   The bouquet itself is the professionally rendered artwork
   (a pastel tulip bouquet wrapped by a florist) rather than a
   hand-built SVG — it reads instantly as real tulips, real
   tissue paper and real satin ribbon. Only a soft edge mask is
   applied so the studio backdrop melts into the ivory page.
   ========================================================= */

/* svg helpers used by the gift box */
const FILLBOX: MotionStyle = { transformBox: "fill-box", transformOrigin: "50% 100%" };
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/* fade the bouquet artwork's rectangular backdrop into the page */
const BOUQUET_EDGE_FADE =
  "radial-gradient(ellipse 60% 62% at 50% 46%, #000 76%, rgba(0,0,0,0) 100%)";

export function BouquetSvg({
  bloom,
  className = "",
  style,
}: {
  bloom: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div className={`relative ${className}`} style={style}>
      {/* the bouquet sways very gently, as if a breeze drifted across it */}
      <motion.img
        src={media("tulip/bouquet-open.png")}
        alt="Bó tulip hồng và trắng gói trong giấy và thắt nơ"
        draggable={false}
        className="block w-full select-none"
        style={{ WebkitMaskImage: BOUQUET_EDGE_FADE, maskImage: BOUQUET_EDGE_FADE }}
        initial={false}
        animate={bloom ? { rotate: [-0.7, 0.7] } : { rotate: 0 }}
        transition={
          bloom
            ? { duration: 8, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }
            : { duration: 0.4, ease: EASE }
        }
      />
    </div>
  );
}

export function TagSvg({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 120 86" className={className} style={style} aria-hidden>
      <path d="M60 4C58 -4 38 -6 24 0" fill="none" stroke="rgba(129,63,76,0.35)" strokeWidth={1.6} />
      <g transform="rotate(-8 60 46)">
        <rect x={16} y={10} width={92} height={66} rx={12} fill="#FFF8F3" stroke="rgba(129,63,76,0.28)" strokeWidth={1.5} />
        <circle cx={60} cy={22} r={4.5} fill="none" stroke="rgba(129,63,76,0.4)" strokeWidth={1.5} />
        <text x={62} y={58} textAnchor="middle" fontFamily="Caveat, cursive" fontSize={30} fill="#813F4C">
          For you ♡
        </text>
      </g>
    </svg>
  );
}

/* =========================================================
   Gift box that opens to reveal the bouquet
   ========================================================= */
export function GiftBoxSvg({
  open = false,
  className = "",
  style,
}: {
  open?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const sparkles = [
    { x: 168, y: 300, s: 1 },
    { x: 472, y: 322, s: 0.85 },
    { x: 454, y: 566, s: 0.8 },
    { x: 150, y: 544, s: 0.9 },
  ];

  return (
    <svg viewBox="0 0 620 800" className={className} style={style} role="img" aria-label="Hộp quà">
      <defs>
        <linearGradient id="giftBox" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FBE7EA" />
          <stop offset="0.55" stopColor="#F0C4CA" />
          <stop offset="1" stopColor="#D992A1" />
        </linearGradient>
        <linearGradient id="giftLid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF3F4" />
          <stop offset="1" stopColor="#EFB6BE" />
        </linearGradient>
        <linearGradient id="giftSatin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FBC3CC" />
          <stop offset="0.5" stopColor="#EC9AA8" />
          <stop offset="1" stopColor="#CE7A88" />
        </linearGradient>
        <linearGradient id="giftSatinDark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#DE93A0" />
          <stop offset="1" stopColor="#B86A79" />
        </linearGradient>
        <radialGradient id="giftGlow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#EBA7AA" stopOpacity="0.5" />
          <stop offset="1" stopColor="#FFF8F3" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx={310} cy={410} rx={252} ry={266} fill="url(#giftGlow)" />

      {/* box body */}
      <motion.g
        style={FILLBOX}
        animate={open ? { scale: 0.97, opacity: 0.92 } : { scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        <ellipse cx={310} cy={648} rx={176} ry={16} fill="#813F4C" opacity={0.13} />
        <rect
          x={182}
          y={430}
          width={256}
          height={210}
          rx={12}
          fill="url(#giftBox)"
          stroke="rgba(129,63,76,0.18)"
          strokeWidth={1.4}
        />
        <path
          d="M182 442v186a12 12 0 0 0 12 12h16V430h-16a12 12 0 0 0-12 12z"
          fill="#813F4C"
          opacity={0.08}
        />
        <rect x={300} y={430} width={20} height={210} fill="url(#giftSatin)" />
        <rect x={300} y={430} width={6} height={210} fill="#FFFFFF" opacity={0.25} />
        <rect x={170} y={424} width={280} height={12} rx={6} fill="#813F4C" opacity={0.12} />
      </motion.g>

      {/* lid — lifts away when opened */}
      <motion.g
        style={FILLBOX}
        animate={open ? { y: -128, rotate: -8, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
        transition={{ duration: 0.62, ease: EASE }}
      >
        <rect
          x={158}
          y={362}
          width={304}
          height={66}
          rx={12}
          fill="url(#giftLid)"
          stroke="rgba(129,63,76,0.18)"
          strokeWidth={1.4}
        />
        <rect x={158} y={362} width={304} height={18} rx={12} fill="#FFFFFF" opacity={0.35} />
        <rect x={300} y={362} width={20} height={66} fill="url(#giftSatin)" />
        <rect x={300} y={362} width={6} height={66} fill="#FFFFFF" opacity={0.28} />

        {/* bow */}
        <ellipse cx={268} cy={366} rx={48} ry={30} fill="url(#giftSatin)" transform="rotate(-20 310 380)" />
        <ellipse cx={352} cy={366} rx={48} ry={30} fill="url(#giftSatin)" transform="rotate(20 310 380)" />
        <ellipse cx={276} cy={368} rx={21} ry={12} fill="url(#giftSatinDark)" opacity={0.5} transform="rotate(-20 310 380)" />
        <ellipse cx={344} cy={368} rx={21} ry={12} fill="url(#giftSatinDark)" opacity={0.5} transform="rotate(20 310 380)" />
        <path d="M300 386C288 424 280 448 272 476" stroke="url(#giftSatin)" strokeWidth={16} strokeLinecap="round" fill="none" />
        <path d="M320 386C332 422 340 446 348 472" stroke="url(#giftSatin)" strokeWidth={15} strokeLinecap="round" fill="none" />
        <circle cx={310} cy={380} r={16} fill="url(#giftSatinDark)" />

        {/* hanging tag */}
        <path d="M336 386C368 402 392 420 404 436" stroke="rgba(129,63,76,0.4)" strokeWidth={1.8} fill="none" />
        <g transform="translate(410 442) rotate(-10)">
          <rect x={-44} y={0} width={88} height={48} rx={8} fill="#FFF8F3" stroke="rgba(129,63,76,0.3)" strokeWidth={1.4} />
          <circle cx={0} cy={9} r={3.4} fill="none" stroke="rgba(129,63,76,0.45)" strokeWidth={1.4} />
          <text x={0} y={34} textAnchor="middle" fontFamily="Caveat, cursive" fontSize={24} fill="#813F4C">
            For you ♡
          </text>
        </g>
      </motion.g>

      {/* sparkles */}
      {sparkles.map((sp, i) => (
        <path
          key={i}
          transform={`translate(${sp.x} ${sp.y}) scale(${sp.s})`}
          d="M0 -14C1.5 -5 5 -1.5 14 0C5 1.5 1.5 5 0 14C-1.5 5 -5 1.5 -14 0C-5 -1.5 -1.5 -5 0 -14Z"
          fill="#E9B9C1"
          opacity={0.85}
        />
      ))}
    </svg>
  );
}
