"use client"

import { RevealOnView } from "@/app/(public)/catalog/components/reveal-on-view"
import { SectionHeader } from "@/app/(public)/catalog/components/section-header"
import { ListError } from "@/components/shared/ListStates/list-states"
import { CATALOG } from "@/constants/catalog"

import { useFetchGallery } from "../../hooks/use-fetch-gallery"
import { useFetchVisiblePropertyCategories } from "../../hooks/use-fetch-visible-property-categories"
import { useFetchVisiblePropertyTypes } from "../../hooks/use-fetch-visible-property-types"
import { GalleryCategoryBlock } from "./gallery-category"
import { GalleryEmpty } from "./gallery-empty"
import { GalleryFiltersBar } from "./gallery-filters-bar"
import { GallerySkeleton } from "./gallery-skeleton"

// Écart entre l'eyebrow, les deux moitiés du titre, puis le bouton « Filtres » (il entre en fondu, cf.
// `GalleryFiltersBar`) : le même rythme que celui de la Sélection, où l'ordre se lit.
const CASCADE_STAGGER = 0.15
const TRIGGER_AT = 0.7

// Le contenu de la section « Explorer par Catégorie » (maquette `WMevK`) : l'en-tête et sa barre de filtres, puis une
// rangée par catégorie. Les catégories viennent du hook `useFetchGallery` (la galerie publiée par le back-office ; le contenu ne sait pas
// si elle est réelle ou fictive, cf. `USE_GALLERY_MOCK`), les choix des filtres « Type de bien » et « Catégorie » de `useFetchVisiblePropertyTypes` et
// `useFetchVisiblePropertyCategories` (lus en base). On l'utilise par `GallerySection`, qui précharge les trois et
// peut la désactiver.
//
// Les filtres, regroupés dans un menu, ne filtrent pas la galerie : ils mènent à `/properties` (cf.
// `GalleryFiltersBar`). Le bouton est donc toujours là, même sans catégorie à montrer ; et sans type ni catégorie
// visible (ou si leur lecture rate), chaque liste n'a que son choix « tous ».
//
// - **Chargement** : le squelette des catégories (rare : la section précharge la galerie côté serveur) ;
// - **Erreur** (rien en cache) : le message et « Réessayer » ; une erreur de relecture garde les cartes affichées ;
// - **Aucune catégorie** : l'état vide (`GalleryEmpty`), sous l'en-tête et la barre.
export function GalleryContent() {
  const { data, isPending, isError, refetch } = useFetchGallery()
  const { data: types = [] } = useFetchVisiblePropertyTypes()
  const { data: categories = [] } = useFetchVisiblePropertyCategories()

  return (
    <section
      id={CATALOG.gallery.id}
      aria-busy={isPending}
      className="scroll-mt-24 bg-lux-ink-deep py-20 lg:pt-26 lg:pb-27.5"
    >
      <div className="mx-auto flex w-full max-w-360 flex-col gap-11 px-6 md:px-10 xl:px-16">
        <RevealOnView
          stagger={CASCADE_STAGGER}
          triggerAt={TRIGGER_AT}
          className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between"
        >
          <SectionHeader
            align="start"
            eyebrow={CATALOG.gallery.eyebrow}
            title={CATALOG.gallery.title}
            accent={CATALOG.gallery.accent}
          />
          <GalleryFiltersBar types={types} categories={categories} />
        </RevealOnView>

        {data ? (
          data.length === 0 ? (
            <GalleryEmpty />
          ) : (
            <div className="flex flex-col gap-14.5">
              {data.map((category, index) => (
                <GalleryCategoryBlock
                  key={category.id}
                  category={category}
                  rank={index + 1}
                />
              ))}
            </div>
          )
        ) : isError ? (
          <ListError onRetry={() => void refetch()} />
        ) : (
          <GallerySkeleton />
        )}
      </div>
    </section>
  )
}
