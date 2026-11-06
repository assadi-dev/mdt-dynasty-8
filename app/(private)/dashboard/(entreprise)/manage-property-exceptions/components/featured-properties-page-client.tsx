"use client"

import { cn } from "cn"
import { SendIcon } from "lucide-react"

import LoaderSpinner from "@/components/shared/Icons/LoaderSpinner"
import { ListError } from "@/components/shared/ListStates/list-states"
import { Reveal, RevealItem } from "@/components/shared/Motion/reveal"
import { SCROLL_AREA } from "@/components/shared/SegmentBar/segment-bar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { FEATURED_PROPERTY } from "@/constants/featured-property"

import { useFeaturedPropertiesDraft } from "../hooks/use-featured-properties-draft"
import { useFeaturedPropertiesMutation } from "../hooks/use-featured-properties-mutation"
import { useFetchManagedFeaturedProperties } from "../hooks/use-fetch-managed-featured-properties"
import { toPublishDto } from "../services/featured-properties.utils"
import type { FeaturedPropertiesAbilities } from "../types/featured-properties"
import { FeaturedPropertiesOrder } from "./featured-properties-order"
import { FeaturedPropertiesPicker } from "./featured-properties-picker"
import { FeaturedPropertiesPreview } from "./featured-properties-preview"

const text = FEATURED_PROPERTY.publish

// Dès `lg`, la page tient dans la hauteur de l'écran, comme la page Catalogue : l'écran moins la topbar et les marges du
// shell (8 rem), avec un plancher. Ce qui dépasse défile dans la carte qui le contient, jamais sur la page. Sous `lg`, les
// colonnes s'empilent et la page défile.
const PAGE_HEIGHT = "lg:h-[calc(100svh-8rem)] lg:min-h-[30rem]"
const COLUMNS =
  "grid gap-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:grid-rows-[minmax(0,1fr)]"

// La page « Biens d'exception » (maquette `St06k`, `maquette/decisions/bo-biens-exception.md`) : à gauche les biens à choisir,
// à droite l'aperçu de la section, l'ordre d'affichage et « Publier ». Tout se fait sur un **brouillon**
// (`useFeaturedPropertiesDraft`) : rien n'est visible sur le site avant « Publier » (`PATCH /api/v1/featured-properties`, la
// liste entière en une transaction). Sans `manage-property-exceptions:update`, seule la colonne de droite se lit.
export function FeaturedPropertiesPageClient({
  abilities,
}: {
  abilities: FeaturedPropertiesAbilities
}) {
  const saved = useFetchManagedFeaturedProperties()
  const { publish } = useFeaturedPropertiesMutation()
  const { draft, isDirty, dispatch, reset } = useFeaturedPropertiesDraft(
    saved.data
  )

  if (saved.isPending) {
    return (
      <div aria-busy="true" className={cn(COLUMNS, PAGE_HEIGHT)}>
        <Skeleton className="min-h-[420px] rounded-xl" />
        <Skeleton className="min-h-[420px] rounded-xl" />
      </div>
    )
  }
  if (saved.isError) {
    return <ListError onRetry={() => void saved.refetch()} />
  }

  return (
    <Reveal className={PAGE_HEIGHT}>
      <RevealItem
        className={cn(
          COLUMNS,
          "lg:h-full",
          !abilities.canUpdate && "lg:grid-cols-[minmax(0,560px)]"
        )}
      >
        {abilities.canUpdate ? (
          <FeaturedPropertiesPicker draft={draft} dispatch={dispatch} />
        ) : null}

        <div className="flex min-w-0 flex-col gap-[18px] rounded-xl border border-lux-cream/12 bg-lux-surface-1 p-5 lg:min-h-0">
          <div className={cn("flex flex-1 flex-col gap-[18px]", SCROLL_AREA)}>
            <FeaturedPropertiesPreview draft={draft} />
            <FeaturedPropertiesOrder
              draft={draft}
              canEdit={abilities.canUpdate}
              dispatch={dispatch}
            />
          </div>

          {abilities.canUpdate ? (
            <div className="flex items-center justify-between gap-3 border-t border-lux-cream/12 pt-3.5">
              <p
                aria-live="polite"
                className="flex items-center gap-2 text-[12px] font-semibold text-lux-cream"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    isDirty ? "bg-lux-gold" : "bg-lux-text-dim"
                  )}
                />
                {isDirty ? text.dirty : text.clean}
              </p>
              <Button
                type="button"
                disabled={!isDirty || publish.isPending}
                onClick={() =>
                  publish.mutate(toPublishDto(draft), { onSuccess: reset })
                }
                className="h-[38px] gap-2 rounded-[10px] px-4 text-[12.5px] font-bold"
              >
                {publish.isPending ? (
                  <LoaderSpinner />
                ) : (
                  <SendIcon aria-hidden="true" className="size-3.5" />
                )}
                {publish.isPending ? text.pending : text.submit}
              </Button>
            </div>
          ) : null}
        </div>
      </RevealItem>
    </Reveal>
  )
}
