"use client"

import { cn } from "cn"
import { motion } from "motion/react"

import { Eyebrow } from "@/app/(public)/catalog/components/eyebrow"
import { EASE_OUT } from "@/lib/animation"

import { HERO_ENTRANCE, VISIBLE_WITHOUT_JS } from "./hero-entrance"

const DURATION = 0.8

// Les filets et le libellé s'ouvrent depuis le centre. `Eyebrow` sert aussi au pied de page :
// c'est son enveloppe qui s'anime, lui ne change pas.
//
// `reducedMotion="user"` ne coupe que les transformations : `clip-path` continuerait de
// s'animer sans la classe `motion-reduce:`, qui ne laisse que le fondu.
export function HeroEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      className={cn(
        "motion-reduce:[clip-path:none]! [@media(scripting:none)]:[clip-path:none]!",
        VISIBLE_WITHOUT_JS
      )}
      initial={{ opacity: 0, clipPath: "inset(-50% 50% -50% 50%)" }}
      animate={{
        opacity: 1,
        clipPath: "inset(-50% 0% -50% 0%)",
        transitionEnd: { clipPath: "none" },
      }}
      transition={{
        delay: HERO_ENTRANCE.eyebrow,
        duration: DURATION,
        ease: EASE_OUT,
      }}
    >
      <Eyebrow rule="both">{children}</Eyebrow>
    </motion.div>
  )
}
