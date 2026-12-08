"use client";
import { motion, useReducedMotion } from "framer-motion";
import { dictionaries } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Guest, Locale, Ornament } from "@/types";
import { Divider } from "./ornaments";
const first = (s: string, l: Locale) => Array.from(new Intl.Segmenter(l).segment(s))[0]?.segment ?? "";

/** A sealed envelope: the seal breaks, the flap lifts, the card rises, then the invitation appears. */
export function Envelope({ lang, label, initials, guest, ornament, onOpen }: { lang: Locale; label: string; initials: string[]; guest?: Guest; ornament: Ornament; onOpen: () => void }) {
  const t = dictionaries[lang].inv;
  const reduce = useReducedMotion();
  const k = reduce ? 0 : 1;
  const ease = [0.45, 0, 0.2, 1] as const;
  const paper = "color-mix(in srgb, var(--i-surface) 86%, var(--i-accent))";
  const to = guest ? (lang === "km" && guest.household ? guest.household : guest.name) : "";
  return <motion.div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-5"
    style={{ background: "radial-gradient(circle at 50% 40%, var(--i-surface), var(--i-bg) 70%)" }}
    exit={{ opacity: 0, pointerEvents: "none", transition: { delay: 1.9 * k, duration: 0.7 * k } }}>
    <motion.div className="text-center" exit={{ opacity: 0, transition: { duration: 0.4 * k } }}>
      <p className="text-sm opacity-80">{guest ? t.dear : t.honoured}</p>
      {to && <p className={cn("mt-1 text-xl text-[var(--i-primary)]", lang === "km" ? "font-moul leading-[2]" : "font-display")}>{to}</p>}
    </motion.div>
    <motion.div className="relative mt-28 w-full max-w-sm" style={{ perspective: 1200 }} exit={{ y: 60 * k, transition: { delay: 0.8 * k, duration: 1 * k, ease } }}>
      <div className="relative aspect-[3/2] w-full drop-shadow-2xl">
        <div className="absolute inset-0" style={{ background: "color-mix(in srgb, var(--i-bg) 70%, #000)" }} />
        <motion.div className="absolute inset-x-[6%] top-[8%] z-10 flex h-[84%] flex-col items-center justify-center border border-[var(--i-accent)] bg-[var(--i-surface)] px-3 text-center"
          exit={{ y: reduce ? 0 : "-72%", transition: { delay: 0.85 * k, duration: 0.95 * k, ease } }}>
          <Divider kind={ornament} className="w-28 text-[var(--i-accent)]" />
          <p className={cn("mt-2 text-[var(--i-primary)] [overflow-wrap:anywhere]", lang === "km" ? "font-moul text-base leading-[2]" : "font-display text-3xl leading-tight")}>{label}</p>
        </motion.div>
        <svg aria-hidden viewBox="0 0 300 200" preserveAspectRatio="none" className="absolute inset-0 z-20 h-full w-full">
          <path d="M0 0L150 112L0 200Z M300 0L150 112L300 200Z" style={{ fill: paper }} />
          <path d="M0 200L150 90L300 200Z" style={{ fill: "var(--i-surface)", stroke: "var(--i-accent)", strokeWidth: 0.8 }} />
        </svg>
        <motion.div aria-hidden className="absolute inset-x-0 top-0 h-[62%] origin-top" style={{ zIndex: 30 }}
          exit={{ rotateX: 180 * k, zIndex: 5, transition: { rotateX: { delay: 0.3 * k, duration: 0.65 * k, ease }, zIndex: { delay: 0.62 * k, duration: 0 } } }}>
          <svg viewBox="0 0 300 124" preserveAspectRatio="none" className="h-full w-full"><path d="M0 0H300L150 124Z" style={{ fill: paper, stroke: "var(--i-accent)", strokeWidth: 1.2 }} /></svg>
        </motion.div>
        <motion.div aria-hidden onClick={onOpen} className="absolute left-1/2 top-[62%] z-40 -ml-10 -mt-10 grid size-20 cursor-pointer place-items-center rounded-full shadow-lg"
          style={{ background: "radial-gradient(circle at 35% 30%, #F4DFA6, #C8A66A 45%, #7C5A24)" }} whileHover={{ scale: 1.06 }}
          exit={{ scale: 1.7, opacity: 0, rotate: 20 * k, transition: { duration: 0.4 * k } }}>
          <span className="absolute inset-1.5 rounded-full border border-[#6b4a1a]/60" />
          <span className={cn("text-[#3d2808]", lang === "km" ? "font-khmer-serif text-lg font-bold" : "font-display text-2xl font-semibold")}>{first(initials[0], lang)}<span className="mx-0.5 opacity-60">|</span>{first(initials[1], lang)}</span>
        </motion.div>
      </div>
    </motion.div>
    <motion.button autoFocus onClick={onOpen} className="mt-14 min-h-12 rounded-full border-2 border-[var(--i-accent)] bg-[var(--i-primary)] px-8 py-2.5 font-semibold text-[var(--i-bg)] outline-offset-4" exit={{ opacity: 0, transition: { duration: 0.25 * k } }}>{t.open}</motion.button>
  </motion.div>;
}
