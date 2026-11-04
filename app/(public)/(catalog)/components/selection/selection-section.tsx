"use client"

import { RevealItem } from "@/components/shared/Motion/reveal"
import { ListError } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"

import { RevealOnView } from "@/app/(public)/catalog/components/reveal-on-view"
import { SectionHeader } from "@/app/(public)/catalog/components/section-header"
import { VISIBLE_WITHOUT_JS } from "@/app/(public)/catalog/lib/visible-without-js"

import { useFetchFeaturedProperties } from "../../hooks/use-fetch-featured-properties"
import { FeaturedMosaic } from "./featured-mosaic"
import { SelectionSkeleton } from "./selection-skeleton"

// Écart entre deux éléments de la cascade (l'en-tête, puis les cinq cartes dans l'ordre du back-office ; chacun est
// `staggered`, sans quoi ils entreraient tous ensemble). À 0,07 s (le défaut de `Reveal`), les cartes se suivent
// trop vite pour que l'ordre se lise ; à 0,15 s, il se lit, et la dernière carte part 0,6 s après la grande (posée
// environ 1,3 s après l'entrée de la section à l'écran), sans faire attendre.
const CASCADE_STAGGER = 0.15

// « Nos Biens d'Exception » (maquette `M7QSV4`) : la mosaïque des cinq biens mis en avant depuis le back-office.
// Les biens viennent du hook `useFetchFeaturedProperties`, sans que la section sache s'ils sont fictifs ou réels.
//
// - **Chargement** : le squelette de la mosaïque (rare : la page précharge les biens côté serveur) ;
// - **Erreur** (rien en cache) : le message et « Réessayer » ; une erreur de relecture garde les biens affichés ;
// - **Aucun bien d'exception** : la section disparaît, un en-tête sans rien dessous n'a pas de sens.
export function SelectionSection() {
  const { data, isPending, isError, refetch } = useFetchFeaturedProperties()

  if (data?.length === 0) return null

  return (
    <section
      id={CATALOG.selection.id}
      aria-busy={isPending}
      className="scroll-mt-24 bg-lux-ink py-20 lg:pt-26 lg:pb-27.5"
    >
      <RevealOnView
        stagger={CASCADE_STAGGER}
        className="mx-auto flex w-full max-w-360 flex-col gap-14.5 px-6 md:px-10 xl:px-16"
      >
        <RevealItem staggered className={VISIBLE_WITHOUT_JS}>
          <SectionHeader
            eyebrow={CATALOG.selection.eyebrow}
            title={CATALOG.selection.title}
            accent={CATALOG.selection.accent}
            subtitle={CATALOG.selection.subtitle}
          />
        </RevealItem>

        {data ? (
          <FeaturedMosaic properties={data} />
        ) : isError ? (
          <ListError onRetry={() => void refetch()} />
        ) : (
          <SelectionSkeleton />
        )}
      </RevealOnView>
    </section>
  )
}
