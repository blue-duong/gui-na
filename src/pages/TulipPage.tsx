import { AnimatePresence, motion } from "framer-motion";
import { Suspense, lazy, useState } from "react";
import { Sheet, Stamp, Tape, Divider } from "../components/ui";
import { Heart } from "../components/decor";
import { BouquetSvg, GiftBoxSvg } from "../components/tulip";

/* the 3D scene (three.js + R3F) is code-split so it only loads once the
   gift is opened — the PNG bouquet doubles as the loading/fallback art */
const Bouquet3D = lazy(() => import("../components/tulip3d/Bouquet3D"));

type Phase = "gift" | "opening" | "bloom";

function PetalRain() {
  return (
    <>
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2 + 0.4;
        const dist = 120 + (i % 6) * 34;
        const dx = Math.cos(a) * dist;
        const dy = Math.sin(a) * dist * 0.55 - 130;
        const size = 10 + (i % 5) * 5;
        const rot = i * 53;
        return (
          <motion.span
            key={i}
            className="petal"
            style={{
              left: "50%",
              marginLeft: -size / 2,
              bottom: "40%",
              width: size,
              height: size * 0.78,
            }}
            initial={{ opacity: 0, x: 0, y: 0, scale: 0.3, rotate: rot }}
            animate={{ opacity: [0, 1, 1, 0], x: dx, y: [0, dy, dy + 240], scale: 0.85, rotate: rot + 240 }}
            transition={{ duration: 2.8, delay: 0.15 + i * 0.05, ease: "easeOut" }}
          />
        );
      })}
    </>
  );
}

export default function TulipPage() {
  const [phase, setPhase] = useState<Phase>("gift");
  const bloom = phase === "bloom";

  const openGift = () => {
    if (phase !== "gift") return;
    setPhase("opening");
    window.setTimeout(() => setPhase("bloom"), 620);
  };

  return (
    <Sheet index={1}>
      {/* header */}
      <div className="flex items-center gap-4">
        <Stamp rotate={-3}>Bó tulip cho em</Stamp>
        <span className="h-px flex-1 bg-burgundy/20" />
        <span className="hand text-lg text-burgundy/50">22 · 12</span>
      </div>

      <div className="mt-8 grid items-center gap-12 md:grid-cols-[0.92fr_1.08fr]">
        {/* ---- words ---- */}
        <div className="relative order-2 md:order-1">
          <h2 className="display text-4xl italic leading-tight text-burgundy sm:text-[3rem]">
            Khui quà khui quà thôi em bé ơi
          </h2>

          <button
            type="button"
            onClick={openGift}
            disabled={phase !== "gift"}
            className="display mt-8 inline-flex items-center gap-3 rounded-full bg-burgundy px-7 py-3 text-[0.7rem] uppercase tracking-[0.28em] text-ivory shadow-card transition hover:-translate-y-0.5 hover:bg-burgundy/90 disabled:opacity-60"
          >
            <Heart size={14} />
            {phase === "gift" ? "Mở hộp quà" : bloom ? "Đã mở rồi ♡" : "Đang mở…"}
          </button>

          <AnimatePresence>
            {bloom && (
              <motion.div
                initial={{ opacity: 0, y: 18, rotate: -3 }}
                animate={{ opacity: 1, y: 0, rotate: -1 }}
                transition={{ delay: 0.5, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="relative mt-9 max-w-md rounded-[3px] bg-white/80 p-5 pb-6 shadow-card"
              >
                <Tape rotate={-6} width={92} height={24} style={{ top: -13, left: 20 }} />
                <p className="hand text-[1.5rem] leading-relaxed text-burgundy/90">
                  Cái đồ không cho mua hoa. Nay làm hoa 3d henn. Chúc em bé xinh đẹp của anh sinh nhật dui duiiii
                </p>
                <Heart size={16} style={{ position: "absolute", right: 16, bottom: 12 }} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ---- stage: gift box → bouquet ---- */}
        <div className="relative order-1 mx-auto w-full max-w-[560px] md:order-2">
          {/* warm glow that brightens as it blooms */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10"
            animate={{ opacity: bloom ? 1 : 0.55, scale: bloom ? 1.06 : 0.98 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            style={{
              background:
                "radial-gradient(ellipse 62% 58% at 50% 44%, rgba(235,167,170,0.5), rgba(245,221,224,0.22) 55%, rgba(255,248,243,0) 78%)",
            }}
          />

          {/* invite-to-tap pulse */}
          {phase === "gift" && (
            <motion.span
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-[42%] h-64 w-64 -translate-x-1/2 rounded-full ring-1 ring-rose/40"
              animate={{ scale: [0.85, 1.12, 0.85], opacity: [0.45, 0, 0.45] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
            />
          )}

          <AnimatePresence mode="wait">
            {phase !== "bloom" ? (
              <motion.button
                key="gift"
                type="button"
                onClick={openGift}
                disabled={phase === "opening"}
                aria-label="Mở hộp quà"
                className={`relative block w-full transition-transform duration-500 ${
                  phase === "gift" ? "cursor-pointer hover:scale-[1.02]" : "cursor-default"
                }`}
                exit={{ opacity: 0, scale: 0.96, y: -16 }}
                transition={{ duration: 0.45, ease: [0.4, 0, 1, 1] }}
              >
                <GiftBoxSvg
                  open={phase === "opening"}
                  className="w-full"
                  style={{ filter: "drop-shadow(0 26px 30px rgba(129,63,76,0.18))" }}
                />
              </motion.button>
            ) : (
              <motion.div
                key="bouquet"
                initial={{ opacity: 0, scale: 0.9, y: 26 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              >
                <Suspense fallback={<BouquetSvg bloom className="w-full" />}>
                  <Bouquet3D open className="w-full aspect-[3/4]" />
                </Suspense>
              </motion.div>
            )}
          </AnimatePresence>

          {/* petals flying out on bloom */}
          <div className="pointer-events-none absolute inset-0 overflow-visible">
            <AnimatePresence>{bloom && <PetalRain />}</AnimatePresence>
          </div>

          <p className="hand mt-2 text-center text-[1.35rem] text-burgundy/70">
            {phase === "gift"
              ? "chạm để mở hộp quà"
              : bloom
                ? "for you ♡ — nở rồi nhé"
                : "mở ra nhé…"}
          </p>
        </div>
      </div>

      <Divider label="còn một điều nữa…" />
    </Sheet>
  );
}
