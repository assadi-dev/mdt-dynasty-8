"use client"

import { useEffect, useRef, useState } from "react"

import { PropertyGalleryCard } from "@/app/(public)/catalog/components/property-gallery-card"
import type { CatalogProperty } from "@/features/properties/dto/schema"

import type { EntranceObserver } from "../../hooks/use-entrance-observer"
import { CATALOG_ENTRANCE, cardDelay, enterDelay } from "../catalog-entrance"
import styles from "../catalog-motion.module.css"

// Comment la carte entre, fixé à son montage (une carte ne rejoue jamais son entrée, ni au re-rendu, ni au rechargement
// des données, ni quand une page s'ajoute : sa clé est l'id du bien, elle reste montée) :
// - `page` : elle est là dès le premier affichage de la page (HTML du serveur, ou page ouverte par un lien) ; elle entre
//   avec la cascade de l'en-tête, en CSS, sans attendre le JavaScript ;
// - `view` : elle arrive ensuite (page suivante, nouveaux résultats) ; elle attend d'être à l'écran, puis entre avec le
//   lot de cartes qui y arrivent en même temps.
export type CardEntrance = "page" | "view"

// Une carte de la grille du catalogue : le `li` porte l'entrée (fondu, glissement, léger recul), la carte de la Galerie
// (`PropertyGalleryCard`) est dedans, intacte. Le parallax de sa photo anime un autre élément, plus bas : les deux
// `transform` ne se touchent pas.
export function CatalogPropertyCard({
  property,
  index,
  entrance,
  observer,
}: {
  property: CatalogProperty
  // Le rang de la carte dans la liste : il donne son délai dans la cascade de la page (borné).
  index: number
  entrance: CardEntrance
  observer: EntranceObserver
}) {
  const ref = useRef<HTMLLIElement>(null)
  const [mode] = useState(entrance)
  // Le rang de la carte dans son lot, une fois arrivée à l'écran (`view`).
  const [rank, setRank] = useState<number | null>(null)

  useEffect(() => {
    const node = ref.current
    if (mode !== "view" || !node) return
    return observer.observe(node, setRank)
  }, [mode, observer])

  const state = mode === "page" ? "page" : rank === null ? "wait" : "play"
  const style =
    state === "page"
      ? enterDelay(CATALOG_ENTRANCE.cards + cardDelay(index))
      : state === "play"
        ? enterDelay(cardDelay(rank ?? 0))
        : undefined

  return (
    <li
      ref={ref}
      data-catalog-card
      data-enter={state}
      style={style}
      className={styles.card}
    >
      <PropertyGalleryCard property={property} />
    </li>
  )
}
