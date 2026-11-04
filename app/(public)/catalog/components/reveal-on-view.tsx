"use client"

import { useInView } from "motion/react"
import { useRef } from "react"

import { Reveal } from "@/components/shared/Motion/reveal"

type RevealOnViewProps = {
  className?: string
  // Écart entre deux `RevealItem` (secondes) ; par défaut, celui de `Reveal`.
  stagger?: number
  children: React.ReactNode
}

// Racine d'une cascade `Reveal` qui se joue **quand la section entre à l'écran**, une seule fois (`Reveal` seul
// se joue au montage, trop tôt pour une section sous le Hero). Les `RevealItem` qu'elle contient entrent l'un
// après l'autre ; la racine, elle, reste immobile (`bare`) pour que la section garde sa place dans la page.
//
// `className` va sur la racine de la cascade, **le parent direct des `RevealItem`** : c'est là que la mise en page
// (colonne, écart, largeur) se pose. Un bloc nu l'enveloppe, c'est lui que l'observateur surveille.
//
// Les `RevealItem` portent `VISIBLE_WITHOUT_JS` (cf. `lib/visible-without-js.ts`) : Motion écrit leur état masqué
// dans le HTML du serveur.
export function RevealOnView({
  className,
  stagger,
  children,
}: RevealOnViewProps) {
  const ref = useRef<HTMLDivElement>(null)
  // Déclenché quand le haut de la section a franchi 15 % de la hauteur de l'écran.
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" })

  return (
    <div ref={ref}>
      <Reveal bare show={inView} stagger={stagger} className={className}>
        {children}
      </Reveal>
    </div>
  )
}
