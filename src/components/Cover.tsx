import { motion } from "framer-motion";
import { useState } from "react";
import { Petals, Feathered, Heart, PaperTexture } from "./decor";
import { Tape, TornEdge } from "./ui";
import { COVER, TULIPS } from "../data/content";

export default function Cover({ onOpen }: { onOpen: () => void }) {
  const [opened, setOpened] = useState(false);

  const handle = () => {
    if (opened) return;
    setOpened(true);
    window.setTimeout(onOpen, 1200);
  };

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center px-5 py-12">
      <PaperTexture />
      <Petals count={16} />

      <motion.div
        className="relative w-full max-w-[400px]"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.div
          className="relative aspect-[3/4.15] w-full"
          style={{ perspective: 2000 }}
          animate={opened ? {} : { y: [0, -8, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* inside page revealed while opening */}
          <div className="paper absolute inset-0 overflow-hidden rounded-[10px]">
            <div className="hand flex h-full items-center justify-center text-3xl text-burgundy/40">
              mở ra nhé…
            </div>
          </div>

          {/* back board (depth) */}
          <span
            aria-hidden
            className="absolute inset-0 rounded-[10px] bg-burgundy/25"
            style={{ transform: "translate(10px, 12px)", filter: "blur(6px)" }}
          />

          {/* front cover */}
          <motion.div
            className="absolute inset-0 origin-left cursor-pointer overflow-hidden rounded-[10px] shadow-soft ring-1 ring-inset ring-white/40"
            style={{
              transformStyle: "preserve-3d",
              backgroundImage:
                "linear-gradient(158deg,#F7E3E5 0%,#F5DDE0 30%,#EBA7AA 62%,#D992A1 100%)",
            }}
            animate={opened ? { rotateY: -160 } : { rotateY: 0 }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={handle}
          >
            {/* spine shading */}
            <span aria-hidden className="absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-burgundy/35 to-transparent" />
            <span aria-hidden className="absolute inset-y-0 left-0 w-px bg-white/40" />

            {/* corner tapes */}
            <Tape rotate={-45} width={90} height={26} style={{ top: 8, left: -30 }} />
            <Tape rotate={45} width={90} height={26} style={{ top: 8, right: -30 }} rose />

            {/* bow decoration */}
            <Feathered
              src={TULIPS.bow}
              alt=""
              feather={52}
              className="pointer-events-none absolute -top-3 left-1/2 w-[58%] -translate-x-1/2 opacity-95"
            />

            <div className="relative flex h-full flex-col items-center px-8 pb-9 pt-16 text-center">
              <span className="display text-[0.66rem] uppercase tracking-[0.42em] text-burgundy/70">
                {COVER.kicker}
              </span>

              <h1 className="display mt-4 text-6xl font-medium italic leading-[0.95] text-burgundy drop-shadow-[0_2px_0_rgba(255,255,255,0.35)]">
                {COVER.title}
              </h1>

              <p className="hand mt-2 text-2xl text-burgundy/80">{COVER.subtitle}</p>

              {/* label card */}
              <div className="relative mt-5 w-full rotate-[-1.5deg] rounded-[4px] bg-ivory/95 p-2 shadow-card">
                <Tape rotate={-8} width={70} height={22} style={{ top: -14, left: 14 }} />
                <div className="overflow-hidden rounded-[2px] bg-blush/50">
                  <Feathered
                    src={TULIPS.closed}
                    alt="Bó tulip"
                    feather={74}
                    className="h-[210px] w-full object-cover"
                  />
                </div>
              </div>

              <div className="mt-auto flex flex-col items-center gap-2 pt-4">
                <Feathered
                  src={TULIPS.tag}
                  alt="For you"
                  feather={50}
                  className="w-28"
                />
                <motion.span
                  className="display mt-1 flex items-center gap-2 rounded-full bg-burgundy/90 px-5 py-2 text-[0.68rem] uppercase tracking-[0.3em] text-ivory"
                  animate={{ scale: [1, 1.06, 1], boxShadow: [
                    "0 10px 24px -12px rgba(129,63,76,0.6)",
                    "0 14px 30px -10px rgba(129,63,76,0.8)",
                    "0 10px 24px -12px rgba(129,63,76,0.6)",
                  ] }}
                  transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                >
                  <Heart size={13} />
                  {COVER.hint}
                </motion.span>
              </div>
            </div>

            {/* bottom torn edge on cover */}
            <div className="absolute inset-x-0 bottom-0">
              <TornEdge color="#FFF8F3" flip height={14} seed={3} style={{ opacity: 0.9 }} />
            </div>
          </motion.div>
        </motion.div>

        <p className="hand mt-6 text-center text-lg text-burgundy/50">
          làm tay cho em — từ anh
        </p>
      </motion.div>
    </div>
  );
}
