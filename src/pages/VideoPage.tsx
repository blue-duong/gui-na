import { motion } from "framer-motion";
import { Sheet, Stamp, Tape, Divider } from "../components/ui";
import { Heart } from "../components/decor";
import { VIDEO_PAGE, VIDEO_SRC } from "../data/content";

export default function VideoPage() {
  return (
    <Sheet index={0}>
      <header className="mx-auto max-w-2xl text-center">
        <Stamp rotate={-3}>{VIDEO_PAGE.label}</Stamp>
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="display mt-6 text-4xl italic leading-tight text-burgundy sm:text-5xl"
        >
          {VIDEO_PAGE.title}
        </motion.h2>
        <p className="hand mx-auto mt-4 max-w-xl text-2xl leading-snug text-burgundy/75">
          {VIDEO_PAGE.note}
        </p>
      </header>

      <div className="relative mx-auto mt-10 max-w-[760px]">
        <Tape rotate={-6} width={120} height={30} style={{ top: -16, left: 30 }} />
        <Tape rotate={5} width={120} height={30} style={{ top: -16, right: 30 }} rose />
        <motion.div
          initial={{ opacity: 0, y: 24, rotate: -1.4 }}
          animate={{ opacity: 1, y: 0, rotate: -0.6 }}
          transition={{ duration: 0.9, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="relative bg-white p-3 pb-12 shadow-card"
        >
          <div className="overflow-hidden rounded-[3px] bg-[#2a1c20]">
            <video
              src={VIDEO_SRC}
              controls
              playsInline
              preload="metadata"
              className="block h-auto w-full"
            />
          </div>
          <span className="hand absolute bottom-3 left-0 w-full text-center text-[1.35rem] text-burgundy/80">
            for Na · 22.12
          </span>
        </motion.div>
      </div>

      <Divider label="rồi mình lật tiếp nhé" />

      <p className="mx-auto flex max-w-md items-center justify-center gap-2 text-center text-sm text-burgundy/60">
        <Heart size={14} /> 
      </p>
    </Sheet>
  );
}
