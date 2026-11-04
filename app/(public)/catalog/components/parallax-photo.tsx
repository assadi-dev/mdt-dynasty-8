"use client"

import { cn } from "cn"
import { motion, useScroll, useTransform } from "motion/react"
import { useRef, type ComponentProps } from "react"

import { VISIBLE_WITHOUT_JS } from "@/app/(public)/catalog/lib/visible-without-js"
import { useMediaQuery } from "@/hooks/use-media-query"

import { PropertyPhoto } from "./property-photo"

// La photo déborde du cadre de OVERSCAN % de sa hauteur, en haut comme en bas : c'est la réserve dans laquelle
// elle glisse. 10 % suffisent pour un effet visible sans trop agrandir la photo (elle est 1,2 × plus haute que
// son cadre, ce qui reste net sur les couvertures des biens).
const OVERSCAN = 10
const LAYER_HEIGHT = 100 + 2 * OVERSCAN
// La course est exprimée en % du calque (un `translateY` en % se rapporte à l'élément lui-même, pas au cadre) :
// 90 % de la réserve au plus, soit 7,5 % du calque = 9 % du cadre. Les bords de la photo n'entrent donc jamais
// dans le cadre, quelle que soit sa taille (grande carte, vignettes, mobile) : tout est proportionnel.
const SHIFT = (0.9 * OVERSCAN * 100) / LAYER_HEIGHT
// Sur écran tactile, la moitié : un défilement au doigt est lancé (inertie), la photo y bougerait vite, et la
// mise à jour se fait sur le fil principal, plus chargé sur un téléphone. L'effet reste, plus discret.
const TOUCH_SHIFT = SHIFT / 2

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"
const TOUCH = "(pointer: coarse)"

// La photo d'un bien avec un parallax au défilement : elle avance moins vite que sa carte. Même API que
// `PropertyPhoto` (le parent est `relative` et fixe la taille). Le sur-dimensionnement du calque ne sert qu'à
// ne jamais montrer de bord : la photo n'est pas agrandie, l'entrée des cartes (fondu, glissement, échelle) est
// celle de leur `RevealItem`, un autre élément, plus haut, qui ne touche pas à ce `transform`.
//
// Mouvement réduit : `MotionConfig reducedMotion="user"` ne coupe pas les valeurs pilotées par le défilement.
// La préférence est donc lue ici, avec `useMediaQuery` plutôt que `useReducedMotion` de Motion : celui-ci ne la
// lit qu'une fois (il ne suit pas un changement du réglage), et sa valeur au premier rendu peut différer du HTML
// du serveur. La règle CSS `motion-reduce:` couvre l'instant avant l'hydratation ; sans JavaScript, la photo
// reste posée, centrée (`VISIBLE_WITHOUT_JS`).
export function ParallaxPhoto(props: ComponentProps<typeof PropertyPhoto>) {
  const frameRef = useRef<HTMLDivElement>(null)
  const reduced = useMediaQuery(REDUCED_MOTION)
  const touch = useMediaQuery(TOUCH)

  // 0 quand le haut du cadre touche le bas de l'écran, 1 quand son bas touche le haut : la photo descend dans
  // son cadre pendant que la carte monte. Hors de l'écran, la valeur reste bloquée à 0 ou 1 : rien n'est écrit.
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "end start"],
  })
  const shift = reduced ? 0 : touch ? TOUCH_SHIFT : SHIFT
  const y = useTransform(scrollYProgress, [0, 1], [`-${shift}%`, `${shift}%`])

  return (
    <div ref={frameRef} className="absolute inset-0 overflow-hidden">
      <motion.div
        className={cn(
          "absolute inset-x-0 motion-reduce:transform-none!",
          VISIBLE_WITHOUT_JS
        )}
        style={{ top: `-${OVERSCAN}%`, height: `${LAYER_HEIGHT}%`, y }}
      >
        <PropertyPhoto {...props} />
      </motion.div>
    </div>
  )
}
