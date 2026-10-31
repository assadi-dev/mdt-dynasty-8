import type { HTMLMotionProps } from "motion/react"

import { EASE_OUT } from "@/lib/animation"

const STAGGER = 0.08
const POP_DURATION = 0.45
// Cartes qui grandissent l'une après l'autre : le revenu total, puis les quatre mini indicateurs.
const POPPED_CARDS = 5

type CardMotion = Pick<
  HTMLMotionProps<"div">,
  "initial" | "animate" | "transition"
>

// Entrée d'une carte : de l'échelle 0 à 1, décalée selon son rang (0 = la première).
export const popIn = (index: number): CardMotion => ({
  initial: { opacity: 0, scale: 0 },
  animate: { opacity: 1, scale: 1 },
  transition: {
    duration: POP_DURATION,
    ease: EASE_OUT,
    delay: index * STAGGER,
  },
})

// Entrée du chiffre d'affaires, la dernière : elle glisse de la droite en fondu quand la dernière carte
// a presque fini de grandir.
export const slideInFromRight: CardMotion = {
  initial: { opacity: 0, x: 48 },
  animate: { opacity: 1, x: 0 },
  transition: {
    duration: 0.6,
    ease: EASE_OUT,
    delay: (POPPED_CARDS - 1) * STAGGER + POP_DURATION * 0.6,
  },
}
