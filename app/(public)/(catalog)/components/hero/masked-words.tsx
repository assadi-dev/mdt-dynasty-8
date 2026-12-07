import { Fragment } from "react"

import { enterDelay } from "@/app/(public)/catalog/lib/catalog-entrance"

import styles from "./hero-entrance.module.css"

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
export function MaskedWords({ text, delay }: MaskedWordsProps) {
  return text.split(" ").map((word, index) => (
    <Fragment key={`${word}-${index}`}>
      {index > 0 && " "}
      <span className="inline-block [clip-path:inset(-0.15em_-0.1em_-0.25em)]">
        <span
          className={`inline-block ${styles.word}`}
          style={enterDelay(delay + index * WORD_STAGGER)}
        >
          {word}
        </span>
      </span>
    </Fragment>
  ))
}
