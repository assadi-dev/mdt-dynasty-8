"use client"

import { cn } from "cn"

import { useChangeVersion } from "../hooks/use-change-version"
import { CATALOG_ENTRANCE, enterDelay } from "../lib/catalog-entrance"
import styles from "./catalog-motion.module.css"
import { Eyebrow } from "./eyebrow"

// « dont N disponibles » suit le nombre de 0,08 s : on lit le total d'abord, sa précision ensuite.
const COUNT_DETAIL_DELAY = 0.08

// L'en-tête d'une page du catalogue public (`/properties` : `snqcZ`, maquette `cD4Ck` ; `/decorators` le reprend) : à gauche
// l'eyebrow et le titre en deux tons (`zJE3Y`, 52 px léger puis 54 px moyen, or, italique, comme `SectionHeader`), à droite
// le compteur (`OLBEH`).
//
// C'est le seul `h1` de la page : ses deux moitiés sont séparées par une vraie espace, son nom accessible est « Tous nos
// Biens » ou « Nos Décorateurs ».
//
// **Entrée en cascade**, comme l'en-tête des sections de l'accueil (`SectionHeader`) : l'eyebrow, la première moitié du
// titre, l'`accent`, puis le compteur montent l'un après l'autre en fondu (`CATALOG_ENTRANCE`) ; le titre, plus grand,
// vient de plus loin. En CSS (`catalog-motion.module.css`) : l'entrée part au premier affichage, sans attendre le
// JavaScript ; le texte est dans le HTML, lisible sans lui. Les moitiés du titre sont des éléments de la flexbox du `h1`
// (des blocs, donc) : leur `transform` s'applique.
export function CatalogHeader({
  eyebrow,
  title,
  accent,
  count,
}: {
  eyebrow: string
  title: string
  accent: string
  count: React.ReactNode
}) {
  return (
    <header className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
      <div className="flex flex-col items-start gap-4.5">
        <div
          className={cn(styles.rise, styles.riseSmall)}
          style={enterDelay(CATALOG_ENTRANCE.eyebrow)}
        >
          <Eyebrow rule="left">{eyebrow}</Eyebrow>
        </div>
        <h1 className="flex flex-wrap items-end gap-x-4 font-lux text-lux-cream">
          <span
            style={enterDelay(CATALOG_ENTRANCE.title)}
            className={cn(
              "text-[40px] leading-[1.1] font-light sm:text-[52px]",
              styles.rise,
              styles.riseLarge
            )}
          >
            {title}
          </span>{" "}
          <span
            style={enterDelay(CATALOG_ENTRANCE.accent)}
            className={cn(
              "text-[42px] leading-[1.1] font-medium text-lux-gold italic sm:text-[54px]",
              styles.rise,
              styles.riseLarge
            )}
          >
            {accent}
          </span>
        </h1>
      </div>
      <div className={styles.rise} style={enterDelay(CATALOG_ENTRANCE.count)}>
        {count}
      </div>
    </header>
  )
}

// Le compteur de l'en-tête (`OLBEH`) : le nombre en grand (Cormorant, or), son unité, puis une précision facultative
// (« dont 28 disponibles » sur `/properties`, rien sur `/decorators`). Avant les premières données (préchargement raté),
// des barres à leur place : l'en-tête ne saute pas à leur arrivée.
//
// Pas de région `aria-live` ici : le pied de liste (`CatalogScrollStatus`) annonce déjà les résultats.
//
// **Quand les totaux changent** (d'autres filtres), le nombre est remonté (`key`) et monte de 8 px en fondu, puis la
// précision fond à sa suite : un changement discret, sans compte à rebours ni chiffres qui défilent. Le texte est là en
// entier dès le premier instant (seule l'opacité bouge), et rien n'est annoncé : il n'y a pas de région vivante. Les
// premiers totaux, arrivés avec la page, entrent avec la cascade de l'en-tête.
export function CatalogCount({
  total,
  unit,
  detail,
  ready,
}: {
  total: number
  // L'unité accordée au total : « biens », « décorateur ».
  unit: string
  detail?: string
  ready: boolean
}) {
  const version = useChangeVersion(`${ready}:${total}:${detail ?? ""}`)
  const changed = version > 0

  if (!ready) {
    return (
      <div aria-hidden className="flex flex-col gap-2 lg:items-end">
        <div className="h-10 w-28 animate-pulse rounded-xs bg-lux-surface-1 motion-reduce:animate-none" />
        {detail !== undefined && (
          <div className="h-3.5 w-36 animate-pulse rounded-xs bg-lux-surface-1 motion-reduce:animate-none" />
        )}
      </div>
    )
  }

  return (
    // Lu d'un seul tenant : « 41 biens dont 28 disponibles ».
    <p className="flex flex-col gap-1.5 lg:items-end lg:pb-2 lg:text-right">
      <span className="flex items-baseline gap-2.5 lg:justify-end">
        <span
          key={version}
          data-catalog-count
          className={cn(
            "font-lux text-[44px] leading-none font-light text-lux-gold tabular-nums",
            changed && styles.countChange
          )}
        >
          {total}
        </span>{" "}
        <span className="font-lux-body text-[11px] tracking-[0.32em] text-lux-text-soft uppercase">
          {unit}
        </span>
      </span>{" "}
      {detail !== undefined && (
        <span
          key={version}
          style={changed ? enterDelay(COUNT_DETAIL_DELAY) : undefined}
          className={cn(
            "font-lux-body text-[12.5px] text-lux-muted",
            changed && styles.fadeIn
          )}
        >
          {detail}
        </span>
      )}
    </p>
  )
}
