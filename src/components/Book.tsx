import { AnimatePresence, motion, type Variants } from "framer-motion";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { PaperTexture, Petals } from "./decor";
import VideoPage from "../pages/VideoPage";
import TulipPage from "../pages/TulipPage";
import LetterPage from "../pages/LetterPage";
import WishPage from "../pages/WishPage";
import { COVER, MUSIC_SRC } from "../data/content";

type PageDef = { id: string; tab: string; node: ReactNode };

const PAGES: PageDef[] = [
  { id: "video", tab: "Mở đầu", node: <VideoPage /> },
  { id: "tulip", tab: "Bó tulip", node: <TulipPage /> },
  { id: "letter", tab: "Lời nhắn", node: <LetterPage /> },
  { id: "wish", tab: "Điều ước", node: <WishPage /> },
];

/* the soundtrack kicks in once the reader reaches the tulip page */
const TULIP_INDEX = 1;

const variants: Variants = {
  enter: (d: number) => ({
    opacity: 0,
    rotateY: d > 0 ? 16 : -16,
    x: d > 0 ? "5%" : "-5%",
    scale: 0.985,
  }),
  center: {
    opacity: 1,
    rotateY: 0,
    x: 0,
    scale: 1,
    transition: { duration: 0.72, ease: [0.22, 1, 0.36, 1] },
  },
  exit: (d: number) => ({
    opacity: 0,
    rotateY: d > 0 ? -16 : 16,
    x: d > 0 ? "-5%" : "5%",
    scale: 0.985,
    transition: { duration: 0.45, ease: [0.4, 0, 1, 1] },
  }),
};

export default function Book() {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const musicStarted = useRef(false);

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  /* start the track from within a real tap (nav button, tab, swipe or key)
     so the browser's autoplay policy lets it through; it plays once, to the end */
  const startMusic = useCallback(() => {
    const a = audioRef.current;
    if (!a || musicStarted.current) return;
    a.play().then(
      () => {
        musicStarted.current = true;
      },
      () => {
        /* autoplay blocked — it will retry on the next page turn */
      }
    );
  }, []);

  const go = useCallback(
    (next: number) => {
      const cur = indexRef.current;
      const clamped = Math.max(0, Math.min(PAGES.length - 1, next));
      if (clamped === cur) return;
      setDir(clamped > cur ? 1 : -1);
      setIndex(clamped);
      if (clamped === TULIP_INDEX) startMusic();
    },
    [startMusic]
  );

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "VIDEO" || tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go]);

  const current = PAGES[index];

  return (
    <div className="relative flex h-[100dvh] flex-col">
      <PaperTexture />
      <Petals count={12} className="z-0" />

      {/* the pages' soundtrack — starts on the tulip page, plays through once */}
      <audio ref={audioRef} src={MUSIC_SRC} preload="auto" />

      {/* top bar */}
      <header className="relative z-20 flex items-center justify-between px-5 pt-5 sm:px-9">
        <span className="display text-sm italic text-burgundy/80">{COVER.title} ♡</span>
        <span className="display hidden text-[0.66rem] uppercase tracking-[0.34em] text-burgundy/55 sm:block">
          {current.tab}
        </span>
        <span className="display text-[0.66rem] uppercase tracking-[0.3em] text-burgundy/55">
          {String(index + 1).padStart(2, "0")} / {String(PAGES.length).padStart(2, "0")}
        </span>
      </header>

      {/* pages */}
      <main
        ref={scrollRef}
        className="thin-scroll relative z-10 flex-1 overflow-y-auto overflow-x-hidden"
        onTouchStart={(e) => {
          touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          if (!touch.current) return;
          const dx = e.changedTouches[0].clientX - touch.current.x;
          const dy = e.changedTouches[0].clientY - touch.current.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            go(index + (dx < 0 ? 1 : -1));
          }
          touch.current = null;
        }}
      >
        <div
          className="flex min-h-full justify-center px-3 py-7 sm:px-8 sm:py-10"
          style={{ perspective: 2200 }}
        >
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={current.id}
              custom={dir}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              className="w-full max-w-[1180px]"
              style={{ transformStyle: "preserve-3d", transformOrigin: dir > 0 ? "left center" : "right center" }}
            >
              {current.node}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* nav */}
      <footer className="relative z-20 px-4 pb-5 pt-3 sm:px-9">
        <div className="mx-auto flex max-w-[1180px] items-center gap-4">
          <NavBtn label="Trang trước" disabled={index === 0} onClick={() => go(index - 1)} dir="left" />

          <div className="thin-scroll flex flex-1 items-center gap-1.5 overflow-x-auto">
            {PAGES.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => go(i)}
                className={`display shrink-0 rounded-full px-3.5 py-1.5 text-[0.62rem] uppercase tracking-[0.2em] transition ${
                  i === index
                    ? "bg-burgundy text-ivory shadow-card"
                    : "bg-white/60 text-burgundy/60 hover:bg-white/90"
                }`}
              >
                {p.tab}
              </button>
            ))}
          </div>

          <NavBtn
            label="Trang sau"
            disabled={index === PAGES.length - 1}
            onClick={() => go(index + 1)}
            dir="right"
          />
        </div>
        <p className="mt-3 text-center text-[0.6rem] uppercase tracking-[0.3em] text-burgundy/35">
          vuốt hoặc dùng phím ← → để lật trang
        </p>
      </footer>
    </div>
  );
}

function NavBtn({
  label,
  onClick,
  disabled,
  dir,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
  dir: "left" | "right";
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/80 text-burgundy shadow-card transition hover:-translate-y-0.5 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {dir === "left" ? <path d="M15 5l-7 7 7 7" /> : <path d="M9 5l7 7-7 7" />}
      </svg>
    </button>
  );
}
