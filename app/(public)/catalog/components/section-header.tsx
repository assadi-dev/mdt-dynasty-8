import { cn } from "cn"

import { RevealItem } from "@/components/shared/Motion/reveal"

import { VISIBLE_WITHOUT_JS } from "../lib/visible-without-js"
import { Eyebrow } from "./eyebrow"

type SectionHeaderProps = {
  eyebrow: string
  // Première moitié du titre (Cormorant normal), puis `accent` (or, italique, un cran plus grand).
  title: string
  accent: string
  subtitle?: string
  // `center` : deux filets autour de l'eyebrow (Sélection) ; `start` : un filet à gauche (Galerie, Décorateurs).
  align?: "center" | "start"
  className?: string
}

// Les quatre éléments de l'en-tête entrent l'un après l'autre, dans l'ordre de lecture : le titre, plus grand,
// monte de plus loin que l'eyebrow et le sous-titre.
const EYEBROW_FROM = { y: 10 }
const TITLE_FROM = { y: 20 }
const SUBTITLE_FROM = { y: 12 }

// L'en-tête répété par chaque section de l'accueil (cf. maquette/decisions/accueil-catalogue.md §5) : eyebrow, titre
// en deux tons et sous-titre facultatif. Le titre est un `h2` ; ses deux moitiés sont séparées par une vraie
// espace, pour que son nom accessible soit « Nos Biens d'Exception » et non « Nos Biensd'Exception ».
//
// **Entrée en cascade** : chaque élément est un `RevealItem` `staggered`, donc l'en-tête se joue dans la cascade de
// la section (`RevealOnView`), avant le contenu qui le suit : eyebrow, première moitié du titre, `accent`, puis
// sous-titre. Hors d'une cascade, un `RevealItem` s'affiche tel quel : l'en-tête est alors immobile. Sans JavaScript
// (`VISIBLE_WITHOUT_JS`) et en mouvement réduit (le glissement est retiré, le fondu reste), il reste lisible.
export function SectionHeader({
  eyebrow,
  title,
  accent,
  subtitle,
  align = "center",
  className,
}: SectionHeaderProps) {
  const centered = align === "center"

  return (
    <header
      className={cn(
        "flex flex-col gap-4.5",
        centered ? "items-center text-center" : "items-start text-left",
        className
      )}
    >
      <RevealItem staggered from={EYEBROW_FROM} className={VISIBLE_WITHOUT_JS}>
        <Eyebrow rule={centered ? "both" : "left"}>{eyebrow}</Eyebrow>
      </RevealItem>
      <h2
        className={cn(
          "flex flex-wrap items-end gap-x-4 font-lux text-foreground",
          centered && "justify-center"
        )}
      >
        <RevealItem
          as="span"
          staggered
          from={TITLE_FROM}
          className={cn(
            "text-[38px] leading-[1.1] font-normal sm:text-[54px]",
            VISIBLE_WITHOUT_JS
          )}
        >
          {title}
        </RevealItem>{" "}
        <RevealItem
          as="span"
          staggered
          from={TITLE_FROM}
          className={cn(
            "text-[40px] leading-[1.1] font-medium text-gold italic sm:text-[56px]",
            VISIBLE_WITHOUT_JS
          )}
        >
          {accent}
        </RevealItem>
      </h2>
      {subtitle && (
        <RevealItem
          staggered
          from={SUBTITLE_FROM}
          className={VISIBLE_WITHOUT_JS}
        >
          <p className="max-w-[580px] font-lux-body text-[14.5px] leading-[1.7] text-muted-foreground">
            {subtitle}
          </p>
        </RevealItem>
      )}
    </header>
  )
}
