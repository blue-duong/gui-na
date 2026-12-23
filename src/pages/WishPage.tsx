import { AnimatePresence, motion } from "framer-motion";
import { Suspense, lazy, useState } from "react";
import { Sheet, Stamp, Divider } from "../components/ui";
import { Heart, Petals } from "../components/decor";
import { WISH } from "../data/content";
import { CakeSvg } from "../components/cake3d/CakeSvg";

/* the 3D scene is code-split so the three.js bundle only loads on this
   page; the drawn cake doubles as the loading / no-WebGL fallback */
const Cake3D = lazy(() => import("../components/cake3d/Cake3D"));

export default function WishPage() {
  const [lit, setLit] = useState(true);
  const blown = !lit;

  return (
    <Sheet index={7}>
      <Petals count={10} className="opacity-60" />

      <header className="mx-auto max-w-xl text-center">
        <Stamp rotate={2}>{WISH.label}</Stamp>
        <h2 className="display mt-6 text-4xl italic leading-tight text-burgundy sm:text-5xl">
          {WISH.title}
        </h2>
        <p className="hand mx-auto mt-4 max-w-md text-2xl leading-snug text-burgundy/75">
          {WISH.note}
        </p>
      </header>

      {/* the cake — the centrepiece of the page */}
      <div className="relative mx-auto mt-8 w-full max-w-[560px]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(ellipse 58% 52% at 50% 58%, rgba(235,167,170,0.42), rgba(245,221,224,0.18) 55%, rgba(255,248,243,0) 78%)",
          }}
        />
        <Suspense fallback={<CakeSvg lit={lit} className="mx-auto w-full max-w-[340px]" />}>
          <Cake3D
            lit={lit}
            celebrate={blown}
            className="h-[42vh] min-h-[340px] w-full sm:h-[50vh] sm:min-h-[430px]"
          />
        </Suspense>
        <p className="hand mt-2 text-center text-[1.35rem] text-burgundy/70">
          {blown ? WISH.done : "chạm nút để thổi nhé"}
        </p>
      </div>

      <div className="mt-8 text-center">
        <button
          type="button"
          onClick={() => setLit((v) => !v)}
          className="display inline-flex items-center gap-3 rounded-full bg-burgundy px-7 py-3.5 text-[0.7rem] uppercase tracking-[0.28em] text-ivory shadow-card transition hover:-translate-y-0.5 hover:bg-burgundy/90"
        >
          <Heart size={14} />
          {lit ? WISH.cta : WISH.relight}
        </button>
      </div>

      <AnimatePresence>
        {blown && (
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, delay: 0.55 }}
            className="relative mx-auto mt-10 max-w-xl text-center"
          >
            <p className="display text-3xl italic text-burgundy sm:text-4xl">{WISH.greeting}</p>
            <p className="hand mx-auto mt-4 max-w-md text-2xl leading-snug text-burgundy/80">
              {WISH.wishNote}
            </p>
            <p className="hand mx-auto mt-3 max-w-md text-[1.35rem] leading-snug text-burgundy/60">
              {WISH.after}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <Divider label="hết cuốn nhật ký rồi ♡" />
    </Sheet>
  );
}
