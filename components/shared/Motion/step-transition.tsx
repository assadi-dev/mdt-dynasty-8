"use client"

import { AnimatePresence, motion, type Variants } from "motion/react"
import { useEffect, useRef, useState } from "react"

import { EASE_OUT } from "@/lib/animation"

// Décalage horizontal du contenu qui entre et de celui qui sort, en pixels.
const OFFSET = 28
const ENTER_DURATION = 0.34
const EXIT_DURATION = 0.18
const HEIGHT_DURATION = 0.32

export type StepDirection = 1 | -1

// `custom` est la direction : 1 (étape suivante) fait entrer le contenu par la droite et sortir
// l'ancien par la gauche, -1 (retour) l'inverse. Sous `prefers-reduced-motion`, `MotionConfig`
// (cf. `Providers`) retire le glissement : il reste le fondu.
const VARIANTS = {
  enter: (direction: StepDirection) => ({ opacity: 0, x: direction * OFFSET }),
  center: {
    opacity: 1,
    x: 0,
    transition: { duration: ENTER_DURATION, ease: EASE_OUT },
  },
  exit: (direction: StepDirection) => ({
    opacity: 0,
    x: direction * -OFFSET,
    transition: { duration: EXIT_DURATION, ease: EASE_OUT },
  }),
} satisfies Variants

// Suit la hauteur du contenu : le conteneur l'anime au lieu de sauter quand une étape est plus
// haute qu'une autre. `null` tant qu'elle n'est pas mesurée (et sans `ResizeObserver`, comme en
// test) : le conteneur garde sa hauteur naturelle.
function useMeasuredHeight() {
  const ref = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | null>(null)

  useEffect(() => {
    const element = ref.current
    if (!element || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) =>
      setHeight(entry.contentRect.height)
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { ref, height }
}

// Montre une étape à la fois. Quand `stepKey` change, l'ancien contenu sort et le nouveau entre
// en glissant du côté de `direction`, pendant que la hauteur passe de l'une à l'autre. Le contenu
// qui sort quitte le flux (`popLayout`) : la hauteur cible est celle du nouveau contenu dès le
// départ. À la première apparition rien ne s'anime (`initial={false}`) : c'est à la page de
// décider de son entrée (`Reveal`).
//
//   <StepTransition stepKey={step} direction={direction}>{panel}</StepTransition>
export function StepTransition({
  stepKey,
  direction,
  children,
  className,
  inset = 0,
}: {
  stepKey: string | number
  direction: StepDirection
  children: React.ReactNode
  className?: string
  // Le conteneur masque ce qui dépasse (glissement, hauteur qui change) : cette marge, en
  // pixels, laisse sa place au halo de focus des champs sur les bords. Une marge négative
  // égale la compense, la mise en page ne bouge pas.
  inset?: number
}) {
  const { ref, height } = useMeasuredHeight()

  return (
    <motion.div
      initial={false}
      animate={height === null ? undefined : { height: height + inset * 2 }}
      transition={{ duration: HEIGHT_DURATION, ease: EASE_OUT }}
      className={className}
      style={{ overflow: "hidden", margin: -inset, padding: inset }}
    >
      {/* Le repère de position du contenu qui sort (`popLayout`) et ce qu'on mesure. */}
      <div ref={ref} className="relative">
        <AnimatePresence initial={false} mode="popLayout" custom={direction}>
          <motion.div
            key={stepKey}
            custom={direction}
            variants={VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
