"use client"

import { useMemo, useState } from "react"

import { RevealOnView } from "@/app/(public)/catalog/components/reveal-on-view"
import { SectionHeader } from "@/app/(public)/catalog/components/section-header"
import { VISIBLE_WITHOUT_JS } from "@/app/(public)/catalog/lib/visible-without-js"
import { ListError } from "@/components/shared/ListStates/list-states"
import { RevealItem } from "@/components/shared/Motion/reveal"
import { CATALOG } from "@/constants/catalog"

import { useFetchGallery } from "../../hooks/use-fetch-gallery"
import {
  EMPTY_GALLERY_FILTERS,
  isGalleryFiltered,
  toGalleryQuery,
} from "../../services/gallery.utils"
import { GalleryCategoryBlock } from "./gallery-category"
import { GalleryEmpty } from "./gallery-empty"
import { GalleryFiltersBar } from "./gallery-filters-bar"
import { GallerySkeleton } from "./gallery-skeleton"

// Écart entre l'eyebrow, les deux moitiés du titre et la barre de filtres de l'en-tête : le même rythme que celui de la
// Sélection, où l'ordre se lit.
const CASCADE_STAGGER = 0.15
const TRIGGER_AT = 0.7
const FILTERS_FROM = { y: 12 }

// Le contenu de la section « Explorer par Catégorie » (maquette `WMevK`) : l'en-tête et sa barre de filtres, puis une
// rangée par catégorie. Les catégories viennent du hook `useFetchGallery`, sans que le contenu sache si elles sont
// fictives ou réelles. On l'utilise par `GallerySection`, qui le précharge et peut le désactiver.
//
// - **Chargement** : le squelette des catégories (rare : la section précharge la galerie côté serveur) ;
// - **Erreur** (rien en cache) : le message et « Réessayer » ; une erreur de relecture garde les cartes affichées ;
// - **Aucune catégorie** : l'état vide (`GalleryEmpty`), sans barre de filtres puisqu'il n'y a rien à filtrer ;
// - **Aucun bien ne correspond aux filtres** : l'état vide aussi, la barre reste et « Réinitialiser » la remet à zéro ;
// - **Nouveaux filtres** : les cartes restent, atténuées, le temps de la lecture.
export function GalleryContent() {
  // Le brouillon suit la saisie, `applied` ce que « Valider » a envoyé : la galerie ne se relit pas à chaque lettre.
  const [draft, setDraft] = useState(EMPTY_GALLERY_FILTERS)
  const [applied, setApplied] = useState(EMPTY_GALLERY_FILTERS)
  const query = useMemo(() => toGalleryQuery(applied), [applied])
  const filtered = isGalleryFiltered(query)

  const { data, isPending, isError, isPlaceholderData, refetch } =
    useFetchGallery(query)
  // Les choix de la liste « Catégorie » sont toujours toutes les catégories, même quand un filtre en cache une : la
  // lecture sans filtre est celle que la section a préchargée (même clé), elle ne coûte aucune requête.
  const { data: everything } = useFetchGallery()
  const categories = everything?.map(({ id, name }) => ({ id, name })) ?? []

  function reset() {
    setDraft(EMPTY_GALLERY_FILTERS)
    setApplied(EMPTY_GALLERY_FILTERS)
  }

  return (
    <section
      id={CATALOG.gallery.id}
      aria-busy={isPending || isPlaceholderData}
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
          {categories.length > 0 && (
            <RevealItem
              staggered
              from={FILTERS_FROM}
              className={VISIBLE_WITHOUT_JS}
            >
              <GalleryFiltersBar
                draft={draft}
                categories={categories}
                onDraftChange={setDraft}
                onSubmit={() => setApplied(draft)}
              />
            </RevealItem>
          )}
        </RevealOnView>

        {data ? (
          data.length === 0 ? (
            <GalleryEmpty filtered={filtered} onReset={reset} />
          ) : (
            <div
              className={
                isPlaceholderData
                  ? "flex flex-col gap-14.5 opacity-60 transition-opacity"
                  : "flex flex-col gap-14.5 transition-opacity"
              }
            >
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
