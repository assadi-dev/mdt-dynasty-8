"use client"

import { RevealOnView } from "@/app/(public)/catalog/components/reveal-on-view"
import { SectionHeader } from "@/app/(public)/catalog/components/section-header"
import { ListError } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"

import { useFetchFeaturedProperties } from "../../hooks/use-fetch-featured-properties"
import { FeaturedMosaic } from "./featured-mosaic"
import { SelectionSkeleton } from "./selection-skeleton"

// Écart entre deux éléments de la cascade : les quatre de l'en-tête (eyebrow, les deux moitiés du titre, sous-titre),
// puis les cinq cartes dans l'ordre du back-office ; chacun est `staggered`, sans quoi ils entreraient tous ensemble.
// À 0,07 s (le défaut de `Reveal`), les éléments se suivent trop vite pour que l'ordre se lise ; à 0,15 s, il se lit.
// La première carte part 0,6 s après l'eyebrow, la dernière 1,2 s (posée environ 1,8 s après le départ de la
// cascade) : le texte se lit d'abord, les cartes suivent pendant que l'on défile.
const CASCADE_STAGGER = 0.15

// La cascade part quand le texte « Notre sélection » (le haut de la section) atteint 60 % de la hauteur de l'écran,
// mesurés depuis le haut. Plus bas (le réglage par défaut, 85 %), la cascade se jouerait avant que les cartes, 300 px
// sous ce texte, n'entrent dans l'écran : on ne verrait que le résultat. À 60 %, la première carte est déjà à l'écran
// quand elle part, sur un écran de bureau comme sur un téléphone, et les suivantes entrent pendant que l'on défile.
const TRIGGER_AT = 0.6

// Le contenu de la section « Nos Biens d'Exception » (maquette `M7QSV4`) : l'en-tête et la mosaïque des cinq biens
// mis en avant depuis le back-office. Les biens viennent du hook `useFetchFeaturedProperties`, sans que le contenu
// sache s'ils sont fictifs ou réels. On l'utilise par `SelectionSection`, qui le précharge et peut le désactiver.
//
// - **Chargement** : le squelette de la mosaïque (rare : la section précharge les biens côté serveur) ;
// - **Erreur** (rien en cache) : le message et « Réessayer » ; une erreur de relecture garde les biens affichés ;
// - **Aucun bien d'exception** : la section disparaît, un en-tête sans rien dessous n'a pas de sens ;
// - **Mobile** (11/11/2026) : la section est **masquée sous `sm`** (`hidden sm:block`), visible dès `sm`. Un masquage CSS, la
//   page reste la même pour tous : les photos de la mosaïque, en chargement différé, ne se téléchargent pas tant que la
//   section est cachée, et rien ne mène à son ancre (`#selection`) depuis la navbar ni le Hero.
export function SelectionContent() {
  const { data, isPending, isError, refetch } = useFetchFeaturedProperties()

  if (data?.length === 0) return null

  return (
    <section
      id={CATALOG.selection.id}
      aria-busy={isPending}
      className="hidden scroll-mt-24 bg-background py-20 sm:block lg:pt-26 lg:pb-27.5"
    >
      <RevealOnView
        stagger={CASCADE_STAGGER}
        triggerAt={TRIGGER_AT}
        className="mx-auto flex w-full max-w-360 flex-col gap-14.5 px-6 md:px-10 xl:px-16"
      >
        <SectionHeader
          eyebrow={CATALOG.selection.eyebrow}
          title={CATALOG.selection.title}
          accent={CATALOG.selection.accent}
          subtitle={CATALOG.selection.subtitle}
        />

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
