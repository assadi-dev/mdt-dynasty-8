"use client"

import { cn } from "cn"
import { motion } from "motion/react"
import { Fragment } from "react"

import { EASE_OUT } from "@/lib/animation"

import { VISIBLE_WITHOUT_JS } from "./hero-entrance"

const RISE_DURATION = 1.1
const FADE_DURATION = 0.5
const WORD_STAGGER = 0.09

type MaskedWordsProps = {
  text: string
  delay: number
}

// Chaque mot monte de derrière son propre masque. Découpage par mot, pas par lettre : le
// crénage et l'apostrophe de « l'Art » restent ceux de la police, et les espaces restent de
// vrais espaces (coupures de ligne et nom accessible inchangés).
//
// Le masque est un `clip-path` et non un `overflow-hidden` : sur un `inline-block`, ce dernier
// déplacerait la ligne de base du mot. Ses marges négatives laissent passer ce qui déborde de
// l'interligne serré du titre (hampes, jambages de Cormorant).
//
// Sous `prefers-reduced-motion`, `MotionConfig` (cf. `Providers`) saute le `y` : il reste le
// fondu.
export function MaskedWords({ text, delay }: MaskedWordsProps) {
  return text.split(" ").map((word, index) => {
    // À répéter dans chaque valeur : Motion ne reporte pas un `delay` général sur une
    // transition propre à une valeur.
    const wordDelay = delay + index * WORD_STAGGER

    return (
      <Fragment key={`${word}-${index}`}>
        {index > 0 && " "}
        <span className="inline-block [clip-path:inset(-0.15em_-0.1em_-0.25em)]">
          <motion.span
            className={cn("inline-block", VISIBLE_WITHOUT_JS)}
            initial={{ y: "130%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              y: { delay: wordDelay, duration: RISE_DURATION, ease: EASE_OUT },
              opacity: {
                delay: wordDelay,
                duration: FADE_DURATION,
                ease: "easeOut",
              },
            }}
          >
            {word}
          </motion.span>
        </span>
      </Fragment>
    )
  })
}
