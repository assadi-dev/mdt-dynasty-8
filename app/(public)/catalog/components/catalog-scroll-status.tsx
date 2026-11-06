"use client"

import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { useInfiniteSentinel } from "@/hooks/use-infinite-sentinel"

import { useChangeVersion } from "../hooks/use-change-version"
import styles from "./catalog-motion.module.css"

// Les textes du pied de liste, propres à chaque page (`CATALOG.properties.status`, `CATALOG.decoratorsPage.status`).
export type CatalogScrollStatusTexts = {
  loaded: (loaded: number, total: number) => string
  all: (total: number) => string
  loading: string
  nextError: string
  retry: string
}

// Le pied de liste (`GUmzs` « Scroll Status », maquette `cD4Ck`) : **pas de boutons de pagination**, un compteur. Il est
// aussi le repère du défilement infini (`useInfiniteSentinel`, réutilisé tel quel) : arrivé à 400 px de l'écran, il
// demande la page suivante (`onLoadMore`), sauf pendant qu'une page arrive, quand il n'y en a plus ou après un échec.
//
// Un `status` : une technologie d'assistance annonce « 12 biens affichés sur 41 », puis « Les 41 biens sont affichés ».
// Si la page suivante échoue, les cartes déjà là restent et le pied de liste propose de la redemander. Un filet or de
// chaque côté du texte (le langage de l'eyebrow).
//
// **Quand le texte change** (« 12 biens affichés sur 41 » → « Chargement… » → « Les 41 biens sont affichés »), il est
// remonté (`key`) et entre en fondu (0,35 s) ; le premier texte, arrivé avec la page, ne s'anime pas. La région `status`
// reste la même : elle annonce le nouveau texte comme avant, une fois.
export function CatalogScrollStatus({
  texts,
  loaded,
  total,
  hasNextPage,
  isFetchingNextPage,
  isNextPageError,
  onLoadMore,
}: {
  texts: CatalogScrollStatusTexts
  loaded: number
  total: number
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isNextPageError: boolean
  onLoadMore: () => void
}) {
  const sentinel = useInfiniteSentinel({
    enabled: hasNextPage && !isFetchingNextPage && !isNextPageError,
    onReach: onLoadMore,
    watch: loaded,
  })

  const text = isNextPageError
    ? null
    : isFetchingNextPage
      ? texts.loading
      : hasNextPage
        ? texts.loaded(loaded, total)
        : texts.all(total)
  const version = useChangeVersion(text ?? texts.nextError)
  const changed = version > 0 ? styles.fadeIn : undefined

  return (
    <div
      ref={sentinel}
      role="status"
      data-catalog-status
      className="flex items-center justify-center gap-4 pt-4 font-lux-body text-[12px] tracking-[0.08em] text-lux-text-dim"
    >
      <span aria-hidden className="h-px w-11 bg-lux-gold/40" />
      {text === null ? (
        <span
          key={version}
          className={cn(
            "flex flex-wrap items-center justify-center gap-x-2",
            changed
          )}
        >
          {texts.nextError}
          <Button
            type="button"
            variant="link"
            onClick={onLoadMore}
            className="h-auto p-0 font-lux-body text-[12px] text-lux-gold"
          >
            {texts.retry}
          </Button>
        </span>
      ) : (
        <span key={version} className={cn("tabular-nums", changed)}>
          {text}
        </span>
      )}
      <span aria-hidden className="h-px w-11 bg-lux-gold/40" />
    </div>
  )
}
