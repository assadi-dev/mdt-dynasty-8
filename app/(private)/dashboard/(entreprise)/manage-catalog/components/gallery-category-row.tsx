"use client"

import { cn } from "cn"
import {
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  EyeIcon,
  EyeOffIcon,
  GripVerticalIcon,
} from "lucide-react"

import { GALLERY } from "@/constants/gallery"

import type { GalleryDraftCategory } from "../types/gallery"

const MOVE_BUTTON =
  "grid h-[18px] w-[22px] place-items-center rounded-[5px] bg-lux-cream/6 text-lux-cream outline-none transition-colors hover:bg-lux-cream/12 focus-visible:shadow-lux-focus disabled:cursor-default disabled:bg-transparent disabled:opacity-30"

// Une catégorie de la liste de gauche (maquette `Y69r3`) : la poignée de glissement, son rang (« 01 », en Cormorant),
// son nom et « 6 / 10 biens », les flèches pour la monter ou la descendre, l'œil qui la masque sur le site, et un
// chevron sur la catégorie affichée à droite. La ligne entière mène à son éditeur ; les contrôles qui modifient ne sont
// là que pour qui peut modifier la galerie (`canEdit`).
//
// C'est l'élément que Swapy déplace (`data-swapy-item`) : seule la poignée (`data-swapy-handle`) lance le glissement,
// les boutons gardent leur clic.
export function GalleryCategoryRow({
  category,
  rank,
  isFirst,
  isLast,
  isSelected,
  canEdit,
  onSelect,
  onMove,
  onToggleVisibility,
}: {
  category: GalleryDraftCategory
  rank: number
  isFirst: boolean
  isLast: boolean
  isSelected: boolean
  canEdit: boolean
  onSelect: () => void
  onMove: (offset: number) => void
  onToggleVisibility: () => void
}) {
  const text = GALLERY.categories
  const EyeStateIcon = category.isVisible ? EyeIcon : EyeOffIcon

  return (
    <div data-swapy-item={category.id} className="group/item size-full">
      <div
        className={cn(
          "flex items-center gap-2 rounded-[10px] border py-3 pr-2.5 pl-2 transition-colors group-data-[swapy-dragging]/item:shadow-lg",
          // Les fonds sont des voiles semi-transparents sur la carte : pendant le glissement la ligne passe sur les autres
          // et les laisserait voir. Glissée, elle prend la couleur qu'elle a au repos, mais **opaque** (le même voile
          // mélangé d'avance au fond de la carte).
          isSelected
            ? "border-lux-gold bg-lux-gold/24 group-data-[swapy-dragging]/item:bg-[color-mix(in_oklab,var(--color-lux-gold)_24%,var(--color-lux-surface-1))]"
            : "border-lux-cream/12 bg-lux-cream/8 group-data-[swapy-dragging]/item:bg-[color-mix(in_oklab,var(--color-lux-cream)_8%,var(--color-lux-surface-1))]"
        )}
      >
        {canEdit ? (
          <span
            data-swapy-handle
            title={text.dragHandle(category.name)}
            aria-hidden="true"
            className={cn(
              "grid size-[15px] shrink-0 cursor-grab touch-manipulation place-items-center active:cursor-grabbing",
              isSelected ? "text-lux-gold" : "text-lux-muted"
            )}
          >
            <GripVerticalIcon className="size-[15px]" />
          </span>
        ) : null}

        <button
          type="button"
          aria-current={isSelected ? "true" : undefined}
          onClick={onSelect}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-left outline-none focus-visible:shadow-lux-focus"
        >
          <span
            aria-hidden="true"
            className="font-lux text-lg leading-none text-lux-gold"
          >
            {String(rank).padStart(2, "0")}
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span
              className={cn(
                "truncate text-[13px] font-semibold",
                isSelected ? "text-lux-gold-soft" : "text-lux-cream",
                !category.isVisible && "opacity-60"
              )}
            >
              {category.name}
            </span>
            <span className="flex items-center gap-1.5 text-[11px] text-lux-muted">
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full",
                  category.isVisible ? "bg-lux-gold" : "bg-lux-text-dim"
                )}
              />
              {text.propertyCount(category.properties.length)}
            </span>
          </span>
        </button>

        {canEdit ? (
          <span data-swapy-no-drag className="flex shrink-0 flex-col gap-0.5">
            <button
              type="button"
              aria-label={text.moveUp(category.name)}
              disabled={isFirst}
              onClick={() => onMove(-1)}
              className={MOVE_BUTTON}
            >
              <ChevronUpIcon aria-hidden="true" className="size-[13px]" />
            </button>
            <button
              type="button"
              aria-label={text.moveDown(category.name)}
              disabled={isLast}
              onClick={() => onMove(1)}
              className={MOVE_BUTTON}
            >
              <ChevronDownIcon aria-hidden="true" className="size-[13px]" />
            </button>
          </span>
        ) : null}

        <button
          type="button"
          data-swapy-no-drag
          aria-label={
            category.isVisible
              ? text.hide(category.name)
              : text.show(category.name)
          }
          disabled={!canEdit}
          onClick={onToggleVisibility}
          className="grid size-7 shrink-0 place-items-center rounded-[7px] border border-lux-cream/12 text-lux-muted transition-colors outline-none hover:bg-lux-cream/8 hover:text-lux-cream focus-visible:shadow-lux-focus disabled:cursor-default disabled:hover:bg-transparent disabled:hover:text-lux-muted"
        >
          <EyeStateIcon aria-hidden="true" className="size-3.5" />
        </button>

        {isSelected ? (
          <ChevronRightIcon
            aria-hidden="true"
            className="size-3.5 shrink-0 text-lux-gold"
          />
        ) : null}
      </div>
    </div>
  )
}
