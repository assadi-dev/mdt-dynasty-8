"use client"

import { cn } from "cn"
import { HomeIcon, LayoutGridIcon, ShapesIcon } from "lucide-react"
import { useId, useMemo, useState } from "react"

import { MenuSelect } from "@/components/shared/Inputs/menu-select"
import { SearchField } from "@/components/shared/Inputs/search-field"
import {
  ListEmpty,
  ListError,
} from "@/components/shared/ListStates/list-states"
import {
  SCROLL_AREA,
  SegmentBar,
} from "@/components/shared/SegmentBar/segment-bar"
import { Skeleton } from "@/components/ui/skeleton"
import { FEATURED_PROPERTY } from "@/constants/featured-property"
import {
  FEATURED_PROPERTIES_MAX,
  type FeaturedPropertyFilter,
} from "@/features/featured-properties/dto/schema"

import { useFetchFeaturedPropertyOptions } from "../hooks/use-fetch-featured-property-options"
import {
  ALL_FILTER,
  filterOptions,
  toDraftProperty,
} from "../services/featured-properties.utils"
import type {
  FeaturedDraft,
  FeaturedDraftAction,
} from "../types/featured-properties"
import { FeaturedPropertyChoice } from "./featured-property-choice"

const text = FEATURED_PROPERTY.picker

// Les cartes gardent le format de la maquette (presque carré : `aspect-square` dans `featured-property-choice.tsx`) : sur un
// écran large, la colonne gagne des colonnes de cartes au lieu d'élargir des cartes de hauteur fixe, qui deviendraient plates.
//
// **Deux tailles, validées le 06/11/2026** : sur **mobile** (sous `sm`, 640 px), 2 colonnes, soit environ 150 px par carte ;
// dès `sm`, des colonnes de **180 px au moins** (200 px environ sur un écran de bureau). Ces 150 px sont jugés bons sur mobile
// mais trop petits sur un grand écran : ne pas les y étendre.
const GRID =
  "grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]"

const toItems = (all: string, filters: FeaturedPropertyFilter[] = []) => [
  { value: ALL_FILTER, label: all },
  ...filters.map(({ id, name }) => ({ value: id, label: name })),
]

// La colonne de gauche (maquette `St06k`) : les filtres par catégorie et par type (visibles seulement), la recherche, le
// nombre de biens, « Sélection 3/5 » et la grille des biens en ligne. Cliquer une carte l'ajoute à la suite ou la retire
// du brouillon. Les filtres ne concernent que cette colonne : ils se perdent au rechargement, comme le brouillon.
export function FeaturedPropertiesPicker({
  draft,
  dispatch,
}: {
  draft: FeaturedDraft
  dispatch: (action: FeaturedDraftAction) => void
}) {
  const titleId = useId()
  const { data, isPending, isError, refetch } =
    useFetchFeaturedPropertyOptions()
  const [categoryId, setCategoryId] = useState(ALL_FILTER)
  const [typeId, setTypeId] = useState(ALL_FILTER)
  const [search, setSearch] = useState("")

  const properties = useMemo(
    () => filterOptions(data?.properties ?? [], { categoryId, typeId, search }),
    [data, categoryId, typeId, search]
  )

  const isFull = draft.length >= FEATURED_PROPERTIES_MAX

  return (
    <section
      aria-labelledby={titleId}
      className="flex min-w-0 flex-col gap-3.5 rounded-xl border border-foreground/12 bg-card p-5 lg:min-h-0"
    >
      <h2 id={titleId} className="text-sm font-bold text-foreground">
        {text.title}
      </h2>

      <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-center">
        <MenuSelect
          label={text.categoryFilter}
          icon={LayoutGridIcon}
          items={toItems(text.allCategories, data?.categories)}
          value={categoryId}
          onValueChange={setCategoryId}
          className="w-full md:w-[180px]"
        />
        <MenuSelect
          label={text.typeFilter}
          icon={ShapesIcon}
          items={toItems(text.allTypes, data?.types)}
          value={typeId}
          onValueChange={setTypeId}
          className="w-full md:w-[170px]"
        />
        <SearchField
          value={search}
          onChange={setSearch}
          label={text.searchLabel}
          placeholder={text.search}
          className="md:min-w-[180px] md:flex-1"
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span
          aria-live="polite"
          className="rounded-full bg-foreground/6 px-2.5 py-1 text-[11.5px] font-semibold text-muted-foreground"
        >
          {text.count(properties.length)}
        </span>
        <div className="flex min-w-[200px] flex-1 items-center gap-2.5">
          <span className="text-[11.5px] font-semibold text-muted-foreground">
            {text.selection}
          </span>
          <SegmentBar
            total={FEATURED_PROPERTIES_MAX}
            filled={draft.length}
            label={text.progress(draft.length)}
            className="flex-1 gap-1"
          />
          <span className="text-xs font-bold text-gold">
            {text.counter(draft.length)}
          </span>
        </div>
      </div>

      <div className={cn("flex-1", SCROLL_AREA)}>
        {isPending ? (
          <div aria-busy="true" className={GRID}>
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="aspect-square rounded-[10px]" />
            ))}
          </div>
        ) : isError ? (
          <ListError onRetry={() => void refetch()} />
        ) : properties.length === 0 ? (
          <ListEmpty
            icon={HomeIcon}
            title={text.empty.title}
            description={text.empty.description}
          />
        ) : (
          <ul aria-label={text.gridLabel} className={GRID}>
            {properties.map((property) => {
              const index = draft.findIndex(({ id }) => id === property.id)
              return (
                <li key={property.id}>
                  <FeaturedPropertyChoice
                    property={property}
                    rank={index < 0 ? null : index + 1}
                    isFull={isFull}
                    onToggle={() =>
                      dispatch(
                        index < 0
                          ? { type: "add", property: toDraftProperty(property) }
                          : { type: "remove", id: property.id }
                      )
                    }
                  />
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </section>
  )
}
