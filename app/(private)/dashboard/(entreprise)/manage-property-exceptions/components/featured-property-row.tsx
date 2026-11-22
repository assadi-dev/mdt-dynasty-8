"use client"

import { cn } from "cn"
import {
  ChevronDownIcon,
  ChevronUpIcon,
  GripVerticalIcon,
  XIcon,
} from "lucide-react"

import { PropertyCover } from "@/components/shared/Properties/property-cover"
import { FEATURED_PROPERTY } from "@/constants/featured-property"

import type { FeaturedDraftProperty } from "../types/featured-properties"

const text = FEATURED_PROPERTY.order

const MOVE_BUTTON =
  "grid h-[18px] w-[22px] place-items-center rounded-[5px] bg-foreground/6 text-foreground outline-none transition-colors hover:bg-foreground/12 focus-visible:shadow-lux-focus disabled:cursor-default disabled:bg-transparent disabled:opacity-30"

const TAG =
  "rounded-full px-1.5 py-px text-[10px] font-semibold whitespace-nowrap"

// Une ligne de « Ordre d'affichage » (mêmes règles que les catégories de la page Catalogue) : la poignée, le rang, la
// couverture, le nom et sa place sur le site, les flèches, la croix.
//
// C'est l'élément que Swapy déplace (`data-swapy-item`) : seule la poignée lance le glissement. **Toutes les lignes ont la
// même structure** : Swapy associe les éléments par rang pendant son animation et lève (`offsetWidth`) s'il en manque un ;
// les pastilles restent donc dans le DOM, masquées (`hidden`). Glissée, la ligne reste opaque, seule une ombre la distingue :
// son voile semi-transparent, mélangé d'avance au fond de la carte, ne laisse pas voir les lignes qu'elle survole.
export function FeaturedPropertyRow({
  property,
  rank,
  sitePosition,
  canEdit,
  isFirst,
  isLast,
  onMove,
  onRemove,
}: {
  property: FeaturedDraftProperty
  rank: number
  // Sa place sur le site : 1 pour la grande carte, `null` s'il n'y est pas montré.
  sitePosition: number | null
  canEdit: boolean
  isFirst: boolean
  isLast: boolean
  onMove: (offset: number) => void
  onRemove: () => void
}) {
  const place =
    sitePosition === null
      ? text.hidden
      : sitePosition === 1
        ? text.hero
        : text.thumbnail

  return (
    <div data-swapy-item={property.id} className="group/item size-full">
      <div className="flex items-center gap-2 rounded-[10px] border border-foreground/12 bg-foreground/8 py-2 pr-2 pl-2 transition-colors group-data-[swapy-dragging]/item:bg-[color-mix(in_oklab,var(--foreground)_8%,var(--card))] group-data-[swapy-dragging]/item:shadow-lg">
        <span
          data-swapy-handle={canEdit ? "" : undefined}
          title={text.dragHandle(property.name)}
          aria-hidden="true"
          className={cn(
            "grid size-[15px] shrink-0 cursor-grab touch-manipulation place-items-center text-muted-foreground active:cursor-grabbing",
            !canEdit && "invisible"
          )}
        >
          <GripVerticalIcon className="size-[15px]" />
        </span>

        <span
          aria-hidden="true"
          className="w-5 shrink-0 font-lux text-lg leading-none text-gold"
        >
          {String(rank).padStart(2, "0")}
        </span>

        <PropertyCover
          url={property.coverUrl}
          offline={!property.isOnline}
          className="h-[34px] w-[48px] rounded-md"
        />

        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[13px] font-semibold text-foreground">
            {property.name}
          </span>
          <span className="flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
            <span>{place}</span>
            <span
              className={cn(
                TAG,
                "bg-foreground/10 text-foreground",
                property.isOnline && "hidden"
              )}
            >
              {text.offline}
            </span>
            <span
              className={cn(
                TAG,
                "bg-foreground/10 text-foreground",
                property.coverUrl !== null && "hidden"
              )}
            >
              {text.withoutPhoto}
            </span>
            <span
              className={cn(
                TAG,
                "bg-primary/20 text-gold-soft",
                property.isAvailable && "hidden"
              )}
            >
              {text.unavailable}
            </span>
          </span>
        </span>

        <span
          data-swapy-no-drag
          className={cn(
            "flex shrink-0 items-center gap-1.5",
            !canEdit && "invisible"
          )}
        >
          <span className="flex flex-col gap-0.5">
            <button
              type="button"
              aria-label={text.moveUp(property.name)}
              disabled={!canEdit || isFirst}
              onClick={() => onMove(-1)}
              className={MOVE_BUTTON}
            >
              <ChevronUpIcon aria-hidden="true" className="size-[13px]" />
            </button>
            <button
              type="button"
              aria-label={text.moveDown(property.name)}
              disabled={!canEdit || isLast}
              onClick={() => onMove(1)}
              className={MOVE_BUTTON}
            >
              <ChevronDownIcon aria-hidden="true" className="size-[13px]" />
            </button>
          </span>
          <button
            type="button"
            aria-label={text.remove(property.name)}
            disabled={!canEdit}
            onClick={onRemove}
            className="grid size-7 place-items-center rounded-[7px] border border-foreground/12 text-muted-foreground transition-colors outline-none hover:bg-foreground/8 hover:text-foreground focus-visible:shadow-lux-focus"
          >
            <XIcon aria-hidden="true" className="size-3.5" />
          </button>
        </span>
      </div>
    </div>
  )
}
