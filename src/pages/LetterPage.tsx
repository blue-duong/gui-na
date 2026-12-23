import { motion } from "framer-motion";
import { Sheet, Tape, Divider } from "../components/ui";
import { Feathered, Heart, Petals } from "../components/decor";
import { LETTER, TULIPS } from "../data/content";

export default function LetterPage() {
  return (
    <Sheet index={6}>
      <div className="relative mx-auto max-w-2xl">
        <Petals count={8} className="opacity-70" />

        <Tape rotate={-7} width={130} height={30} style={{ top: -6, left: 12, zIndex: 40 }} />
        <Tape rotate={6} width={130} height={30} rose style={{ top: -6, right: 12, zIndex: 40 }} />

        <header className="text-center">
          <span className="hand text-xl text-burgundy/55">{LETTER.label}</span>
          <h2 className="display mt-3 text-4xl italic leading-tight text-burgundy sm:text-[2.9rem]">
            {LETTER.title}
          </h2>
        </header>

        <div className="relative mt-8 rounded-[4px] bg-white/55 px-7 py-9 shadow-card sm:px-12 sm:py-11">
          {LETTER.paras.map((p, i) => (
            <motion.p
              key={i}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.7, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="hand mb-5 text-[1.5rem] leading-[1.75] text-burgundy/90"
            >
              {p}
            </motion.p>
          ))}

          <div className="mt-8 flex items-end justify-between gap-4">
            <Feathered
              src={TULIPS.tag}
              alt="For you"
              feather={54}
              className="w-24 mix-blend-multiply"
            />
            <div className="text-right">
              <p className="hand text-3xl text-burgundy/90">{LETTER.signedBy}</p>
              <div className="mt-1 flex justify-end gap-1.5">
                <Heart size={15} />
                <Heart size={19} />
                <Heart size={13} />
              </div>
            </div>
          </div>
        </div>

        <Divider />
        <p className="hand text-center text-xl text-burgundy/55">
          còn một trang cuối — trang em tự tay làm nhé
        </p>
      </div>
    </Sheet>
  );
}
