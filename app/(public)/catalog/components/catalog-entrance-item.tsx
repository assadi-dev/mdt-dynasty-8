"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"

import type { EntranceObserver } from "../hooks/use-entrance-observer"
import { cardDelay, enterDelay } from "../lib/catalog-entrance"
import styles from "./catalog-motion.module.css"

// Comment la carte entre, fixé à son montage (une carte ne rejoue jamais son entrée, ni au re-rendu, ni au rechargement
// des données, ni quand une page s'ajoute : sa clé est l'id de l'élément, elle reste montée) :
// - `page` : elle est là dès le premier affichage de la page (HTML du serveur, ou page ouverte par un lien) ; elle entre
//   avec la cascade de l'en-tête, en CSS, sans attendre le JavaScript ;
// - `view` : elle arrive ensuite (page suivante, nouveaux résultats) ; elle attend d'être à l'écran, puis entre avec le
//   lot de cartes qui y arrivent en même temps.
export type CardEntrance = "page" | "view"

// Une case d'une grille du catalogue public : le `li` porte l'entrée (fondu, glissement, léger recul), la carte (celle d'un
// bien, celle d'un décorateur) est dedans, intacte. Le parallax de sa photo anime un autre élément, plus bas : les deux
// `transform` ne se touchent pas.
export function CatalogEntranceItem({
  index,
  entrance,
  cardsAt,
  observer,
  children,
}: {
  // Le rang de la carte dans la liste : il donne son délai dans la cascade de la page (borné).
  index: number
  entrance: CardEntrance
  // Le départ de la première carte dans la cascade de la page (`CATALOG_ENTRANCE.cards` ou `.cardsWithoutPanel`), en
  // secondes. Sans effet sur une carte qui entre à son arrivée à l'écran (`view`).
  cardsAt: number
  observer: EntranceObserver
  children: ReactNode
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
      ? enterDelay(cardsAt + cardDelay(index))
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
      {children}
    </li>
  )
}
