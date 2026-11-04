"use client"

import { useInView, type UseInViewOptions } from "motion/react"
import { useRef } from "react"

import { Reveal } from "@/components/shared/Motion/reveal"

// Par défaut, la cascade part quand le haut du bloc atteint 85 % de la hauteur de l'écran (depuis le haut) : il vient
// d'apparaître en bas.
const DEFAULT_TRIGGER_AT = 0.85

type RevealOnViewProps = {
  className?: string
  // Écart entre deux `RevealItem` (secondes) ; par défaut, celui de `Reveal`.
  stagger?: number
  // Où la cascade part, de 0 (haut de l'écran) à 1 (bas) : quand le haut du bloc franchit cette ligne en montant. Plus
  // la valeur est basse, plus la cascade attend que le bloc soit entré dans l'écran. Un bloc déjà au-dessus de la
  // ligne au chargement (rechargement en milieu de page, ancre `#selection`) part tout de suite.
  triggerAt?: number
  children: React.ReactNode
}

// Racine d'une cascade `Reveal` qui se joue **quand le bloc arrive à l'écran**, une seule fois (`Reveal` seul
// se joue au montage, trop tôt pour une section sous le Hero). Les `RevealItem` qu'elle contient entrent l'un
// après l'autre ; la racine, elle, reste immobile (`bare`) pour que la section garde sa place dans la page.
//
// `className` va sur la racine de la cascade, **le parent direct des `RevealItem`** : c'est là que la mise en page
// (colonne, écart, largeur) se pose. Un bloc nu l'enveloppe, c'est lui que l'observateur surveille : le haut de ce
// bloc est donc le premier élément de la cascade (l'en-tête d'une section).
//
// Les `RevealItem` portent `VISIBLE_WITHOUT_JS` (cf. `lib/visible-without-js.ts`) : Motion écrit leur état masqué
// dans le HTML du serveur.
export function RevealOnView({
  className,
  stagger,
  triggerAt = DEFAULT_TRIGGER_AT,
  children,
}: RevealOnViewProps) {
  const ref = useRef<HTMLDivElement>(null)
  // L'observateur voit l'écran rogné par le bas : sa ligne de départ est `triggerAt` de la hauteur.
  const margin =
    `0px 0px -${Math.round((1 - triggerAt) * 100)}% 0px` as NonNullable<
      UseInViewOptions["margin"]
    >
  const inView = useInView(ref, { once: true, margin })

  return (
    <div ref={ref}>
      <Reveal bare show={inView} stagger={stagger} className={className}>
        {children}
      </Reveal>
    </div>
  )
}
