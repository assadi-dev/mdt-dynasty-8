"use client"

import { cn } from "cn"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  GripVerticalIcon,
  XIcon,
} from "lucide-react"

import { PropertyCover } from "@/components/shared/Properties/property-cover"
import { GALLERY } from "@/constants/gallery"

import type { GalleryDraftProperty } from "../types/gallery"

const OVERLAY_BUTTON =
  "grid place-items-center text-lux-cream outline-none transition-colors focus-visible:shadow-lux-focus"

// Un bien placé dans la catégorie (maquette `Y69r3`, « Slot 1 ») : sa couverture sous un voile, la pastille de
// position (poignée de glissement) en haut à gauche, la croix qui le retire en haut à droite, les flèches ‹ › pour
// l'avancer ou le reculer en bas à droite, et son nom (Cormorant) dessous. Un bien passé hors ligne depuis garde sa
// place, grisé et signalé : l'accueil ne le montre pas.
//
// C'est l'élément que Swapy déplace (`data-swapy-item`) : seule la pastille lance le glissement.
export function GalleryPropertySlot({
  property,
  rank,
  isFirst,
  isLast,
  canEdit,
  onRemove,
  onMove,
}: {
  property: GalleryDraftProperty
  rank: number
  isFirst: boolean
  isLast: boolean
  canEdit: boolean
  onRemove: () => void
  onMove: (offset: number) => void
}) {
  const text = GALLERY.editor

  return (
    <div data-swapy-item={property.id} className="group/item size-full">
      <article
        aria-label={property.name}
        className="flex size-full flex-col overflow-hidden rounded-[9px] border border-lux-gold/35 bg-lux-surface-3 group-data-[swapy-dragging]/item:opacity-60 group-data-[swapy-dragging]/item:shadow-lg"
      >
        <div className="relative min-h-[120px] flex-1">
          <PropertyCover
            url={property.coverUrl}
            offline={!property.isOnline}
            className="h-full w-full rounded-none border-0"
          />
          <div className="absolute inset-0 flex flex-col justify-between p-[7px]">
            <div className="flex items-center justify-between">
              <span
                data-swapy-handle={canEdit ? "" : undefined}
                title={
                  canEdit ? text.dragHandle(property.name, rank) : undefined
                }
                className={cn(
                  "flex h-5 items-center gap-[3px] rounded-full bg-lux-gold pr-[7px] pl-[5px] text-[10.5px] font-bold text-lux-ink",
                  canEdit &&
                    "cursor-grab touch-manipulation active:cursor-grabbing"
                )}
              >
                {canEdit ? (
                  <GripVerticalIcon aria-hidden="true" className="size-2.5" />
                ) : null}
                <span aria-hidden={canEdit ? undefined : "true"}>{rank}</span>
              </span>
              {canEdit ? (
                <button
                  type="button"
                  data-swapy-no-drag
                  aria-label={text.remove(property.name)}
                  onClick={onRemove}
                  className={cn(
                    OVERLAY_BUTTON,
                    "size-5 rounded-full bg-lux-ink/70 hover:bg-lux-ink"
                  )}
                >
                  <XIcon aria-hidden="true" className="size-[11px]" />
                </button>
              ) : null}
            </div>

            <div className="flex items-end justify-between gap-1">
              {property.isOnline ? (
                <span />
              ) : (
                <span className="rounded-full bg-lux-ink/80 px-2 py-0.5 text-[10px] font-semibold text-lux-alert-soft">
                  {text.offline}
                </span>
              )}
              {canEdit ? (
                <span
                  data-swapy-no-drag
                  className="flex gap-px rounded-md bg-lux-ink/70 p-px"
                >
                  <button
                    type="button"
                    aria-label={text.moveLeft(property.name)}
                    disabled={isFirst}
                    onClick={() => onMove(-1)}
                    className={cn(
                      OVERLAY_BUTTON,
                      "h-[18px] w-5 rounded-[5px] hover:bg-lux-cream/12 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
                    )}
                  >
                    <ChevronLeftIcon
                      aria-hidden="true"
                      className="size-[11px]"
                    />
                  </button>
                  <button
                    type="button"
                    aria-label={text.moveRight(property.name)}
                    disabled={isLast}
                    onClick={() => onMove(1)}
                    className={cn(
                      OVERLAY_BUTTON,
                      "h-[18px] w-5 rounded-[5px] hover:bg-lux-cream/12 disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
                    )}
                  >
                    <ChevronRightIcon
                      aria-hidden="true"
                      className="size-[11px]"
                    />
                  </button>
                </span>
              ) : null}
            </div>
          </div>
        </div>
        <div className="flex h-[34px] shrink-0 items-center px-[9px]">
          <h3 className="truncate font-lux text-[13.5px] leading-none font-medium text-lux-cream">
            {property.name}
          </h3>
        </div>
      </article>
    </div>
  )
}
